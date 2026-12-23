"""Crop and tone the photograph of Ross behind the About page.

    python3 scripts/about-photo.py <the original>

The photograph is by Dennis Sparks, CC BY-SA 2.0. The link to it is in
public/prints/credits.txt. The crop stays above a school logo, two paper notices
and the people inside. Needs Pillow with AVIF.
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

OUT = Path(__file__).parent.parent / "public/film"
SHADOW, MIDDLE, LIGHT = "#071d2e", "#7f929b", "#f6f9f8"

photo = Image.open(sys.argv[1]).convert("L")
strip = ImageOps.colorize(photo.crop((0, 0, photo.width, round(photo.height * 0.49))), SHADOW, LIGHT, MIDDLE, midpoint=120)
for width in (1600, 2400, 3200, 3844):
    picture = strip.resize((width, round(width * strip.height / strip.width)), Image.LANCZOS)
    picture.save(OUT / f"ross-glass-{width}.avif", quality=50, speed=3)
    picture.save(OUT / f"ross-glass-{width}.webp", quality=72, method=6)
    print(picture.size)
