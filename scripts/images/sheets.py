"""Makes the grey sheets that the drawings of Ross read: the people behind the
glass and the tables they sit at. Only how much each covers is read, so the
colors of the sheets they come from would be weight for nothing.

python scripts/images/sheets.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FILM = ROOT / "public/film"


def save(picture, name, quality):
    picture.save(FILM / name, "AVIF", quality=quality, speed=2, subsampling="4:0:0", range="full")
    print(name, picture.size, (FILM / name).stat().st_size // 1024, "KB")


# The sharp people are in the upper part. The frosted glass blurs everyone, so they are never
# seen at more than half their size. Below them are copies that are blurred already.
SHARP = 1224
people = Image.open(ROOT / "archive/public/film/people.avif").getchannel("A")
people = people.point(lambda v: 64 if v < 68 else v)  # Nobody is stored as 64, give or take some noise.
wide, tall = people.size
sheet = Image.new("L", (wide, tall - SHARP // 2), 64)
sheet.paste(people.crop((0, 0, wide, SHARP)).resize((wide // 2, SHARP // 2), Image.BOX), (0, 0))
sheet.paste(people.crop((0, SHARP, wide, tall)), (0, SHARP // 2))
save(sheet, "people.avif", 45)

# Where the tables and a blurred copy of them lie in rooms.avif: left, bottom, width and height,
# with the margin round them. glsl/rooms.ts has the places without it.
rooms = Image.open(FILM / "rooms.avif").getchannel("A")
sheet = Image.new("L", (312, 1792))
for (left, bottom, w, h), x in (((800, 0, 192, 1792), 0), ((1200, 738, 120, 176), 192)):
    sheet.paste(rooms.crop((left, rooms.height - bottom - h, left + w, rooms.height - bottom)), (x, sheet.height - h))
save(sheet, "tables.avif", 60)
