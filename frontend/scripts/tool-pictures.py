"""Turn new pictures of tools and techniques (SPEC §4e) into the files the panel shows.

    python3 frontend/scripts/tool-pictures.py ~/Pictures/new          # a folder, or some files
    python3 frontend/scripts/tool-pictures.py                         # only says which are still to be made

Each picture is at least 720 px high and as wide or wider, and named after the tool in src/recipes.ts (TOOLS) or the
technique in src/howto.ts (HOWTOS): bar_spoon.jpeg, stirring.jpeg. A tool becomes tools/bar_spoon.webp, 144 px and
cropped close. A technique becomes howto/stirring.webp, 720 px, and howto/small/stirring.webp, 144 px; one that is
wider than it is high is cut to a square in the middle. Look at them: `--box name=left,top,right,bottom`, in pixels
of the picture made 720 px high, says where the tool is when the crop is wrong. Run `npm run build` in frontend/
afterwards, and commit the pictures together with what was built.

Needs Pillow, which Home Assistant's own environment has.
"""

import argparse
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

FRONTEND = Path(__file__).resolve().parents[1]
OUT = FRONTEND.parent / "custom_components" / "swizzle" / "frontend"
LARGE, SMALL = 720, 144
EDGE = 30  # what counts as an edge, out of 255; the backdrop's grain and soft shadows are below it
MARGIN = 6  # the picture's own rim is no edge
AIR = 1.08
TYPES = {".jpeg", ".jpg", ".png", ".webp"}

Box = tuple[int, int, int, int]


def names_in(file: str, constant: str) -> set[str]:
    """The ids in a list in the panel's source, which is the only place that has them."""
    found = re.search(rf"export const {constant} = \[(.*?)\]", (FRONTEND / "src" / file).read_text(encoding="utf-8"), re.S)
    return set(re.findall(r'"(\w+)"', found[1]))


def box_of(picture: Image.Image) -> Box:
    """Where the tool is, found by its edges against the plain backdrop."""
    seen = picture.filter(ImageFilter.GaussianBlur(1.5)).convert("L")
    edges = ImageChops.difference(seen.filter(ImageFilter.MaxFilter(5)), seen.filter(ImageFilter.MinFilter(5)))
    inner = edges.crop((MARGIN, MARGIN, picture.width - MARGIN, picture.height - MARGIN))
    found = inner.point(lambda value: 255 if value > EDGE else 0).filter(ImageFilter.MedianFilter(3)).getbbox()
    return tuple(at + MARGIN for at in found) if found else (0, 0, *picture.size)


def close(picture: Image.Image, box: Box) -> Image.Image:
    """A square around the tool, with a little air. Where the picture ends before that, its backdrop is carried on."""
    left, top, right, bottom = box
    side = round(max(right - left, bottom - top) * AIR)
    x, y = round((left + right - side) / 2), round((top + bottom - side) / 2)
    more = max(0, -x, -y, x + side - picture.width, y + side - picture.height)
    if more:
        wide = Image.new("RGB", (picture.width + 2 * more, picture.height + 2 * more))
        across = picture.resize((picture.width, wide.height), box=(0, 0, picture.width, 1))
        wide.paste(across, (more, 0))
        wide.paste(picture.resize((picture.width, more), box=(0, picture.height - 1, picture.width, picture.height)), (more, more + picture.height))
        wide.paste(picture, (more, more))
        wide.paste(wide.resize((more, wide.height), box=(more, 0, more + 1, wide.height)), (0, 0))
        wide.paste(wide.resize((more, wide.height), box=(more + picture.width - 1, 0, more + picture.width, wide.height)), (more + picture.width, 0))
        picture, x, y = wide, x + more, y + more
    return ImageEnhance.Contrast(picture.crop((x, y, x + side, y + side)).resize((SMALL, SMALL), Image.Resampling.LANCZOS)).enhance(1.15)


def save(picture: Image.Image, file: Path) -> str:
    file.parent.mkdir(parents=True, exist_ok=True)
    picture.save(file, "WEBP", quality=80, method=6)
    return f"{file.relative_to(OUT)} {file.stat().st_size / 1000:.1f} kB"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pictures", nargs="*", type=Path, help="pictures, or folders with them")
    parser.add_argument("--box", action="append", default=[], metavar="NAME=L,T,R,B")
    args = parser.parse_args()

    tools, techniques = names_in("recipes.ts", "TOOLS"), names_in("howto.ts", "HOWTOS")
    boxes = {name: tuple(int(at) for at in box.split(",")) for name, box in (one.split("=") for one in args.box)}
    files = [file for path in args.pictures for file in (sorted(path.iterdir()) if path.is_dir() else [path])]
    files = [file for file in files if file.suffix.lower() in TYPES]
    if unknown := sorted({file.stem for file in files} - tools - techniques):
        print(f"No tool or technique is called: {', '.join(unknown)}", file=sys.stderr)
        return 1

    for file in files:
        with Image.open(file) as opened:
            whole = ImageOps.exif_transpose(opened).convert("RGB")
        if whole.height < LARGE or whole.width < whole.height:
            print(f"{file.name} is {whole.width} × {whole.height}: it has to be {LARGE} px high or more, and no narrower", file=sys.stderr)
            return 1
        if file.stem in tools:
            picture = whole.resize((round(whole.width * LARGE / whole.height), LARGE), Image.Resampling.LANCZOS)
            box = boxes.get(file.stem) or box_of(picture)
            print(save(close(picture, box), OUT / "tools" / f"{file.stem}.webp"), "cropped to", ",".join(map(str, box)))
        else:
            picture = ImageOps.fit(whole, (LARGE, LARGE), Image.Resampling.LANCZOS)
            small = picture.resize((SMALL, SMALL), Image.Resampling.LANCZOS)
            print(save(picture, OUT / "howto" / f"{file.stem}.webp"), save(small, OUT / "howto" / "small" / f"{file.stem}.webp"))

    there = {file.stem for folder in ("tools", "howto") for file in (OUT / folder).glob("*.webp")}
    print(f"{len((tools | techniques) & there)} of {len(tools | techniques)} are there. Still to be made: {', '.join(sorted((tools | techniques) - there)) or 'none'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
