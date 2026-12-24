"""Packs the renders of the courtyard into the pictures that courtShader.ts reads.

python pack.py renders out state ...

renders holds what all.sh makes for a state: state.npz (the court without its
oak), state-oak.npz, state-m.npz (how much open sky the glass mirrors) and the
same for a narrow strip further left. ways.sh adds state-way.npz, the view from
half way in, and wall.npz, the one at the glass. Each picture has the court on top and the
oak below it at half the size. Light is stored as (light / scale) ** (1 / 2.2). The masks are one grey
picture: what hides the sky, what the oak hides, and the mirrored sky.
"""
import io
import os
import sys

import numpy as np
from PIL import Image

LAMPS = 1.5
SPEED = int(os.environ.get("SPEED", 4))  # 8 is quick and a little worse
# Dots for one unit of the picture plane, the part of it each shape shows, the
# squeezed strip on the left, and the most kilobytes for each picture.
SHAPES = {
    "": dict(unit=1600, left=-0.72, right=0.64, strip=160, light=260, lamps=170, mask=330),
    "-portrait": dict(unit=1000, left=-0.72, right=0.56, strip=0, light=105, lamps=75, mask=125),
}
LOW, HIGH = -0.54, 0.46
POST, WAY_POST = -0.135, 0.29  # the glass corner in the first view and half way in
TREE = (-0.08, 0.66, -0.54, 0.46)
LIGHTS = {"sky": 1.0, "am": 1.0, "day": 1.0, "pm": 1.0, "lamps": LAMPS}


def resized(a, wide, tall):
    """A float picture at another size, without ringing below nothing."""
    if a.shape[1] == wide and a.shape[0] == tall:
        return a
    planes = a[..., None] if a.ndim == 2 else a
    done = [np.asarray(Image.fromarray(planes[..., i]).resize((wide, tall), Image.LANCZOS)) for i in range(planes.shape[-1])]
    return np.maximum(np.stack(done, -1).reshape((tall, wide) + a.shape[2:]), 0)


def spread(color, alpha, blurs=(0, 1.2, 3, 8, 24)):
    """The color of the oak without what is behind it, carried on past its edge
    so that nothing dark or bright bleeds in between the twigs."""
    from scipy import ndimage as nd

    sum_, weight = color.copy(), alpha.copy()
    done, got = np.zeros_like(color), np.zeros_like(alpha)
    for blur in blurs:
        c = np.stack([nd.gaussian_filter(sum_[..., i], blur) for i in range(3)], -1) if blur else sum_
        w = nd.gaussian_filter(weight, blur) if blur else weight
        take = np.clip(w / 0.25, 0, 1) * (1 - got)
        done += (c / np.maximum(w, 1e-4)[..., None]) * take[..., None]
        got += take
    return done / np.maximum(got, 1e-4)[..., None]


def sealed(view):
    """Closes the hair lines where the sky shines through the seams of the walls."""
    from scipy import ndimage as nd

    alpha = view["alpha"]
    closed = nd.grey_closing(alpha, 7)
    for name in LIGHTS:
        view[name] += (closed - alpha)[..., None] * spread(view[name], alpha, (0, 1.2, 3))
    view["alpha"] = closed
    return view


def glowing(light, end, soft):
    """Lamps behind the frosted side as a soft glow. Sharp, the columns and frames
    before them cut them into white splinters. end is the column where that side
    stops. All of it also gets an even color, which small files keep free of spots."""
    from scipy import ndimage as nd

    side = light[:, :end]
    bright = side.mean(-1)
    half = nd.grey_opening(bright[::2, ::2], (30, 30))
    base = resized(nd.gaussian_filter(half, 4), side.shape[1], side.shape[0])
    lamp = nd.binary_dilation((bright > 0.3) & (bright > 2 * base), iterations=8)
    plain = bright + (np.minimum(bright, base * 1.15) - bright) * nd.gaussian_filter(lamp.astype(np.float32), 3)
    glow = plain + nd.gaussian_filter(bright - plain, soft)
    blur = lambda a: resized(nd.gaussian_filter(a[::4, ::4], 12), side.shape[1], side.shape[0])
    weight = blur(plain) + 1e-5
    color = np.stack([blur(np.minimum(side[..., i], 0.3)) for i in range(3)], -1)
    color /= np.maximum(color.mean(-1, keepdims=True), 1e-5)
    return np.concatenate([glow[..., None] * np.where(weight[..., None] > 2e-4, color, 1), light[:, end:]], 1)


def mirrored(view):
    """How much open sky the glass mirrors, without the hair lines where the sky
    shines through the seams of the walls across the court."""
    from scipy import ndimage as nd

    return nd.grey_opening(view["sky"].mean(-1), 9)


