"""Reads a window out of a panorama of the whole sky, and finds the clear sky
and the ground in it."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SHARP, TOP, LOW, SPAN = 30, 64, -6, 124  # dots per degree, and the window's top, bottom and width in degrees


def read(path, top, low):
    """A Radiance .hdr between two heights in degrees, as plain light."""
    data = open(path, "rb").read()
    head = data.index(b"\n\n") + 2
    size = data[head : data.index(b"\n", head)].split()
    tall, wide = int(size[1]), int(size[3])
    first, last = int((90 - top) * wide / 360), int((90 - low) * wide / 360)
    raw, out = np.frombuffer(data, np.uint8), np.zeros((last - first, wide, 4), np.uint8)
    at = data.index(b"\n", head) + 1
    for y in range(last):
        at += 4
        row = out[y - first] if y >= first else None
        for channel in range(4):
            x = 0
            while x < wide:
                run = data[at]
                at += 1
                same = run > 128
                run -= 128 * same
                if row is not None:
                    row[x : x + run, channel] = data[at] if same else raw[at : at + run]
                at += 1 if same else run
                x += run
    power = out[..., 3].astype(np.int32)
    return out[..., :3] * np.where(power > 0, np.ldexp(1.0, power - 136), 0).astype(np.float32)[..., None]


def window(path, facing):
    """The part of the sky round a bearing in the panorama, 30 dots to a degree."""
    light = read(path, TOP, LOW)
    wide = light.shape[1]
    across, middle = int(SPAN * wide / 360), int(((facing + 180) % 360) * wide / 360)
    part = light[:, np.arange(middle - across // 2, middle - across // 2 + across) % wide]
    part = np.minimum(np.minimum(part, 60000).astype(np.float16).astype(np.float32), 50)
    size = (SPAN * SHARP, (TOP - LOW) * SHARP)
    bands = [Image.fromarray(part[..., c]).resize(size, Image.LANCZOS) for c in range(3)]
    return np.maximum(np.stack([np.asarray(band) for band in bands], -1), 1e-6).astype(np.float32)


def luma(light):
    return light[..., 0] * 0.2126 + light[..., 1] * 0.7152 + light[..., 2] * 0.0722


def grid(shape):
    """The height and the bearing of each row and column."""
    return TOP - (np.arange(shape[0]) + 0.5) / SHARP, (np.arange(shape[1]) + 0.5) / SHARP - SPAN / 2


def without_stars(light):
    calm = nd.median_filter(light[::2, ::2], size=(7, 7, 1)).repeat(2, 0).repeat(2, 1)[: light.shape[0], : light.shape[1]]
    star = nd.binary_dilation((light > calm * 1.12).any(-1), iterations=2)
    return np.where(star[..., None], calm, light)


def ground(light, grass=False):
    """What stands in front of the sky: far darker than it, or green."""
    up = grid(light.shape[:2])[0]
    bright = luma(light)
    if grass:
        red, green, blue = light[..., 0], nd.gaussian_filter(light[..., 1], 2), nd.gaussian_filter(light[..., 2], 2)
        found = (blue < 1.22 * green) & (up < 15)[:, None] & (light[..., 2] < 1.5 * red + 9)
    else:
        usual = nd.gaussian_filter1d(np.median(bright[(up > 6) & (up < 20)], 0), 60)
        found = (bright < 0.42 * usual) & (up < 16)[:, None]
    found[up < 0.3] = True
    label, _ = nd.label(found)
    rooted = np.unique(label[int((TOP - 0.2) * SHARP)])
    return nd.binary_dilation(nd.binary_fill_holes(np.isin(label, rooted[rooted > 0])), iterations=5)


def basis(up, side):
    e, z, x = up / 60, side / 60, np.exp(-up / 9)
    return np.stack([np.ones_like(e), e, e * e, x, z, z * z, z * e, z * x, z * z * e], -1)


def clear_sky(light, sky, step=12):
    """The sky as it would be without clouds. Cloud is less blue than clear sky,
    so the smooth surface that is fitted leans on the bluest places."""
    up, side = grid(light.shape[:2])
    some = slice(step // 2, None, step)
    ups, sides = np.meshgrid(up[some], side[some], indexing="ij")
    dots, use = light[some, some].reshape(-1, 3), (sky[some, some] & (ups > 1)).reshape(-1)
    shape, gray = basis(ups.reshape(-1), sides.reshape(-1)), np.log(dots[:, 0] / dots[:, 2])
    weight = use.astype(float)
    solve = lambda weight, of: np.linalg.lstsq(shape * weight[:, None], (of.T * weight).T, rcond=None)[0]
    for _ in range(40):
        over = gray - shape @ solve(weight, gray)
        weight = use * np.where(over < 0.02, 1.0, np.exp(-(((over - 0.02) / 0.06) ** 2)) + 1e-4) * np.where(over < -0.18, 0.2, 1)
    logs = np.log(np.maximum(dots, 1e-6))
    found = solve(weight, logs)
    for _ in range(8):
        off = np.abs(logs - shape @ found).max(1)
        found = solve(weight * np.exp(-((off / 0.12) ** 2)) + 1e-5 * use, logs)
    whole = basis(*np.meshgrid(up, side, indexing="ij"))
    return np.stack([np.exp(whole @ found[:, c]) for c in range(3)], -1).astype(np.float32)
