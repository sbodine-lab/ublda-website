"""Cut the Blender frames into the site's videos (system Python: numpy, cv2, PIL; ffmpeg).

  python3 assemble.py FRAMES_DIR OUT_DIR

FRAMES_DIR holds keys/ curb/ grip/ captions/ field/ (f_0001.png ...) and
desktop/ (the mark film, f_0001..f_0288).  Writes:
  reel.mp4 / reel.jpg                  editorial cut without text (home page card)
  build-for-access.mp4                 the same cut with on-screen text (player)
  hero.mp4 / hero.jpg                  the mark film (hero background, desktop)
  hero-portrait.mp4 / hero-portrait.jpg  phone crop of the mark film
"""
import os, subprocess, sys, glob
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
W, H, FPS, XF = 1440, 810, 24, 12
SERIF = "/System/Library/Fonts/Palatino.ttc"
rng = np.random.default_rng(3)
GRAIN = [rng.normal(0, 3.2, (H, W, 1)).astype(np.float32) for _ in range(8)]
yy, xx = np.mgrid[0:H, 0:W]
VIG = (1 - 0.22 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)).clip(0.7, 1)[..., None].astype(np.float32)

def frames(name, first=1, last=None):
    fs = sorted(glob.glob(os.path.join(SRC, name, "f_*.png")))
    fs = [f for f in fs if int(f[-8:-4]) >= first and (last is None or int(f[-8:-4]) <= last)]
    return fs

def load(f):
    return cv2.imread(f).astype(np.float32)

LINES = [
    "Early 1800s, Italy. One of the first typewriters was built\nso a woman losing her sight could keep writing letters.",
    "Disability activists fought for ramps and curb cuts.\nToday everyone with a stroller, a suitcase or a cart uses them.",
    "1990. A peeler designed with a cook who had arthritis\nset a new standard for kitchen tools.",
    "1972. Captions came to television for deaf viewers.\nNow millions of people watch with them on.",
    "One in six people in the world lives with a significant disability.\nThat is 1.3 billion people.",
    "Build for access and you build for everyone.\nThe business case and the moral case are the same case.",
    "Build for access.\nUBLDA, Michigan Ross.",
]

def caption(text, big=False):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(SERIF, 58 if big else 40)
    x, y = 72, H - (230 if big else 160)
    # soft dark scrim under the text so it reads on the light scenes too
    g = np.zeros((H, W, 4), np.uint8)
    ramp = np.clip((np.arange(H) - (H - 340)) / 340, 0, 1) ** 1.4
    g[..., 3] = (ramp[:, None] * 150 * np.clip(1.25 - np.arange(W)[None, :] / W, 0, 1)).astype(np.uint8)
    im = Image.alpha_composite(Image.fromarray(g, "RGBA"), im)
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).multiline_text((x, y), text, font=f, fill=(0, 0, 0, 200), spacing=14)
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))
    im = Image.alpha_composite(shadow, im)
    ImageDraw.Draw(im).multiline_text((x, y), text, font=f, fill=(255, 255, 255, 255), spacing=14)
    a = np.asarray(im).astype(np.float32)
    return a[..., 2::-1], a[..., 3:4] / 255.0

def writer(path, w=W, h=H, crf=24):
    return subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{w}x{h}",
         "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf),
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", path], stdin=subprocess.PIPE)

def finish(img, i):
    img = img * VIG + GRAIN[i % len(GRAIN)]
    return img.clip(0, 255).astype(np.uint8)

# ------------------------------------------------------------ editorial cut
scenes = [frames(n) for n in ("keys", "curb", "grip", "captions", "field")] + [frames("desktop", 100)]
starts, t = [], 0
for s in scenes:
    starts.append(t)
    t += len(s) - XF
total = starts[-1] + len(scenes[-1]) + 30  # hold the final frame
cap_spans = [(starts[i] + 10, starts[i] + len(scenes[i]) - XF, LINES[i], False) for i in range(5)]
cap_spans += [(starts[5] + 40, starts[5] + 120, LINES[5], False), (starts[5] + 135, total, LINES[6], True)]
caps = [(a, b, *caption(txt, big)) for a, b, txt, big in cap_spans]

plain = writer(os.path.join(OUT, "reel.mp4"), crf=25)
text = writer(os.path.join(OUT, "build-for-access.mp4"), crf=22)
cache = {}
def get(si, k):
    s = scenes[si]
    k = min(k, len(s) - 1)
    key = (si, k)
    if key not in cache:
        if len(cache) > 40:
            cache.clear()
        cache[key] = load(s[k])
    return cache[key]
for i in range(total):
    img = None
    for si, st in enumerate(starts):
        k = i - st
        if k < 0 or (k >= len(scenes[si]) and si != len(scenes) - 1):
            continue
        fr = get(si, k)
        if si > 0 and k < XF:          # crossfade in over the previous scene
            w = (k + 1) / (XF + 1)
            img = fr * w + (img if img is not None else 0) * (1 - w)
        else:
            img = fr
    if i < 12:
        img = img * (i / 12)
    out = finish(img, i)
    plain.stdin.write(out.tobytes())
    tc = out.astype(np.float32)
    for a, b, rgb, alpha in caps:
        if a <= i < b:
            fade = min(1, (i - a) / 10, (b - i) / 10) if b < total else min(1, (i - a) / 10)
            tc = tc * (1 - alpha * fade) + rgb * alpha * fade
    text.stdin.write(tc.clip(0, 255).astype(np.uint8).tobytes())
    if i == starts[0] + 60:
        cv2.imwrite(os.path.join(OUT, "reel.jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 84])
for p in (plain, text):
    p.stdin.close()
    p.wait()
print("editorial frames", total, "seconds", round(total / FPS, 1))

# ------------------------------------------------------------ hero (mark film)
mark = frames("desktop")
if len(mark) >= 280:
    hero = writer(os.path.join(OUT, "hero.mp4"), crf=23)
    CW, CX = 608, 1010  # phone crop around the mark
    port = writer(os.path.join(OUT, "hero-portrait.mp4"), CW, H, crf=23)
    for i, f in enumerate(mark):
        out = finish(load(f), i)
        hero.stdin.write(out.tobytes())
        crop = np.ascontiguousarray(out[:, CX - CW // 2:CX + CW // 2])
        port.stdin.write(crop.tobytes())
        if i == len(mark) - 1:
            cv2.imwrite(os.path.join(OUT, "hero.jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 86])
            cv2.imwrite(os.path.join(OUT, "hero-portrait.jpg"), crop, [cv2.IMWRITE_JPEG_QUALITY, 86])
    for p in (hero, port):
        p.stdin.close()
        p.wait()
    print("hero frames", len(mark))
else:
    print("mark film incomplete:", len(mark))
