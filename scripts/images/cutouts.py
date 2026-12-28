"""Makes the smaller copies of a cut-out headshot from its 900 px file. Run it after adding one:
pip install pillow numpy; python scripts/images/cutouts.py public/guests/<id>-cut-900.webp"""
import sys

import numpy as np
from PIL import Image

for path in sys.argv[1:]:
    px = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32) / 255
    # Scaled with the color weighted by its alpha, so no fringe appears along the cut.
    px[..., :3] *= px[..., 3:]
    for width in (300, 420, 640):
        height = round(width * px.shape[0] / px.shape[1])
        out = np.stack([np.asarray(Image.fromarray(px[..., i]).resize((width, height), Image.LANCZOS)) for i in range(4)], -1).clip(0, 1)
        alpha = out[..., 3:]
        out[..., :3] = np.where(alpha > 1 / 255, out[..., :3] / np.maximum(alpha, 1 / 255), 0).clip(0, 1)
        Image.fromarray((out * 255 + .5).astype(np.uint8)).save(path.replace("-900.", f"-{width}."), quality=82, alpha_quality=90, method=6)
