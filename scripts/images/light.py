"""Makes the light copies of the pictures that the live drawings read, in
public/film/light. They have fewer dots and weigh about a third.
src/features/equator/lighter.ts says who gets them. The AVIF is for nearly
everyone and the WebP for browsers from before AVIF, such as those of iPhones
that stopped at iOS 15.

Run it again after any of the full pictures changed:
python scripts/images/light.py [part of a name ...]
"""
import io
import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

FILM = Path(__file__).resolve().parents[2] / "public/film"
LIGHT = FILM / "light"
# Which pictures, what is left of their width and height on wide screens and on
# upright ones, and the AVIF quality of colors and of masks. The shares are
# those in lighter.ts.
SETS = [
    ("court/*-way-lamps*.avif", 0.8, 0.8, 64, 64),
    ("court/*-way-*.avif", 0.8, 0.8, 54, 54),
    ("court/*-lamps*.avif", 0.625, 0.8, 76, 76),
    ("court/*.avif", 0.625, 0.8, 58, 54),
    ("sky-*.avif", 0.6, 0.75, 52, 52),
    ("ross-join-lamps*.avif", 0.8, 0.8, 64, 64),
    ("ross-join-sky*.avif", 0.8, 0.8, 54, 54),
    ("ross-join-mask.avif", 0.8, 0.8, 44, 44),
    ("garden-shell-*.avif", 0.75, 0.8, 54, 50),
    ("garden-tall-*.avif", 0.75, 0.8, 54, 50),
    ("end/city-*.avif", 0.6, 0.7, 54, 50),
    ("end/room-*.avif", 0.6, 0.7, 54, 50),
    ("end/ledge-*.avif", 0.6, 0.7, 54, 50),
    ("people.avif", 1, 1, 38, 38),
    ("tables.avif", 1, 1, 50, 50),
]


def upright(name):
    return "-portrait" in name or "-upright" in name


def parts(name):
    """Many files hold several pictures, side by side or above each other. Where they end across and down, as shares."""
    if name.startswith("court/") and "dark" not in name:
        return [1], [1 / 2, 1] if "-way-" in name else [2 / 5, 4 / 5, 1] if "mask" in name else [2 / 3, 1]
    if name == "ross-join-mask.avif":
        return [1], [1 / 4, 1 / 2, 3 / 4, 1]
    if name.startswith("garden") and "masks" in name:
        return [1 / 3, 2 / 3, 1], [1]
    if name.startswith("end/") and "masks" in name:
        return [1 / 2, 1], [1 / 2, 1]
    return [1], [1]


def shrunk(picture, name, share):
    """The picture at another size as numbers that keep their fractions. Each picture in it is
    made smaller by itself, or a line of its neighbor would show along its edge."""
    planes = [plane.convert("F") for plane in picture.split()]
    across, down = parts(name)

    def cuts(ends, side):
        full = [0] + [round(end * side) for end in ends]
        return [(a, b, max(1, round((b - a) * share / 2) * 2) if share < 1 else b - a) for a, b in zip(full, full[1:])]

    def part(plane, x, y):
        return np.asarray(plane.resize((x[2], y[2]), Image.LANCZOS, (x[0], y[0], x[1], y[1])))

    columns, rows = cuts(across, picture.width), cuts(down, picture.height)
    return np.stack([np.block([[part(plane, x, y) for x in columns] for y in rows]) for plane in planes], -1)


def whole(numbers, seed=1):
    """Whole numbers that are right on average, so soft dark tones neither shift nor band."""
    fine = np.floor(numbers + np.random.default_rng(seed).random(numbers.shape, np.float32)).clip(0, 255).astype(np.uint8)
    return Image.fromarray(fine[..., 0] if fine.shape[-1] == 1 else fine)


def saved(numbers, **how):
    """An AVIF without the slight shift to green that the encoder's rounding makes. At
    night the drawings make these pictures several times brighter, and it would show."""
    shift = 0
    for _ in range(2 if numbers.shape[-1] == 3 else 1):
        out = io.BytesIO()
        whole(numbers - shift).save(out, "AVIF", range="full", **how)
        got = np.asarray(Image.open(io.BytesIO(out.getvalue())).convert("RGB" if numbers.shape[-1] == 3 else "L"), np.float32)
        shift = (got.reshape(numbers.shape) - numbers).mean((0, 1))
    return out.getvalue()


def make(job):
    name, share, quality = job
    picture = Image.open(FILM / name)
    grey = picture.mode == "L"
    numbers = shrunk(picture, name, share if picture.width > 64 else 1)
    to = LIGHT / name
    to.parent.mkdir(parents=True, exist_ok=True)
    # The masks of the way in keep one thing in red and another in green, which share their color dots otherwise.
    exact = "way-mask" in name
    to.write_bytes(saved(numbers, quality=quality, speed=int(os.environ.get("SPEED", 4)), subsampling="4:0:0" if grey else "4:4:4" if exact else "4:2:0"))
    whole(numbers).convert("RGB").save(to.with_suffix(".webp"), "WEBP", quality=quality + 8, method=6)
    return name, numbers.shape[1::-1], (FILM / name).stat().st_size, to.stat().st_size, to.with_suffix(".webp").stat().st_size


jobs, seen = [], set()
for pattern, wide, tall, color, mask in SETS:
    for path in sorted(FILM.glob(pattern)):
        name = path.relative_to(FILM).as_posix()
        if name in seen or (sys.argv[1:] and not any(it in name for it in sys.argv[1:])):
            continue
        seen.add(name)
        jobs.append((name, tall if upright(name) else wide, mask if "mask" in name else color))
with ThreadPoolExecutor(os.cpu_count()) as pool:
    total = [0, 0, 0]
    for name, size, *weights in pool.map(make, jobs):
        total = [a + b for a, b in zip(total, weights)]
        print(f"{name:40} {size[0]}x{size[1]}", *(f"{it / 1000:6.0f}" for it in weights), "KB", flush=True)
    print("all", len(jobs), *(f"{it / 1e6:.1f} MB" for it in total))
