"""Cut the 30 second UBLDA trailer from real footage (system Python: numpy, cv2, PIL; ffmpeg).

  python3 trailer.py STOCK_DIR OUT_DIR [--vo vo.wav]

STOCK_DIR is the folder of sourced clips and audio listed in trailer/SOURCES.md.
Writes OUT_DIR/trailer.mp4 (with sound, for the player), trailer.jpg (poster),
trailer-clean.mp4 / .jpg (textless, for the hero and the home reel) and
trailer-portrait.mp4 / .jpg (phone crop of the textless cut). The on-screen lines carry the voiceover script, so
the cut works muted; pass --vo to lay a recorded human read on top.
"""
import os, subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

SRC, OUT = sys.argv[1], sys.argv[2]
VO = sys.argv[sys.argv.index("--vo") + 1] if "--vo" in sys.argv else None
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
os.makedirs(OUT, exist_ok=True)
W, H, FPS = 1440, 810, 24
SERIF = "/System/Library/Fonts/Palatino.ttc"
SANS = "/System/Library/Fonts/HelveticaNeue.ttc"
CREAM = (243, 239, 231)
NAVY = (10, 54, 88)
rng = np.random.default_rng(7)
GRAIN = [rng.normal(0, 1, (H, W, 1)).astype(np.float32) for _ in range(8)]
yy, xx = np.mgrid[0:H, 0:W]
VIG = (1 - 0.25 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)).clip(0.68, 1)[..., None].astype(np.float32)


def font(path, size, index=0):
    return ImageFont.truetype(path, size, index=index)


