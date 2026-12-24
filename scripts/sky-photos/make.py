"""Makes the photographs of clouds that glsl/sky.ts reads: public/film/sky-*.avif,
and sky-*-portrait.avif for upright screens. Then it writes what it measured into
src/features/equator/sky/photos.ts.

  python scripts/sky-photos/make.py FOLDER [name ...]

FOLDER holds the 16K .hdr panoramas named in SKIES, from polyhaven.com. They are
CC0. Needs numpy, scipy and Pillow, and about a minute for each picture.

A picture stores (light / scale) ^ (1 / 2.2). Where the sky in it was clear there
is a plain ramp of color instead, the key. The shader takes how far a dot is from
the key for how much cloud is there, and lays that over the sky of any hour. The
ground, the stars and the glare of the sun are taken out here."""
import io
import json
import os
import re
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from panorama import SHARP, SPAN, TOP, clear_sky, grid, ground, luma, window, without_stars

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../")
WIDE, UPRIGHT, HIGH = 120, 72, 60  # degrees across, and up from the horizon
MOST = {"": 260_000, "-portrait": 90_000}  # bytes

# facing   the middle of the picture, as a bearing in the panorama
# low      no clear sky is looked for below this height
# lift     how far down the sky is drawn to cover hills or trees
# sure     how fast a difference from the clear sky counts as cloud. 0 where all is cloud
# haze     differences below the first number are left out, those above the second kept
# even     how much of the light round the sun to take out of the clear sky, and level of the clouds
# knee     light above this is held back
# plain    how much color to take out of the clouds
# specks   bright bits of cloud smaller than this many square degrees are left out
SKIES = {
    "fair": dict(of="kloofendal_48d_partly_cloudy_puresky", facing=180, low=6, sure=2.6, haze=(0.012, 0.085), ground=None),
    # Upright screens look higher up, where that part of the sky is empty. So
    # theirs is taken further round and from higher up. It shares its numbers.
    "fair-portrait": dict(of="kloofendal_48d_partly_cloudy_puresky", facing=143, low=6, sure=2.6, haze=(0.012, 0.085), ground=None, like="fair", rise=1.36, aside=-2),
    "broken": dict(of="rural_landscape", facing=180, low=7, lift=4.2, sure=2.6, haze=(0.012, 0.085), plain=1, level_ramp=True, specks=9),
    "low": dict(of="overcast_soil_puresky", facing=225, sure=0, ground=None),
    "sunrise": dict(of="grasslands_sunset", facing=180, low=5, lift=2.6, sure=3.2),
    "sunset": dict(of="flamingo_pan", facing=104, low=9, lift=2.2, sure=3.4, even=0.8),
    "dusk": dict(of="umhlanga_sunrise", facing=104, low=5, lift=1.2, sure=3.4, even=0.6, haze=(0.008, 0.05), level=0.8, knee=0.66, solid=0.6),
    "night": dict(of="clarens_night_02", facing=200, low=11, lift=7, sure=2.8, plain=0.82, ground="grass", moonlit=True),
}
TRACE = 0.02  # the shader's: closer to the key than this there is no cloud

store = lambda light: np.maximum(light, 0) ** (1 / 2.2)
ramp = lambda up: np.exp(-np.maximum(up, 0) / 14)
between = lambda low, high, k: low * k[:, None] + high * (1 - k[:, None])
blur = lambda of, wide: np.stack([nd.gaussian_filter(of[..., c], wide) for c in range(3)], -1)
size = lambda of, to, how: np.asarray(Image.fromarray(of.astype(np.float32)).resize(to, how))


def twigs(light, land, up, name):
    """Bare branches: dark specks close above what is known to be ground."""
    bright, (tall, wide) = luma(light), light.shape[:2]
    large = lambda of: of.repeat(4, 0).repeat(4, 1)[:tall, :wide]
    dark = nd.gaussian_filter(bright, 1.5) / large(nd.percentile_filter(bright[::4, ::4], 75, size=(9, 31))) < 0.8
    near = large(nd.binary_dilation(land[::4, ::4], iterations=20 if name == "broken" else 12))
    land = land | nd.binary_dilation(dark & near & (up < (7.2 if name == "broken" else 13))[:, None], iterations=5)
    return nd.binary_closing(land, iterations=8) | land


def without_birds(light, up):
    """Small dark specks high in the sky, filled from the sky around them."""
    bright = luma(light)
    bird = (nd.grey_closing(bright, (21, 21)) > bright * 1.18) & (up > 15)[:, None]
    bird = nd.binary_dilation(bird, iterations=6)
    seen = nd.gaussian_filter((~bird).astype(np.float32), 8)[..., None]
    return np.where(bird[..., None], blur(light * ~bird[..., None], 8) / np.maximum(seen, 1e-3), light)


