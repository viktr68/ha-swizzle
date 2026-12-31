"""Turn new pictures of drinks (SPEC §4d) into the files the panel shows.

    python3 frontend/scripts/drink-pictures.py ~/Pictures/new          # a folder, or some files
    python3 frontend/scripts/drink-pictures.py                         # only says which are still to be made

Each picture is square, at least 720 px, and named after the drink's id in data/recipes.json: negroni.jpeg. A drink
that names another's `picture` there has no file of its own. It becomes negroni.webp, 720 px, and small/negroni.webp,
240 px and cropped closer so that it can be made out in a list. Look at both: `--box name=left,top,right,bottom`, in
pixels of the 720 px picture, says where the glass is when the crop is wrong. Run `npm run build` in frontend/
afterwards, and commit the pictures together with what was built.

Needs Pillow, which Home Assistant's own environment has.
"""

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageFilter, ImageOps

COMPONENT = Path(__file__).resolve().parents[2] / "custom_components" / "swizzle"
LARGE, SMALL = 720, 240
SEEN = 240  # the glass is looked for in a copy this small, where the grain of the backdrop is nearly gone
RIM = 20  # this far in from the sides of that copy there is only backdrop, which says how much grain is left
CLEAR = 1.3  # an edge is this much more than the most there is in the rim, and at least FAINT
FAINT = 12
NEAR = 4  # edges this close to each other belong together
PART = 0.05  # a separate piece counts from this much of the largest: the foot of a glass does, a speck doesn't
TYPES = {".jpeg", ".jpg", ".png", ".webp"}

Box = tuple[int, int, int, int]


def pieces(mask: Image.Image) -> list[tuple[int, Box]]:
    """What hangs together in a black and white picture: how many pixels, and where."""
    width, height = mask.size
    left = {at for at, value in enumerate(mask.tobytes()) if value}
    found = []
    while left:
        todo, some = [left.pop()], []
        while todo:
            at = todo.pop()
            some.append(at)
            x, y = at % width, at // width
            for near in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= near[0] < width and 0 <= near[1] < height and (one := near[1] * width + near[0]) in left:
                    left.remove(one)
                    todo.append(one)
        xs, ys = [at % width for at in some], [at // width for at in some]
        found.append((len(some), (min(xs), min(ys), max(xs) + 1, max(ys) + 1)))
    return found


def edges_of(picture: Image.Image) -> Image.Image:
    """How much each spot differs from the ones around it, in the colour where that is most."""
    seen = picture.resize((SEEN, SEEN), Image.Resampling.BOX).filter(ImageFilter.GaussianBlur(1))
    spread = ImageChops.difference(seen.filter(ImageFilter.MaxFilter(3)), seen.filter(ImageFilter.MinFilter(3)))
    red, green, blue = spread.split()
    return ImageChops.lighter(ImageChops.lighter(red, green), blue)


def box_of(picture: Image.Image) -> Box:
    """Where the glass is: what stands out from the backdrop more than its own grain does, but for loose specks."""
    edges = edges_of(picture)
    rim = edges.copy()
    rim.paste(0, (RIM, RIM, SEEN - RIM, SEEN - RIM))
    limit = max(FAINT, CLEAR * rim.getextrema()[1])
    found = pieces(edges.point(lambda value: 255 if value > limit else 0).filter(ImageFilter.MaxFilter(2 * NEAR + 1)))
    if not found:
        return (0, 0, LARGE, LARGE)
    most = max(size for size, _ in found)
    boxes = [box for size, box in found if size >= PART * most]
    # Without what was added around each edge to join them.
    left, top = (min(box[side] for box in boxes) + NEAR for side in (0, 1))
    right, bottom = (max(box[side] for box in boxes) - NEAR for side in (2, 3))
    return tuple(round(at * LARGE / SEEN) for at in (left, top, right, bottom))


def cropped(picture: Image.Image, box: Box) -> Image.Image:
    """A square around the glass, with a little air."""
    left, top, right, bottom = box
    side = min(LARGE, round(max(right - left, bottom - top) * 1.12))
    x, y = (round(min(max(0, (a + b - side) / 2), LARGE - side)) for a, b in ((left, right), (top, bottom)))
    small = picture.crop((x, y, x + side, y + side)).resize((SMALL, SMALL), Image.Resampling.LANCZOS)
    return ImageEnhance.Contrast(small).enhance(1.15)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pictures", nargs="*", type=Path, help="pictures, or folders with them")
    parser.add_argument("--box", action="append", default=[], metavar="NAME=L,T,R,B")
    parser.add_argument("--out", type=Path, default=COMPONENT / "frontend" / "drinks")
    args = parser.parse_args()

    drinks = json.loads((COMPONENT / "data" / "recipes.json").read_text(encoding="utf-8"))
    names = {one.get("picture", one["id"]) for one in drinks}
    boxes = {name: tuple(int(at) for at in box.split(",")) for name, box in (one.split("=") for one in args.box)}
    files = [file for path in args.pictures for file in (sorted(path.iterdir()) if path.is_dir() else [path])]
    files = [file for file in files if file.suffix.lower() in TYPES]
    if unknown := sorted({file.stem for file in files} - names):
        print(f"No drink has a picture called: {', '.join(unknown)}", file=sys.stderr)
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
        large, small = args.out / f"{file.stem}.webp", args.out / "small" / f"{file.stem}.webp"
        picture.save(large, "WEBP", quality=80, method=6)
        cropped(picture, box).save(small, "WEBP", quality=80, method=6)
        print(f"{file.stem}: {large.stat().st_size / 1000:.1f} and {small.stat().st_size / 1000:.1f} kB, cropped to {','.join(map(str, box))}")

    there = {file.stem for file in args.out.glob("*.webp")}
    print(f"{len(names & there)} of {len(names)} pictures are there. Still to be made: {', '.join(sorted(names - there)) or 'none'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
