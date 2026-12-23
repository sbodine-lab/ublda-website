"""Splits the Ross courtyard photo into a sky plate and a building cutout for the
consulting page opening. Stacked, the two rebuild the photograph.
Needs numpy, opencv-python-headless and Pillow. Run from the repository root."""
import cv2
import numpy as np
from PIL import Image

D = 'public/consulting/'
photo = np.asarray(Image.open(D + 'ross-sky-2478.webp').convert('RGB')).astype(np.float32)
H, W = photo.shape[:2]
r, g, b = photo[..., 0], photo[..., 1], photo[..., 2]
step = lambda lo, hi, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - lo) / (hi - lo), 0, 1))

# Rooflines traced on the 2478 x 2160 photo.
roof = np.array([(0, 909), (85, 936), (312, 711), (460, 786), (460, 826), (500, 844), (640, 912), (731, 958),
                 (953, 1069), (1307, 1069), (1307, 1000), (1395, 970), (2176, 744), (2192, 690), (2405, 0),
                 (W, 0), (W, H), (0, H)], np.float32)
solid = np.zeros((H, W), np.uint8)
cv2.fillPoly(solid, [np.round(roof * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
solid = solid.astype(np.float32) / 255

# The oak and the ribbed wall are keyed by colour: only sky is bluer than it is green or red.
sky = step(3, 15, b - g) * step(95, 140, b)
tree = np.zeros((H, W), bool); tree[800:1130, 640:1480] = True
wall = np.zeros((H, W), bool); wall[0:760, 2160:] = True
near = cv2.dilate((solid > 0).astype(np.uint8), np.ones((25, 25))) > 0
_, labels, stats, _ = cv2.connectedComponentsWithStats((sky > .5).astype(np.uint8))
specks = stats[labels, cv2.CC_STAT_AREA] < 40
sky[specks & (sky > .5)] = 0
wall_key = 1 - step(-20, 25, r - b)
fg = solid.copy()
fg[tree] = np.maximum(solid, 1 - sky)[tree]
fg[wall & near] = (1 - wall_key)[wall & near]
fg[wall & ~near & (solid < .5)] = 0
right = np.zeros((H, W), bool); right[:, 2440:] = True
fg[right] = 1

# Fill the sky behind the building from the sky around it, coarse to fine.
known = (cv2.erode((fg < .02).astype(np.uint8), np.ones((13, 13)))).astype(np.float32)
_, labels, stats, _ = cv2.connectedComponentsWithStats(known.astype(np.uint8))
known[stats[labels, cv2.CC_STAT_AREA] < 50000] = 0  # gaps between the leaves
levels = [(photo * known[..., None], known)]
while min(levels[-1][1].shape) > 2:
    c, k = levels[-1]
    size = ((c.shape[1] + 1) // 2, (c.shape[0] + 1) // 2)
    levels.append((cv2.resize(c, size, interpolation=cv2.INTER_AREA), cv2.resize(k, size, interpolation=cv2.INTER_AREA)))
fill = levels[-1][0] / np.maximum(levels[-1][1], 1e-4)[..., None]
for c, k in reversed(levels[:-1]):
    up = cv2.resize(fill, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_LINEAR)
    w = np.clip(k * 1.0, 0, 1)[..., None]
    fill = c / np.maximum(k, 1e-4)[..., None] * w + up * (1 - w)
m = cv2.GaussianBlur(known, (0, 0), 2)[..., None] * known[..., None]
plate = photo * m + fill * (1 - m)

# Building colours with the sky taken back out of the soft edges.
a = fg[..., None]
cut = np.where(a > .04, np.clip((photo - (1 - a) * plate) / np.maximum(a, .04), 0, 255), photo)
inner = cv2.erode((fg > .97).astype(np.uint8), np.ones((3, 3))).astype(np.float32)
soft = cv2.GaussianBlur(photo * inner[..., None], (0, 0), 3) / np.maximum(cv2.GaussianBlur(inner, (0, 0), 3), 1e-3)[..., None]
edge = ((fg < .97) & (cv2.GaussianBlur(inner, (0, 0), 3) > .02))[..., None]
cut = np.where(edge, cut * .4 + np.clip(soft, 0, 255) * .6, cut)

# The title crosses the ribbed wall, so its pale highlights are held to a
# luminance that keeps white words at 4.5:1.
lin = np.where(cut / 255 <= .04045, cut / 255 / 12.92, ((np.maximum(cut, 0) / 255 + .055) / 1.055) ** 2.4)
lum = lin @ np.array([.2126, .7152, .0722], np.float32)
held = np.where(lum > .13, .13 + .035 * (1 - np.exp(-(lum - .13) / .035)), lum)
ground = lin * (held / np.maximum(lum, 1e-4))[..., None]
rust = np.array([.42, .09, .035], np.float32); rust = rust / (rust @ np.array([.2126, .7152, .0722], np.float32))
ground = np.where((lum > .13)[..., None], ground * .6 + rust * held[..., None] * .4, ground)
srgb = np.where(ground <= .0031308, ground * 12.92, 1.055 * np.maximum(ground, 0) ** (1 / 2.4) - .055) * 255
reach = (np.arange(W) > 2170)[None, :, None] * (1 - step(620, 900, np.arange(H, dtype=np.float32)))[:, None, None]
cut = srgb * reach + cut * (1 - reach)

rgb = np.clip(plate, 0, 255).astype(np.uint8)
rgba = np.dstack([np.clip(cut, 0, 255), fg * 255]).round().astype(np.uint8)
rgba[fg < .01] = 0

# The ribbed wall runs off the top of the photo. Both layers get more height so
# its edge can run out through the corner and never shows a cut when it drops.
E = 250
ys, xs = np.mgrid[0:E, 0:W].astype(np.float32)
up = E - ys
tall = np.vstack([cv2.remap(rgba, xs - up * .618, up, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT), rgba])
tall_sky = np.vstack([rgb[1:E + 1][::-1], rgb])

def save(arr, name, box=None, size=None, q=48, webp=78):
    im = Image.fromarray(arr)
    if box: im = im.crop(box)
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(f'{D}{name}.avif', quality=q, speed=4)
    im.save(f'{D}{name}.webp', quality=webp, method=5)

PHONE = (224, 0, 224 + 1234, 2160)
if __name__ == '__main__':
    save(tall_sky, 'ross-split-sky-1600', size=(1600, 1556))
    save(rgb, 'ross-split-sky-mobile', PHONE, (810, 1418))
    save(tall, 'ross-split-building-2200', size=(2200, 2140), q=50)
    save(tall, 'ross-split-building-1600', size=(1600, 1556), q=52)
    save(rgba, 'ross-split-building-mobile', PHONE, (960, 1680), webp=60)
