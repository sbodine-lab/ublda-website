"""Draws the paper in the collage on /events/december-panel.

Each band follows the outlines of the cut-out headshots in public/guests, so
run this again after changing a headshot, a place or a color:

    pip install "shapely>=2" opencv-python-headless pillow
    python scripts/panel-collage.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
import shapely
from PIL import Image
from shapely import affinity
from shapely.geometry import Point, Polygon

ROOT = Path(__file__).resolve().parent.parent
# The curve each portrait is cut along: center x and y, then half its width and
# height, in the pixels of a 900 by 1125 picture.
CUTS = {
    "damon": (480, 540, 405, 590),
    "page": (450, 560, 440, 540),
    "wathore": (450, 540, 440, 560),
    "bernstein": (470, 520, 425, 575),
    "joshi": (438, 560, 402, 540),
}
# Paper around one person, from the inside out: how far it reaches and its color.
OWN = {
    "damon": [(13, "sand"), (24, "navy"), (48, "gold")],
    "page": [(13, "mint"), (38, "olive")],
    "wathore": [(13, "gold"), (24, "paper"), (48, "teal")],
    "bernstein": [(13, "gold"), (24, "paper"), (50, "teal")],
    "joshi": [(13, "teal"), (38, "navy")],
}
# Paper around everyone.
SHARED = [(66, "mint"), (96, "gold"), (106, "paper"), (148, "teal"), (192, "navy"), (204, "mint"), (244, "olive"), (300, "sand"), (312, "navy"), (370, "teal"), (420, "gold")]
# Where each picture's top left corner goes and its scale. Later ones are in front.
LAYOUTS = {
    "wide": (1600, 900, {"damon": (585, 60, 0.52), "page": (165, 40, 0.42), "wathore": (1090, 55, 0.46), "bernstein": (395, 330, 0.46), "joshi": (845, 325, 0.46)}),
    "tall": (800, 1060, {"damon": (375, 40, 0.42), "page": (60, 10, 0.36), "wathore": (400, 355, 0.4), "bernstein": (45, 365, 0.4), "joshi": (235, 635, 0.36)}),
}


def outline(name):
    alpha = np.array(Image.open(ROOT / f"public/guests/{name}-cut-900.webp").getchannel("A"))
    edges, _ = cv2.findContours((alpha > 110).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    person = Polygon(max(edges, key=cv2.contourArea)[:, 0, :]).buffer(0)
    x, y, rx, ry = CUTS[name]
    return person.intersection(affinity.scale(Point(x, y).buffer(1, 64), rx, ry))


def ring_path(ring, soft, step):
    """A closed curve, evenly spaced and smoothed the way scissors would be."""
    n = max(24, int(ring.length / 4))
    points = np.array([ring.interpolate(i / n, normalized=True).coords[0] for i in range(n)])
    sigma = soft / (ring.length / n)
    k = np.arange(-int(sigma * 3) - 1, int(sigma * 3) + 2)
    weight = np.exp(-(k**2) / (2 * sigma**2))
    points = sum(w * np.roll(points, i, 0) for i, w in zip(k, weight / weight.sum()))
    points = points[:: max(1, round(step / (ring.length / n)))]
    middle = np.round((points + np.roll(points, -1, 0)) / 2).astype(int)
    points = np.round(points).astype(int)
    # Steps from the last point are shorter to write than places on the page.
    before = np.roll(middle, 1, 0)
    steps = np.hstack([points - before, middle - before])
    return f"M{before[0][0]} {before[0][1]}q" + " ".join(" ".join(map(str, step)) for step in steps).replace(" -", "-") + "z"


def paper(shape, reach):
    soft = 12 + reach * 0.5
    grown = shape.buffer(reach + soft, 24).buffer(-soft, 24)
    parts = getattr(grown, "geoms", [grown])
    rings = [r for p in parts for r in (p.exterior, *(i for i in p.interiors if Polygon(i).area > 1500))]
    return "".join(ring_path(r, 10 + reach * 0.08, 34 + reach * 0.2) for r in rings)


people = {name: outline(name) for name in CUTS}
sizes = LAYOUTS["wide"][2]
out = {
    "people": [
        {
            "id": name,
            "cut": "ellipse({:.1f}% {:.1f}% at {:.1f}% {:.1f}%)".format(CUTS[name][2] / 9, CUTS[name][3] / 11.25, CUTS[name][0] / 9, CUTS[name][1] / 11.25),
            "paper": [[color, paper(shape, reach / sizes[name][2])] for reach, color in reversed(OWN[name])],
            **{layout: [round(x / w * 100, 2), round(y / h * 100, 2), round(900 * s / w * 100, 2)] for layout, (w, h, places) in LAYOUTS.items() for x, y, s in [places[name]]},
        }
        for name, shape in people.items()
    ],
}
for layout, (w, h, places) in LAYOUTS.items():
    group = shapely.union_all([affinity.translate(affinity.scale(people[k], s, s, origin=(0, 0)), x, y) for k, (x, y, s) in places.items()])
    out[layout] = {"box": f"0 0 {w} {h}", "paper": [[color, paper(group, reach)] for reach, color in reversed(SHARED)]}
(ROOT / "src/features/equator/panelCollage.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
