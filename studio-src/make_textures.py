"""Draw the printed textures used by editorial_film.py and stills.py."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "textures"); os.makedirs(TEX, exist_ok=True)
COURIER = "/System/Library/Fonts/Supplemental/Courier New Bold.ttf"
DMSANS = os.path.join(HERE, "..", "public", "consulting", "dm-sans-bold.ttf")

for ch in "1234567890QWERTYUIOPASDFGHJKLZXCVBNM,.":
    im = Image.new("RGB", (256, 256), (236, 231, 218))
    d = ImageDraw.Draw(im)
    d.ellipse((6, 6, 250, 250), outline=(30, 30, 30), width=10)
    d.text((128, 134), ch, font=ImageFont.truetype(COURIER, 120), fill=(24, 24, 24), anchor="mm")
    im.filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(TEX, f"key_{ord(ch)}.png"))

im = Image.open(os.path.join(HERE, "..", "public", "guests", "panel_room.webp")).convert("RGB")
w, h = im.size
tw = int(h * 9 / 19.5)
im = im.crop(((w - tw) // 2, 0, (w - tw) // 2 + tw, h)).resize((900, 1950))
im = Image.eval(im, lambda v: int(v * 0.82))
d = ImageDraw.Draw(im, "RGBA")
f = ImageFont.truetype(DMSANS, 54)
y = 1500
for ln in ["Should I tell an employer", "about my disability?"]:
    bb = d.textbbox((450, y), ln, font=f, anchor="mm")
    d.rectangle((bb[0] - 20, bb[1] - 12, bb[2] + 20, bb[3] + 12), fill=(0, 0, 0, 200))
    d.text((450, y), ln, font=f, fill=(255, 255, 255), anchor="mm")
    y += 86
im.save(os.path.join(TEX, "screen_captions.png"))
print("ok")

# ---- printed objects for the still lifes (stills.py)
PAL = "/System/Library/Fonts/Palatino.ttc"
DMR = DMSANS  # bold only as ttf; fine for small caps labels
NAVY, TEAL, GOLD, PAPER = (10, 54, 88), (103, 184, 179), (209, 165, 75), (246, 243, 236)
logo = Image.open(os.path.join(HERE, "..", "public", "logo-1000.png")).convert("RGBA")
def put_logo(im, box):
    x, y, s = box
    l = logo.crop(logo.getbbox()).copy(); l.thumbnail((s, s), Image.LANCZOS)
    im.paste(l, (x - l.width // 2, y - l.height // 2), l)
def T(size, font=DMR): return ImageFont.truetype(font, size)

# membership card 856x540 ratio
im = Image.new("RGB", (1712, 1080), PAPER); d = ImageDraw.Draw(im)
put_logo(im, (190, 200, 230))
d.text((340, 160), "UBLDA", font=T(92), fill=NAVY)
d.text((344, 268), "MICHIGAN ROSS", font=T(34), fill=(80, 96, 110))
d.text((110, 560), "Member", font=T(120, PAL), fill=NAVY)
d.text((114, 700), "2026 / 27", font=T(44), fill=(80, 96, 110))
d.rectangle((0, 900, 1712, 1080), fill=NAVY)
d.text((110, 990), "Undergraduate Business Leaders for Diverse Abilities", font=T(40), fill=(230, 236, 240), anchor="lm")
for i in range(40):
    d.line((900 + i * 22, 900, 1712, 420 + i * 12), fill=(TEAL[0], TEAL[1], TEAL[2]), width=2)
im.save(os.path.join(TEX, "card.png"))

# event ticket 900x360
im = Image.new("RGB", (1800, 720), (216, 236, 233)); d = ImageDraw.Draw(im)
d.rectangle((1380, 0, 1800, 720), fill=(236, 245, 243))
for y in range(20, 720, 40): d.ellipse((1370, y, 1386, y + 16), fill=(190, 214, 210))
put_logo(im, (1590, 230, 210))
d.text((1590, 440), "ADMIT ONE", font=T(36), fill=NAVY, anchor="mm")
d.text((1590, 500), "DEC 3, 2026", font=T(32), fill=(70, 90, 100), anchor="mm")
d.text((90, 90), "UBLDA SPEAKER SERIES", font=T(40), fill=NAVY)
d.text((86, 200), "The December panel", font=T(128, PAL), fill=NAVY)
d.text((90, 420), "Disability, hiring and work", font=T(44), fill=(50, 70, 84))
d.text((90, 600), "MICHIGAN ROSS  ·  ANN ARBOR", font=T(34), fill=(70, 90, 100))
im.save(os.path.join(TEX, "ticket.png"))

# consulting folio cover 1000x1400
im = Image.new("RGB", (1500, 2100), NAVY); d = ImageDraw.Draw(im)
put_logo(im, (750, 760, 560))
d.text((750, 1330), "UBLDA Consulting", font=T(118, PAL), fill=(236, 226, 200), anchor="mm")
d.text((750, 1460), "CLIENT ENGAGEMENTS", font=T(40), fill=(190, 170, 120), anchor="mm")
d.line((520, 1540, 980, 1540), fill=(190, 170, 120), width=3)
d.text((750, 1950), "MICHIGAN ROSS", font=T(34), fill=(150, 170, 190), anchor="mm")
im.save(os.path.join(TEX, "folio.png"))

# Arc University report cover 850x1100
im = Image.new("RGB", (1700, 2200), (250, 248, 243)); d = ImageDraw.Draw(im)
d.text((140, 180), "UBLDA CONSULTING  ·  FALL 2026", font=T(40), fill=(90, 105, 115))
d.text((132, 330), "Arc University", font=T(170, PAL), fill=NAVY)
d.text((140, 560), "Reaching learners nationwide", font=T(64, PAL), fill=(60, 80, 95))
import math
pts = [(140 + i * 14, 1500 - 420 * (1 / (1 + math.exp(-(i - 50) / 12)))) for i in range(101)]
for k in range(6): d.line((140, 1080 + k * 84, 1560, 1080 + k * 84), fill=(225, 225, 220), width=2)
d.line(pts, fill=TEAL, width=10)
d.line([(x, y + 160) for x, y in pts[:70]], fill=GOLD, width=10)
put_logo(im, (230, 2000, 150))
d.text((330, 2000), "Prepared for Arc Thrift Stores", font=T(40), fill=(90, 105, 115), anchor="lm")
im.save(os.path.join(TEX, "report.png"))
print("objects ok")
