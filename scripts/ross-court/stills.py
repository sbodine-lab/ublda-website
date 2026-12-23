"""Makes the stills public/film/court*: the first picture of the home page for
every hour, ground and shape, drawn by the page itself.
Start the site with `npx vite --port 5199`, then run
`python scripts/ross-court/stills.py [bare snow spring] [day sunrise sunset night] [wide upright]`.
It needs Pillow and Playwright for Python. Set CHROME to use another browser."""

import base64
import io
import os
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), "../../public/film/court")
HOURS = ["day", "sunrise", "sunset", "night"]
GROUNDS = {"bare": "fair-bare", "snow": "winter", "spring": "fair-spring"}
# Each shape: the end of its name, its size and the most it may weigh. HeroScene shows the wide
# one like object-fit: cover, and court.css places the upright one.
SHAPES = {"wide": ("", (3024, 1296), 108), "upright": ("-portrait", (1024, 2000), 68)}
# Without the rest of the page, whose blurred glass is slow to draw in software.
FILL = """.club-film[data-scene] img { inset: 0 !important; width: 100% !important; height: 100% !important; }
.club-film > div, .club-hero > *, .club-head, main > :not(.club-opening), footer { visibility: hidden !important; backdrop-filter: none !important; }"""
# The page turns software drawing down. For stills it is fine.
ALLOW = """const get = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, how) {
  return get.call(this, kind, how && { ...how, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true });
};
// Early afternoon in Ann Arbor, so no night gets the moon of today.
Date.now = () => Date.UTC(2026, 11, 23, 19);"""


def fit(image, path, most):
    """Saves at the best quality that stays under a weight in KB."""
    low, high, best = 16, 66, None
    while low <= high:
        quality = (low + high) // 2
        file = io.BytesIO()
        image.save(file, "AVIF", quality=quality, speed=6)
        if file.tell() < most * 1024:
            best, low = (quality, file.getvalue()), quality + 2
        else:
            high = quality - 2
    with open(path + ".avif", "wb") as to:
        to.write(best[1])
    image.save(path + ".jpg", quality=78, progressive=True, optimize=True)
    print(os.path.basename(path), image.size, f"q{best[0]}", len(best[1]) // 1024, "KB", flush=True)


def main(asked):
    hours = [it for it in HOURS if it in asked] or HOURS
    grounds = [it for it in GROUNDS if it in asked] or list(GROUNDS)
    shapes = [it for it in SHAPES if it in asked] or list(SHAPES)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for end, (width, height), most in map(SHAPES.get, shapes):
            # With motion turned down the page draws the moment the still shows, once.
            page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
            page.add_init_script(ALLOW)
            for ground in grounds:
                for hour in hours:
                    page.goto(f"http://127.0.0.1:5199/?hero=court&sky={hour}-{GROUNDS[ground]}", wait_until="domcontentloaded")
                    page.add_style_tag(content=FILL)
                    page.evaluate("dispatchEvent(new Event('resize'))")
                    page.wait_for_selector(".club-film canvas[data-live]", timeout=120_000)
                    page.wait_for_timeout(1500)
                    picture = page.evaluate("document.querySelector('.club-film canvas').toDataURL('image/png')")
                    image = Image.open(io.BytesIO(base64.b64decode(picture.split(",")[1]))).convert("RGB")
                    assert image.size == (width, height), image.size
                    name = ("" if hour == "night" else f"-{hour}") + ("" if ground == "bare" else f"-{ground}") + end
                    fit(image, OUT + name, most)
        browser.close()


main(sys.argv[1:])