def clip(name, start, archival=False):
    """Return a frame getter for a stock clip from `start` seconds."""
    cap = cv2.VideoCapture(os.path.join(SRC, name))
    fps = cap.get(cv2.CAP_PROP_FPS) or 24
    cache = {}

    def get(t):
        i = int((start + t) * fps)
        if i not in cache:
            cap.set(cv2.CAP_PROP_POS_FRAMES, i)
            ok, f = cap.read()
            if not ok:
                f = cache[max(cache)] if cache else np.zeros((H, W, 3), np.uint8)
            cache.clear()
            cache[i] = f
        f = cache[i]
        h, w = f.shape[:2]
        if archival:  # 4:3 standard definition: take a 16:9 band, soften the scan lines
            band = int(w * 9 / 16)
            y0 = max(0, (h - band) // 2 - 10)
            f = cv2.resize(f[y0:y0 + band], (W, H), interpolation=cv2.INTER_CUBIC)
            f = cv2.GaussianBlur(f, (0, 0), 0.8)
        else:
            s = max(W / w, H / h)
            f = cv2.resize(f, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
            y0, x0 = (f.shape[0] - H) // 2, (f.shape[1] - W) // 2
            f = f[y0:y0 + H, x0:x0 + W]
        return f[..., ::-1]

    return get


def still(path, zoom=(1.0, 1.08)):
    im = Image.open(path).convert("RGB")
    s = max(W / im.width, H / im.height)
    base = np.asarray(im.resize((round(im.width * s * zoom[1]), round(im.height * s * zoom[1])), Image.LANCZOS))

    def get(t, dur=3.0):
        z = zoom[0] + (zoom[1] - zoom[0]) * (t / dur)
        cw, ch = round(base.shape[1] * z / zoom[1]), round(base.shape[0] * z / zoom[1])
        x0, y0 = (base.shape[1] - cw) // 2, (base.shape[0] - ch) // 2
        crop = base[y0:y0 + ch, x0:x0 + cw]
        cw2, ch2 = W, H
        r = cv2.resize(crop, (round(crop.shape[1] * H / crop.shape[0]), H), interpolation=cv2.INTER_AREA)
        x = (r.shape[1] - W) // 2
        return r[:, x:x + W]

    return get


def grade(f, archival=False, warm=True):
    f = f.astype(np.float32)
    if warm:
        f = f * np.array([1.03, 1.0, 0.95], np.float32)
    mean = f.mean(axis=2, keepdims=True)
    f = mean + (f - mean) * (0.78 if archival else 0.88)
    f = (f - 128) * 0.96 + 126
    return f


def finish(f, i, archival=False, flat=False):
    f = f * (0.55 + 0.45 * VIG if flat else VIG) + GRAIN[i % 8] * (4.5 if archival else 1.6)
    return f.clip(0, 255).astype(np.uint8)


def text_layer(lines, credit=None, where="low", dark_text=False, size=46):
    """A transparent layer of type: serif lines with an optional small sans credit."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = font(SERIF, size)
    fc = font(SANS, 19)
    text = "\n".join(lines)
    box = d.multiline_textbbox((0, 0), text, font=f, spacing=12)
    th = box[3] - box[1]
    x = 96
    y = H - 110 - th - (40 if credit else 0) if where == "low" else (H - th) // 2 - 20
    ink = NAVY + (255,) if dark_text else (255, 255, 255, 255)
    if not dark_text:  # a soft shadow only, no boxes
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).multiline_text((x, y + 2), text, font=f, fill=(0, 0, 0, 150), spacing=12)
        if credit:
            ImageDraw.Draw(sh).text((x, y + th + 34), credit, font=fc, fill=(0, 0, 0, 150))
        from PIL import ImageFilter
        im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(10)))
        d = ImageDraw.Draw(im)
    d.multiline_text((x, y), text, font=f, fill=ink, spacing=12)
    if credit:
        d.text((x, y + th + 32), credit.upper(), font=fc, fill=ink[:3] + (210,))
    return np.asarray(im).astype(np.float32) / 255


CLEAN = False  # True while writing the textless cut for backgrounds


def put(f, layer, a):
    if CLEAN or layer is None or a <= 0:
        return f
    al = layer[..., 3:4] * a
    return f * (1 - al) + layer[..., :3] * 255 * al


def scrim(f, strength=0.55):
    if CLEAN:
        return f
    g = np.clip((yy / H - 0.35) / 0.65, 0, 1)[..., None] ** 1.4
    return f * (1 - strength * g)


def ease(t, a, b):
    return float(np.clip((t - a) / max(b - a, 1e-6), 0, 1))


def paper(headlines):
    """Typeset news cards: outlet, headline, date, on warm paper."""
    out = []
    for outlet, head, date in headlines:
        im = Image.new("RGB", (W, H), CREAM)
        d = ImageDraw.Draw(im)
        d.text((96, 220), outlet.upper(), font=font(SANS, 22), fill=(90, 90, 90))
        d.line((96, 262, W - 96, 262), fill=(30, 30, 30), width=2)
        d.multiline_text((96, 300), head, font=font(SERIF, 68), fill=(20, 20, 20), spacing=14)
        d.text((96, 600), date, font=font(SANS, 22), fill=(90, 90, 90))
        out.append(np.asarray(im).astype(np.float32))
    return out


# --- The cut -------------------------------------------------------------
bush = clip("20-ada-speech-close-1990.mp4", 24.4, archival=True)
sign = clip("21-ada-signing-pen-1990.mp4", 38.0, archival=True)
office = clip("01-wheelchair-office.mp4", 6.4)
laptop = clip("02-wheelchair-laptop.mp4", 3.0)
board = clip("03-whiteboard-team.mp4", 4.0)
hands = clip("05-sign-language-conversation.mp4", 2.0)
panel = still(os.path.join(SITE, "guests", "panel_group.webp"))
news = paper([
    ("The New York Times", "For Disabled Workers, a Tight\nLabor Market Opens New Doors", "October 25, 2022"),
    ("Axios", "Remote work boosts opportunities\nfor workers with disabilities", "October 13, 2022"),
])
logo = Image.open(os.path.join(SITE, "logo-1000.png")).convert("RGBA")

T_DATE = text_layer(["July 26, 1990"], where="mid", size=64)
T_QUOTE = text_layer(["\u201cLet the shameful wall of exclusion", "finally come tumbling down.\u201d"], "President George H. W. Bush, signing the ADA")
T_LAW = text_layer(["The Americans with Disabilities Act", "becomes law."], "National Archives, White House film")
T_WHO = text_layer(["One in six people on earth", "lives with a significant disability."], "World Health Organization, 2022")
T_ACC = text_layer(["Companies that lead on disability inclusion", "earned 28% more revenue."], "Accenture, Getting to Equal, 2018")
T_PAGE = text_layer(["Teams that think differently can outperform", "teams of the best individuals."], "Lu Hong and Scott E. Page, PNAS, 2004")
T_SAME = text_layer(["The business case and the moral case", "are the same case."], "UBLDA at Michigan Ross, December panel")

SHOTS = [  # (start, end)
    (0.0, 2.0), (2.0, 9.6), (9.6, 12.0), (12.0, 15.0), (15.0, 18.0),
    (18.0, 21.0), (21.0, 24.0), (24.0, 27.0), (27.0, 30.0),
]


def endcard(t):
    im = Image.new("RGB", (W, H), CREAM)
    a = ease(t, 0.15, 0.9)
    lg = logo.copy()
    lg.thumbnail((360, 360))
    lg.putalpha(lg.getchannel("A").point(lambda v: int(v * a)))
    im.paste(lg, ((W - lg.width) // 2, 190), lg)
    d = ImageDraw.Draw(im)
    b = ease(t, 0.7, 1.4)
    ink = tuple(int(CREAM[k] + (NAVY[k] - CREAM[k]) * b) for k in range(3))
    for txt, fnt, y in [("Build for everyone.", font(SERIF, 54), 590), ("Join UBLDA  \u00b7  ublda.org", font(SANS, 22), 672)]:
        w = ImageDraw.Draw(im).textlength(txt, font=fnt)
        d.text(((W - w) / 2, y), txt, font=fnt, fill=ink)
    return np.asarray(im).astype(np.float32)


def frame(i):
    t = i / FPS
    if t < 2.0:  # black, then the date types on
        f = np.zeros((H, W, 3), np.float32) + 8
        return finish(put(f, T_DATE, ease(t, 0.2, 0.7) * (1 - ease(t, 1.6, 2.0))), i)
    if t < 9.6:
        u = t - 2.0
        f = scrim(grade(bush(u), True), 0.6)
        f = f * ease(u, 0, 0.4)
        return finish(put(f, T_QUOTE, ease(u, 0.6, 1.2) * (1 - ease(u, 7.0, 7.6))), i, True)
    if t < 12.0:
        u = t - 9.6
        f = scrim(grade(sign(u), True), 0.55)
        return finish(put(f, T_LAW, ease(u, 0.2, 0.6) * (1 - ease(u, 2.0, 2.4))), i, True)
    if t < 15.0 and CLEAN:  # backgrounds get footage here, not type
        u = t - 12.0
        return finish(grade(laptop(u)) * ease(u, 0, 0.25), i)
    if t < 15.0:
        u = t - 12.0
        k = 0 if u < 1.5 else 1
        f = news[k].copy()
        # a slow push on the page
        z = 1 + 0.02 * (u - 1.5 * k)
        M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, z)
        f = cv2.warpAffine(f, M, (W, H), borderMode=cv2.BORDER_REPLICATE)
        return finish(f * (0.6 + 0.4 * ease(u - 1.5 * k, 0, 0.12)), i, flat=True)
    for (a, b), get, layer in [((15.0, 18.0), office, T_WHO), ((18.0, 21.0), board, T_ACC), ((21.0, 24.0), hands, T_PAGE)]:
        if t < b:
            u = t - a
            f = scrim(grade(get(u)), 0.6)
            f = f * ease(u, 0, 0.25)
            return finish(put(f, layer, ease(u, 0.3, 0.8) * (1 - ease(u, 2.6, 3.0))), i)
    if t < 27.0:
        u = t - 24.0
        f = scrim(grade(panel(u).astype(np.float32), warm=False), 0.6)
        return finish(put(f, T_SAME, ease(u, 0.3, 0.9) * (1 - ease(u, 2.6, 3.0))), i)
    return finish(endcard(t - 27.0), i, flat=True)


def write_video(path, n):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path], stdin=subprocess.PIPE)
    for i in range(n):
        f = frame(i)
        p.stdin.write(f.tobytes())
        if i == 27 * FPS + 30 and not CLEAN:
            Image.fromarray(f).save(os.path.join(OUT, "trailer.jpg"), quality=86)
    p.stdin.close()
    p.wait()


CLEAN = True
raw = os.path.join(OUT, "trailer-clean-raw.mp4")
write_video(raw, 27 * FPS)  # backgrounds loop the modern footage (12 to 27 s): sharp on phones, no type
clean = os.path.join(OUT, "trailer-clean.mp4")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "12", "-i", raw, "-c:v", "libx264", "-crf", "25", "-pix_fmt", "yuv420p",
                "-movflags", "+faststart", "-an", clean], check=True)
os.remove(raw)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", clean, "-vf", "crop=ih*0.75:ih,scale=608:810", "-c:v", "libx264", "-crf", "26",
                "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", os.path.join(OUT, "trailer-portrait.mp4")], check=True)
for name, vf in [("trailer-clean.jpg", "scale=1440:810"), ("trailer-portrait.jpg", "crop=ih*0.75:ih,scale=608:810")]:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "4.5", "-i", clean, "-vf", vf, "-frames:v", "1", "-q:v", "3", os.path.join(OUT, name)], check=True)
CLEAN = False
silent = os.path.join(OUT, "trailer-silent.mp4")
write_video(silent, 30 * FPS)

# --- Sound: archival voice, music, effects --------------------------------
A = lambda n: os.path.join(SRC, "audio", n)
inputs = [
    os.path.join(SRC, "20-ada-speech-close-1990.mp4"),  # 0 Bush
    os.path.join(SRC, "21-ada-signing-pen-1990.mp4"),   # 1 applause at the signing
    A("music-ambient-piano-and-strings-10711.mp3"),     # 2
    A("sfx-typewriter-typing-68696.mp3"),               # 3
    A("sfx-page-turn-73471.mp3"),                       # 4
    A("sfx-riser-dreamy-523158.mp3"),                   # 5
    A("sfx-slow-swoosh-567191.mp3"),                    # 6
]
if VO:
    inputs.append(VO)                                    # 7
fc = [
    "[0:a]atrim=24.4:32.0,asetpts=N/SR/TB,highpass=f=90,lowpass=f=7000,volume=1.6,afade=t=in:d=0.15,afade=t=out:st=7.3:d=0.3,adelay=2000|2000[bush]",
    "[1:a]atrim=36.0:40.0,asetpts=N/SR/TB,volume=0.55,afade=t=in:d=0.5,afade=t=out:st=2.8:d=1.2,adelay=9300|9300[cheer]",
    "[2:a]atrim=0:30,asetpts=N/SR/TB,volume='if(lt(t,9.6),0.18,if(lt(t,12),0.18+(t-9.6)*0.12,0.5))':eval=frame,afade=t=in:st=1.5:d=2,afade=t=out:st=28.4:d=1.6[music]",
    "[3:a]atrim=0:1.4,asetpts=N/SR/TB,volume=0.5,afade=t=out:st=1.1:d=0.3,adelay=150|150[type1]",
    "[3:a]atrim=3:4.3,asetpts=N/SR/TB,volume=0.35,afade=t=out:st=1.0:d=0.3,adelay=12050|12050[type2]",
    "[4:a]atrim=0:1.0,asetpts=N/SR/TB,volume=0.6,adelay=13450|13450[page]",
    "[5:a]atrim=0:3.2,asetpts=N/SR/TB,volume=0.45,afade=t=in:d=1.5,afade=t=out:st=2.8:d=0.4,adelay=23900|23900[rise]",
    "[6:a]atrim=0:2.4,asetpts=N/SR/TB,volume=0.5,adelay=26700|26700[swoosh]",
]
mix = "[bush][cheer][music][type1][type2][page][rise][swoosh]"
if VO:
    fc.append("[7:a]asetpts=N/SR/TB,volume=1.0[vo]")
    mix += "[vo]"
n = mix.count("[")
fc.append(f"{mix}amix=inputs={n}:normalize=0,atrim=0:30,alimiter=limit=0.89,loudnorm=I=-16:TP=-1.5:LRA=11[a]")
cmd = ["ffmpeg", "-v", "error", "-y", "-i", silent]
for p in inputs:
    cmd += ["-i", p]
# shift input indexes by one because the silent cut is input 0
graph = ";".join(fc)
for k in range(len(inputs) - 1, -1, -1):
    graph = graph.replace(f"[{k}:a]", f"[{k + 1}:a]")
cmd += ["-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", os.path.join(OUT, "trailer.mp4")]
subprocess.run(cmd, check=True)
print("done", OUT)
