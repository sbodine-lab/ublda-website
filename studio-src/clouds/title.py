"""The sky behind the titles of the consulting pages.
python title.py folder-of-renders out-folder"""
import sys
import numpy as np
from PIL import Image

W, H = 1920, 760


def main(src, out):
    y = np.linspace(0, 1, H)[:, None, None]
    top, low = np.array([104, 166, 226.]), np.array([214, 231, 245.])
    sky = Image.fromarray(np.broadcast_to(top + (low - top) * y ** .8, (H, W, 3)).round().astype(np.uint8))
    # name, left, bottom, width, how much air is in front, turned round
    for name, x, foot, w, air, flip in (
        ("bank", 640, 430, 420, .5, 0), ("ridge", 980, 520, 640, .3, 1), ("puff", 330, 600, 460, .42, 0),
        ("tower", 1230, 700, 900, .04, 0), ("ridge", 780, 760, 720, .12, 0), ("bank", 240, 800, 760, .2, 1),
    ):
        im = Image.open(f"{src}/{name}.png").convert("RGBA")
        im = im.crop(im.getchannel("A").point(lambda a: 255 * (a > 8)).getbbox())
        if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        a = np.asarray(im).astype(np.float32)
        between = a[..., [0, 2]].mean(axis=2)
        a[..., 1] += .55 * np.maximum(between - a[..., 1], 0)
        a[..., :3] = np.clip(a[..., :3] * 1.06, 0, 255) * (1 - air) + np.array([196, 220, 243.]) * air
        cloud = Image.fromarray(a.round().clip(0, 255).astype(np.uint8))
        sky.paste(cloud, (x, foot - im.height), cloud)
    sky.save(f"{out}/title-sky.avif", quality=50, speed=3)
    sky.save(f"{out}/title-sky.webp", quality=70, method=6)
    small = sky.crop((860, 0, 1920, H)).resize((760, 545), Image.LANCZOS)
    small.save(f"{out}/title-sky-mobile.avif", quality=50, speed=3)
    small.save(f"{out}/title-sky-mobile.webp", quality=70, method=6)


if __name__ == "__main__":
    main(*sys.argv[1:3])
