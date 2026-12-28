"""Make the smaller copies of photos that are shown well below their full size.

    python3 scripts/images/smaller.py

Browsers pick the width they need, see src/features/equator/photoSizes.ts. The full
photos stay as they are. Needs Pillow.
"""
from pathlib import Path

from PIL import Image

PUBLIC = Path(__file__).parents[2] / "public"
SMALLER = {
    # The two rows of photos on /about, on phones.
    1050: [f"team/moments/{name}" for name in ("about-booth", "about-table", "duo", "laugh", "selfie", "wolverine")],
    # The year on the home page, and the evening two of the speakers came.
    1100: ["guests/parker-wide", "events/after-lewis-close", "events/panel-four", "events/board-2026",
           "events/bernstein-group", "events/damon", "consulting/arc-ambassadors"],
    # Speakers on the home page and at the top of their own, and the courtyard of Ross.
    600: [f"guests/{name}" for name in ("bernstein", "damon", "joshi", "lewis", "page", "parker", "wathore")] + ["consulting/ross-sky"],
}

# These carry the width of their full size in the name.
FULL = {**{name: f"{name}-{1395 if name.endswith('laugh') else 1400}" for name in SMALLER[1050]}, "consulting/arc-ambassadors": "consulting/arc-ambassadors-1400", "consulting/ross-sky": "consulting/ross-sky-1000"}

for width, photos in SMALLER.items():
    for name in photos:
        photo = Image.open(PUBLIC / f"{FULL.get(name, name)}.webp").convert("RGB")
        small = photo.resize((width, round(width * photo.height / photo.width)), Image.LANCZOS)
        small.save(PUBLIC / f"{name}-{width}.webp", quality=80, method=6)
        print(f"{name}-{width}.webp", small.size)