def stored(light, scale):
    return (np.clip(light / scale, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)


def save(path, picture, most, exact=False):
    """The best AVIF that is no larger than most kilobytes."""
    image, low, high, best = Image.fromarray(picture), 40, 91, None
    while low <= high:
        q = (low + high) // 2
        out = io.BytesIO()
        image.save(out, "AVIF", quality=q, speed=SPEED, subsampling="4:0:0" if picture.ndim == 2 else "4:4:4" if exact else "4:2:0", range="full")
        if len(out.getvalue()) <= most * 1000:
            best, low = (q, out.getvalue()), q + 1
        else:
            high = q - 1
    q, data = best
    open(path, "wb").write(data)
    print(path, picture.shape[1], picture.shape[0], "quality", q, len(data) // 1000, "KB", flush=True)


def pack(renders, out, state, only=("", "-portrait")):
    read = lambda name: {k: v.astype(np.float32) for k, v in np.load(f"{renders}/{state}{name}.npz").items()}
    court, left, oak = sealed(read("")), read("-left"), read("-oak")
    court["lamps"] = glowing(court["lamps"], round((POST - SHAPES[""]["left"]) * 1600), 8)
    if state == "snow":
        # Half of the snow has blown off the twigs.
        bare = np.load(f"{renders}/bare-oak.npz")
        oak = {k: (v + bare[k].astype(np.float32)) / 2 for k, v in oak.items()}
    # The oak also shows faintly in the glass behind it. That part belongs to the court.
    from scipy import ndimage as nd

    oak["alpha"][nd.maximum_filter(oak["alpha"], 9) < 0.3] = 0
    mirror, mirror_left = mirrored(read("-m")), mirrored(read("-left-m"))
    full = court["alpha"].shape[1] / (0.64 + 0.72)
    leaves = {k: spread(oak[k], oak["alpha"]) for k in LIGHTS}
    for end in only:
        s = SHAPES[end]
        unit, strip = s["unit"], s["strip"]
        wide, tall = round((s["right"] - s["left"]) * unit), round((HIGH - LOW) * unit)
        part = slice(round((s["left"] + 0.72) * full), round((s["right"] + 0.72) * full))

        def whole(a, b):
            """The court with the strip that is squeezed on its left."""
            a = resized(a[:, part], wide, tall)
            return np.concatenate([resized(b, strip, tall), a], 1) if strip else a

        tree_wide, tree_tall = round((TREE[1] - TREE[0]) * unit), round((TREE[3] - TREE[2]) * unit)
        for name, scale in LIGHTS.items():
            top = whole(court[name], left[name])
            below = np.zeros((tree_tall // 2, top.shape[1], 3), np.float32)
            below[:, : tree_wide // 2] = resized(leaves[name], tree_wide // 2, tree_tall // 2)
            save(f"{out}/{state}-{name}{end}.avif", stored(np.concatenate([top, below]), scale), s["lamps" if name == "lamps" else "light"])
        solid = whole(court["alpha"], left["alpha"])
        shade = np.zeros((tree_tall, solid.shape[1]), np.float32)
        shade[:, :tree_wide] = resized(oak["alpha"], tree_wide, tree_tall)
        shine = np.zeros((tall // 2, solid.shape[1]), np.float32)
        half = whole(mirror, mirror_left)
        shine[:, : half.shape[1] // 2] = resized(half, half.shape[1] // 2, tall // 2)
        masks = np.clip(np.concatenate([solid, shade, shine]), 0, 1)
        save(f"{out}/{state}-mask{end}.avif", (masks * 255 + 0.5).astype(np.uint8), s["mask"])


# The pictures for the way in: dots for one unit, the part that the first and the last show, kilobytes.
WAYS = {
    "": dict(unit=1100, parts=[(-0.66, 0.60, -0.72, 0.5), (-0.66, 0.60, -0.5, 0.72)], light=145, lamps=105, mask=65),
    "-portrait": dict(unit=800, parts=[(-0.5, 0.5, -0.5, 0.8)] * 2, light=70, lamps=50, mask=30),
}


def pack_ways(renders, out, state):
    """The view from half way on top and the one right before the glass below it."""
    read = lambda name: {k: v.astype(np.float32) for k, v in np.load(f"{renders}/{name}.npz").items()}
    views = [sealed(read(f"{state}-way")), sealed(read("wall"))]
    views[0]["lamps"] = glowing(views[0]["lamps"], round((WAY_POST + 0.66) * 1100), 11)
    views[1]["lamps"] = glowing(views[1]["lamps"], views[1]["lamps"].shape[1], 20)
    mirrors = [mirrored(read(f"{state}-way-m")), mirrored(read("wall-m"))]
    full = views[0]["alpha"].shape[1] / (0.60 + 0.66)
    for end, s in WAYS.items():

        def cut(pictures):
            done = []
            for a, (x0, x1, y0, y1) in zip(pictures, s["parts"]):
                rows, columns = slice(round((0.8 - y1) * full), round((0.8 - y0) * full)), slice(round((x0 + 0.66) * full), round((x1 + 0.66) * full))
                done.append(resized(a[rows, columns], round((x1 - x0) * s["unit"]), round((y1 - y0) * s["unit"])))
            return np.concatenate(done)

        for name, scale in LIGHTS.items():
            save(f"{out}/{state}-way-{name}{end}.avif", stored(cut([v[name] for v in views]), scale), s["lamps" if name == "lamps" else "light"])
        solid, shine = cut([v["alpha"] for v in views]), cut(mirrors)
        masks = np.clip(np.stack([solid, shine, np.zeros_like(solid)], -1), 0, 1)
        save(f"{out}/{state}-way-mask{end}.avif", (masks * 255 + 0.5).astype(np.uint8), s["mask"], exact=True)


if __name__ == "__main__":
    for state in sys.argv[3:]:
        pack(sys.argv[1], sys.argv[2], state)
        pack_ways(sys.argv[1], sys.argv[2], state)