def behind_trees(off, land, up):
    """The sky on either side of a tree, mirrored behind it."""
    wide = off.shape[1]
    edge = np.pad(land, 120)
    edge[-120:] = True
    whole = nd.binary_closing(edge[::2, ::2], structure=np.ones((1, 70))).repeat(2, 0).repeat(2, 1)[: edge.shape[0], : edge.shape[1]]
    land = whole[120:-120, 120:-120] | land
    land = nd.gaussian_filter1d(land.astype(np.float32), 10, axis=0) > 0.35

    def fold(k, start, end):  # stays within one stretch of sky
        run = end - start
        k = np.mod(k - start, 2 * run)
        return start + np.where(k < run, k, 2 * run - 1 - k)

    for y in np.nonzero((land.sum(1) > 0) & (up > 2.4))[0]:
        runs = [(run[0].start, run[0].stop) for run in nd.find_objects(nd.label(land[y])[0])]
        for i, (start, end) in enumerate(runs):
            before = runs[i - 1][1] if i else 0
            after = runs[i + 1][0] if i + 1 < len(runs) else wide
            left, right = start - before >= 12, after - end >= 12
            if not left and not right:
                continue
            x = np.arange(start, end)
            t = ((x - start + 0.5) / (end - start))[:, None]
            t = t * t * (3 - 2 * t) if left and right else np.full_like(t, 0 if left else 1)
            a = off[y, fold(2 * start - 1 - x, before, start)] if left else 0
            b = off[y, fold(2 * end - 1 - x, end, after)] if right else 0
            off[y, start:end] = a * (1 - t) + b * t
        land[y] = False
    return land


