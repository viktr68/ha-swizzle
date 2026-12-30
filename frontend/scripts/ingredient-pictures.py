"""Turn new pictures of ingredients (SPEC §4c) into the files the panel shows.

    python3 frontend/scripts/ingredient-pictures.py ~/Pictures/new          # a folder, or some files
    python3 frontend/scripts/ingredient-pictures.py                         # only says which are still to be made

Each picture is square, at least 480 px, and named after what it shows as `picture` in data/ingredients.json has
it: gin.jpeg, lemon_juice.png. It becomes gin.webp, 480 px, and small/gin.webp, 144 px and cropped closer so that
it can be made out in a list. Look at both: `--box name=left,top,right,bottom`, in pixels of the 480 px picture,
says where the thing is when the crop is wrong. Run `npm run build` in frontend/ afterwards, and commit the
pictures together with what was built.

Needs Pillow, which Home Assistant's own environment has.
"""

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

COMPONENT = Path(__file__).resolve().parents[2] / "custom_components" / "swizzle"
LARGE, SMALL = 480, 144
EDGE = 22  # what counts as an edge, out of 255; the backdrop's soft shadows are below it
MARGIN = 6  # the picture's own rim is no edge
TYPES = {".jpeg", ".jpg", ".png", ".webp"}


def box_of(picture: Image.Image) -> tuple[int, int, int, int]:
    """Where the thing in the picture is, found by its edges against the plain backdrop."""
    edges = picture.convert("L").filter(ImageFilter.FIND_EDGES)
    inner = edges.crop((MARGIN, MARGIN, LARGE - MARGIN, LARGE - MARGIN))
    found = inner.point(lambda value: 255 if value > EDGE else 0).filter(ImageFilter.MedianFilter(3)).getbbox()
    return tuple(at + MARGIN for at in found) if found else (0, 0, LARGE, LARGE)


def cropped(picture: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """A square around the thing, with a little air."""
    left, top, right, bottom = box
    side = min(LARGE, round(max(right - left, bottom - top) * 1.12))
    x, y = (round(min(max(0, (a + b - side) / 2), LARGE - side)) for a, b in ((left, right), (top, bottom)))
    small = picture.crop((x, y, x + side, y + side)).resize((SMALL, SMALL), Image.Resampling.LANCZOS)
    return ImageEnhance.Contrast(small).enhance(1.15)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pictures", nargs="*", type=Path, help="pictures, or folders with them")
    parser.add_argument("--box", action="append", default=[], metavar="NAME=L,T,R,B")
    parser.add_argument("--out", type=Path, default=COMPONENT / "frontend" / "ingredients")
    args = parser.parse_args()

    ingredients = json.loads((COMPONENT / "data" / "ingredients.json").read_text(encoding="utf-8"))
    names = {one["picture"] for one in ingredients if "picture" in one}
    boxes = {name: tuple(int(at) for at in box.split(",")) for name, box in (one.split("=") for one in args.box)}
    files = [file for path in args.pictures for file in (sorted(path.iterdir()) if path.is_dir() else [path])]
    files = [file for file in files if file.suffix.lower() in TYPES]
    if unknown := sorted({file.stem for file in files} - names):
        print(f"No ingredient has a picture called: {', '.join(unknown)}", file=sys.stderr)
        return 1

    for file in files:
        with Image.open(file) as opened:
            whole = ImageOps.exif_transpose(opened).convert("RGB")
        if whole.width != whole.height or whole.width < LARGE:
            print(f"{file.name} is {whole.width} × {whole.height}: it has to be square, and {LARGE} px or more", file=sys.stderr)
            return 1
        picture = whole.resize((LARGE, LARGE), Image.Resampling.LANCZOS)
        box = boxes.get(file.stem) or box_of(picture)
        (args.out / "small").mkdir(parents=True, exist_ok=True)
        picture.save(args.out / f"{file.stem}.webp", "WEBP", quality=80, method=6)
        cropped(picture, box).save(args.out / "small" / f"{file.stem}.webp", "WEBP", quality=80, method=6)
        print(f"{file.stem}: {(args.out / f'{file.stem}.webp').stat().st_size // 1000} kB, cropped to {','.join(map(str, box))}")

    there = {file.stem for file in args.out.glob("*.webp")}
    print(f"{len(names & there)} of {len(names)} pictures are there. Still to be made: {', '.join(sorted(names - there)) or 'none'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
