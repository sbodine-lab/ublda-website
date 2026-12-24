"""Makes public/film/end/glass*.webp: which part of the stills is clear glass, so
that sky/falls.css lets rain and snow fall outside the windows only.
Run `python3 scripts/end-stills/glass.py`. It needs Pillow and NumPy."""
import os
import numpy as np
from PIL import Image

HERE = os.path.join(os.path.dirname(__file__), "../../public/film/end/")
# From footer/endView.ts: where the room's picture and the still are, as left, right, bottom and top.
SHAPES = {
    "": ("room", (-1.01, 1.04, -.78, .87), (-.975, 1, -.4, .8), 988),
    "-portrait": ("room-upright", (-.54, .66, -.78, .87), (-.5, .62, -.5, .8), 728),
}
for end, (room, (left, right, bottom, top), (l, r, b, t), wide) in SHAPES.items():
    masks = Image.open(f"{HERE}{room}-masks.avif").convert("L")
    w, h = masks.width // 2, masks.height // 2
    x, y = w / (right - left), h / (top - bottom)
    size = wide, round(wide * (t - b) / (r - l))
    cover = np.asarray(masks.crop((0, 0, w, h)).resize(size, Image.LANCZOS, ((l - left) * x, (top - t) * y, (r - left) * x, (top - b) * y))) / 255
    clear = np.clip((.985 - cover) / .025, 0, 1) * (1 - cover)
    alpha = Image.fromarray((clear * 255).astype("uint8"))
    out = Image.merge("RGBA", [Image.new("L", size)] * 3 + [alpha])
    out.save(f"{HERE}glass{end}.webp", quality=1, alpha_quality=60, method=6)
    print(end, size, os.path.getsize(f"{HERE}glass{end}.webp"), clear.mean())