def fill(off, land):
    """The rest of the ground, from the sky around it, near to far."""
    tall, wide = land.shape
    small = (wide // 4, tall // 4)
    sky = (~nd.binary_dilation(land, iterations=3)).astype(np.float32)
    off = off * sky[..., None]
    done, part = sky > 0, size(sky, small, Image.BOX)
    colors = [size(off[..., c], small, Image.BOX) for c in range(3)]
    for far in (1.5, 4, 10, 25, 60):
        weight = nd.gaussian_filter(part, far)
        now = (size(weight, (wide, tall), Image.BILINEAR) > 0.03) & ~done
        if now.any():
            for c in range(3):
                off[..., c][now] = size(nd.gaussian_filter(colors[c], far) / np.maximum(weight, 1e-4), (wide, tall), Image.BILINEAR)[now]
        done |= now
    if land.any():
        soft = nd.gaussian_filter((sky <= 0).astype(np.float32), 3)[..., None]
        off = off * (1 - soft) + blur(off, 5) * soft
    return off


def photograph(folder, name, known):
    """The picture as it is stored, from 0 to 1, and what was measured in it."""
    it = SKIES[name]
    light = window(os.path.join(folder, it["of"] + ".hdr"), it["facing"])
    if it.get("moonlit"):
        light = without_stars(light)
    if name == "sunset":
        light = without_birds(light, grid(light.shape[:2])[0])
    tall, wide = light.shape[:2]
    up, _ = grid((tall, wide))
    land = np.zeros((tall, wide), bool)
    if it.get("ground", "dark"):
        land = ground(light, grass=it.get("ground") == "grass")
        if name in ("broken", "sunset"):
            land = twigs(light, land, up, name)
        land = nd.binary_dilation(land, iterations=14 if name == "sunset" else 4)
    land |= (up < 0.4)[:, None]

    sure, like = it["sure"], known.get(it.get("like"))
    if sure:
        clear = clear_sky(light, ~land & (up > it["low"])[:, None])
        if it.get("level_ramp"):
            clear = np.broadcast_to(np.exp(np.log(clear).mean(1, keepdims=True)), light.shape).copy()
        if it.get("even"):
            bright = luma(clear)
            gain = ((np.exp(np.log(bright).mean(1, keepdims=True)) / bright) ** it["even"])[..., None]
            light, clear = light * gain, clear * gain
        if it.get("level"):
            small = (wide // 8, tall // 8)
            weight = nd.gaussian_filter(size(1.0 - land, small, Image.BOX), 30)
            large = nd.gaussian_filter(size(np.log(luma(light)) * (1.0 - land), small, Image.BOX), 30) / np.maximum(weight, 1e-3)
            usual = np.median(large[: TOP * SHARP // 8 - 8], axis=1)
            usual = np.append(usual, np.full(len(large) - len(usual), usual[-1]))
            gain = size(np.exp((usual[:, None] - large) * it["level"]), (wide, tall), Image.BILINEAR)[..., None]
            light, clear = light * gain, clear * gain
    scale = like["scale"] if like else float(0.86 / np.percentile(luma(light[::5, ::5])[~land[::5, ::5]], 99.6))
    light = light * scale
    found = dict(scale=scale, sure=sure, low=[0, 0, 0], high=[0, 0, 0])

    if sure:
        clear = clear * scale
        some = (up > 1) & (up < HIGH)
        k = ramp(up[some])
        mean = np.exp(np.log(clear[:, 300:-300]).mean(1))[some]
        ends = np.clip(np.linalg.lstsq(np.stack([k, 1 - k], -1), store(mean), rcond=None)[0], 0.02, 0.98)
        if like:
            ends = np.array([like["low"], like["high"]])
        rows = lambda up: between(ends[0], ends[1], ramp(up)).astype(np.float32)[:, None]
        key = rows(up)
        cloud = lambda stored: np.clip((np.sqrt(((stored - key) ** 2).sum(-1)) - TRACE) * sure, 0, 1)

        def settle(much, light, clear):  # the cloud that reads back as itself
            for _ in range(24):
                much = 0.5 * much + 0.5 * cloud(store(light + (1 - much[..., None]) * (key**2.2 - clear)))
            return much

        least, all_of_it = it.get("haze", (0.01, 0.03))
        off = np.sqrt(((store(light) - store(clear)) ** 2).sum(-1))
        k = np.clip((nd.gaussian_filter(off, 5 if "haze" in it else 1.2) - least) / (all_of_it - least), 0, 1)
        light = clear + (light - clear) * (k * k * (3 - 2 * k))[..., None]
        if it.get("knee"):
            bright = luma(light)
            light = light * (np.where(bright > it["knee"], it["knee"] + (bright - it["knee"]) * 0.45, bright) / bright)[..., None]
        much = cloud(store(light) + key - store(clear))
        if it.get("plain"):
            much = settle(much, light, clear)
            own = np.maximum(light - (1 - much[..., None]) * clear, 0)  # the light of the cloud alone
            if it.get("moonlit"):
                own, much = blur(own, 1.6), nd.gaussian_filter(much, 1.6)
            bright, solid = luma(own), (much > 0.7) & ~land
            tint = np.array([0.90, 1, 1.12] if it.get("moonlit") else [0.965, 1, 1.02])
            own = own * (1 - it["plain"]) + it["plain"] * bright[..., None] * tint
            if it.get("moonlit"):  # takes out the light of the town below
                row = nd.gaussian_filter1d((bright * solid).sum(1), 25) / np.maximum(nd.gaussian_filter1d(solid.sum(1).astype(float), 25), 1e-3)
                row[row <= 0] = np.median(row[row > 0])
                own = own * (np.clip(np.median(bright[solid]) / np.maximum(row, 1e-3), 0.2, 2) ** 0.75)[:, None, None]
                own *= 0.62 / np.percentile(luma(own)[solid], 98)
                ends = np.array([[0.50, 0.62, 0.74], [0.25, 0.40, 0.60]])
                key = rows(up)
                clear = np.broadcast_to(key**2.2, light.shape).copy()
            light = (own + (1 - much[..., None]) * clear).astype(np.float32)
        much = settle(much, light, clear)
        off = store(np.maximum(light + (1 - much[..., None]) * (key**2.2 - clear), 0)) - key
        # Thin cloud shows the grain of the film most, so it is smoothed there.
        read = lambda off: np.clip((np.sqrt((off**2).sum(-1)) - TRACE) * sure, 0, 1)
        thin = nd.gaussian_filter(read(off), 4)
        k = np.clip((0.75 - thin) / 0.45, 0, 1)[..., None]
        off = off * (1 - k) + blur(off, 2.4) * k
        # A faint patch that is darker than the clear sky is a miss of the ramp, not cloud.
        off *= 1 - (np.clip(-nd.gaussian_filter(luma(off), 4) / 0.012, 0, 1) * np.clip((0.6 - thin) / 0.4, 0, 1))[..., None]
        if it.get("specks"):
            label, many = nd.label((nd.gaussian_filter(read(off), 2) > 0.06) & (nd.gaussian_filter(luma(off), 2) > 0))
            few = np.bincount(label.reshape(-1)) < it["specks"] * SHARP**2
            few[0] = False
            off *= 1 - np.clip(nd.gaussian_filter(nd.binary_dilation(few[label], iterations=12).astype(np.float32), 4), 0, 1)[..., None]
        found.update(low=ends[0].round(4).tolist(), high=ends[1].round(4).tolist())
    else:
        off = store(light)

    if name == "sunset":
        land = behind_trees(off, land, up)
    off = fill(off, land)

    # Draw the lowest part down to the horizon, and cut.
    to = (HIGH * SHARP - 0.5 - np.arange(HIGH * SHARP)) / SHARP
    y = (TOP - (to + it.get("lift", 0) * np.exp(-to / 12))) * SHARP - 0.5
    row = np.clip(np.floor(y).astype(int), 0, tall - 2)
    k = (y - row)[:, None, None].astype(np.float32)
    left = (SPAN - WIDE) // 2 * SHARP
    off = (off[row] * (1 - k) + off[row + 1] * k)[:, left : left + WIDE * SHARP]
    if sure:
        key = rows(to)
        stored, much = off + key, read(off)
        own = stored**2.2 - (1 - much[..., None]) * key**2.2
    else:
        stored, much = off, np.ones(off.shape[:2], np.float32)
        own = stored**2.2
    some = (slice(200, -200, 4), slice(None, None, 4))
    solid = much[some] > it.get("solid", 0.8)
    colors = (own / np.maximum(much, 0.2)[..., None])[some][solid]
    bright = luma(colors)
    high, low = np.percentile(bright, [90, 12])
    found.update(lit=colors[bright > high].mean(0).round(3).tolist(), shade=colors[bright < low].mean(0).round(3).tolist())
    if it.get("moonlit"):
        stored = stored[:, ::-1]
    return np.clip(stored, 0, 1).astype(np.float32), found


def upright(stored, name, found):
    it = SKIES.get(name + "-portrait", {})
    left = int(((WIDE - UPRIGHT) / 2 + it.get("aside", 0)) * SHARP)
    stored = stored[:, left : left + UPRIGHT * SHARP]
    if not it.get("rise"):
        return stored
    up = HIGH - (np.arange(HIGH * SHARP) + 0.5) / SHARP
    key = between(np.array(found["low"]), np.array(found["high"]), ramp(up))[:, None]
    from_ = up * it["rise"]
    from_ = np.where(from_ > HIGH, 2 * HIGH - from_, from_)
    y = np.clip((HIGH - from_) * SHARP - 0.5, 0, HIGH * SHARP - 1.01)
    row = y.astype(int)
    k = (y - row)[:, None, None]
    return (stored - key)[row] * (1 - k) + (stored - key)[row + 1] * k + key


def save(stored, name, end, to):
    """As large a file as fits. The grain hides the steps between shades."""
    grain = np.random.default_rng(1).random(stored.shape[:2])[..., None]
    image = Image.fromarray((np.clip(stored, 0, 1) * 255 + grain).clip(0, 255).astype(np.uint8))
    if image.size != to:
        image = image.resize(to, Image.LANCZOS)
    low, high, best = 30, 82, None
    while low <= high:
        quality = (low + high) // 2
        file = io.BytesIO()
        image.save(file, "AVIF", quality=quality, speed=6, max_threads=4, subsampling="4:2:0", range="full")
        if file.tell() <= MOST[end]:
            best, low = file.getvalue(), quality + 1
        else:
            high = quality - 1
    open(f"{ROOT}public/film/sky-{name}{end}.avif", "wb").write(best)
    print(f"sky-{name}{end}.avif", len(best), flush=True)


def note(name, found):
    path = ROOT + "src/features/equator/sky/photos.ts"
    row = lambda of: "[" + ", ".join(f"{round(x, 3):g}" for x in of) + "]"
    text = f"low: {row(found['low'])}, high: {row(found['high'])}, sure: {found['sure']:g},\n    lit: {row(found['lit'])}, shade: {row(found['shade'])},\n"
    page, times = re.subn(rf'(file: "sky-{name}",\n    )low:.*?\n    lit:.*?\n', lambda m: m[1] + text, open(path).read(), flags=re.S)
    assert times == 1, name
    open(path, "w").write(page)


if __name__ == "__main__":
    folder, *names = sys.argv[1:]
    for name in names or [name for name in SKIES if "-" not in name]:
        stored, found = photograph(folder, name, {})
        save(stored, name, "", (3600, 1800))
        other = photograph(folder, name + "-portrait", {name: found})[0] if name + "-portrait" in SKIES else stored
        save(upright(other, name, found), name, "-portrait", (1728, 1440))
        note(name, found)
        print(name, json.dumps(found))
