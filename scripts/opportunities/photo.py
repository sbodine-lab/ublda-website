"""Makes the files for a listing's photo, or says why it is not good enough.

    pip install pillow
    python3 scripts/opportunities/photo.py original.jpg listing-id

Start from the largest file the photographer offers. The photo is never cropped
or enlarged. It prints `src`, `width` and `height` for opportunities.json.
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageOps, ImageStat

WIDTHS = {1200: 78, 1600: 75, 2000: 71, 2400: 68, 3200: 60}  # WebP quality for each of photoWidths in opportunityList.ts
MIN_WIDTH, MIN_HEIGHT = 2400, 1300
MIN_DETAIL = 2.0  # a small photo that was enlarged, or one out of focus, scores lower


def detail(photo):
    """How much is lost when the photo is halved and enlarged again, in its sharpest tenth."""
    gray = photo.convert("L").resize((2400, round(2400 * photo.height / photo.width)), Image.LANCZOS)
    half = gray.resize((gray.width // 2, gray.height // 2), Image.LANCZOS).resize(gray.size, Image.BICUBIC)
    lost = ImageChops.difference(gray, half)
    tiles = [
        ImageStat.Stat(lost.crop((x, y, x + 120, y + 120))).mean[0]
        for y in range(0, lost.height - 119, 120)
        for x in range(0, lost.width - 119, 120)
    ]
    return sorted(tiles)[-len(tiles) // 10]


def main(source, listing):
    photo = ImageOps.exif_transpose(Image.open(source)).convert("RGB")
    if photo.width < MIN_WIDTH or photo.height < MIN_HEIGHT:
        sys.exit(f"Too small: {photo.width} by {photo.height}. It needs at least {MIN_WIDTH} by {MIN_HEIGHT}.")
    score = detail(photo)
    print(f"Detail {score:.1f}, needs {MIN_DETAIL}")
    if score < MIN_DETAIL:
        sys.exit("Too soft. Find a sharper photo or use none.")
    folder = Path(__file__).resolve().parents[2] / "public/opportunities/photos"
    for old in folder.glob(f"{listing}-[0-9]*.webp"):
        old.unlink()
    for width in (w for w in WIDTHS if w <= photo.width):
        size = (width, round(width * photo.height / photo.width))
        file = folder / f"{listing}-{width}.webp"
        photo.resize(size, Image.LANCZOS).save(file, quality=WIDTHS[width], method=6)
        print(f"{file.name} {size[0]}x{size[1]} {file.stat().st_size // 1024} KB")
    print(f'"src": "/opportunities/photos/{listing}-{width}.webp", "width": {size[0]}, "height": {size[1]}')


if __name__ == "__main__":
    main(*sys.argv[1:3])
