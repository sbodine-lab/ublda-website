"""Packs the rendered clouds into the one picture the site loads.
python atlas.py folder-of-renders out-folder"""
import sys
import cv2
import numpy as np
from PIL import Image

CELL, PAD = (683, 512), 20
ORDER = ["tower", "ridge", "bank", "puff", "top-a", "top-b"]


def main(src, out):
    sheet = np.zeros((1024, 2048, 4), np.uint8)
    for i, name in enumerate(ORDER):
        im = np.asarray(Image.open(f"{src}/{name}.png").convert("RGBA"))
        a = im[..., 3]
        ys, xs = np.where(a > 6)
        im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        room = (CELL[0] - 2 * PAD, CELL[1] - 2 * PAD)
        k = min(room[0] / im.shape[1], room[1] / im.shape[0])
        size = (round(im.shape[1] * k), round(im.shape[0] * k))
        pre = im.astype(np.float32)
        pre[..., :3] *= pre[..., 3:] / 255
        # The renderer cleans its colours but leaves the thin edges speckled.
        calm = cv2.bilateralFilter(cv2.medianBlur(im[..., 3], 5).astype(np.float32), 9, 60, 4)
        pre *= (calm / np.maximum(im[..., 3], 1))[..., None].clip(0, 1.6)
        pre = cv2.resize(pre, size, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
        alpha = np.clip(pre[..., 3:], 0, 255)
        rgb = np.where(alpha > 2, pre[..., :3] / np.maximum(alpha / 255, 1e-3), 0)
        # Shade comes out a little violet. Real cloud shade is the blue of the sky.
        between = rgb[..., [0, 2]].mean(axis=2)
        rgb[..., 1] += .55 * np.maximum(between - rgb[..., 1], 0)
        # Clouds sit in the middle of their cell, on its bottom edge if seen from the side.
        cx, cy = (i % 3) * CELL[0], (i // 3) * CELL[1]
        x = cx + (CELL[0] - size[0]) // 2
        y = cy + (CELL[1] - size[1]) // 2 if name.startswith("top") else cy + CELL[1] - PAD - size[1]
        sheet[y:y + size[1], x:min(x + size[0], 2048)] = np.dstack([np.clip(rgb, 0, 255), alpha]).round().astype(np.uint8)[:, :2048 - x]
        print(name, size, "x", x - cx, "y", y - cy)
    # The colour runs on past the edges, so shrinking it never brings in black.
    solid = (sheet[..., 3] > 8).astype(np.float32)
    colour, weight = sheet[..., :3].astype(np.float32) * solid[..., None], solid
    fill = np.zeros_like(colour)
    done = np.zeros_like(weight)
    for s in (2, 6, 18, 60):
        w = cv2.GaussianBlur(weight, (0, 0), s)
        c = cv2.GaussianBlur(colour, (0, 0), s) / np.maximum(w, 1e-4)[..., None]
        take = (done == 0) & (w > .002)
        fill[take], done[take] = c[take], 1
    fill[done == 0] = (226, 232, 243)
    sheet[..., :3] = np.where(solid[..., None] > 0, sheet[..., :3], fill).round()
    im = Image.fromarray(sheet)
    for name, size, q in (("clouds-2048", (2048, 1024), 50), ("clouds-1024", (1024, 512), 50)):
        small = im.resize(size, Image.LANCZOS)
        small.save(f"{out}/{name}.avif", quality=q, speed=3)
        small.save(f"{out}/{name}.webp", quality=74, method=6)


if __name__ == "__main__":
    main(*sys.argv[1:3])
