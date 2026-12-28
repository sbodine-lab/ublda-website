"""Makes the stills public/film/court* and public/film/ross-join*: the first
picture of the home page and of /join for every hour, ground, weather and
shape, drawn by the page itself.
Start the site with `npx vite --port 5199`, then run
`python scripts/ross-court/stills.py [court join] [fair rain grey] [bare snow spring] [day sunrise sunset night] [wide upright]`.
Those in rain and under a grey sky show no drops or flakes, because
sky/falls.ts lets them fall over the picture. They come as AVIF only.
It needs Pillow and Playwright for Python. Set CHROME to use another browser."""

import base64
import io
import os
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), "../../public/film/")
HOURS = ["day", "sunrise", "sunset", "night"]
GROUNDS = ["bare", "snow", "spring"]
# How to ask the page for each weather on each ground. Rain on snow takes the grey one.
WEATHERS = {
    "fair": {"bare": "fair-bare", "snow": "winter", "spring": "fair-spring"},
    "rain": {"bare": "rain-bare", "spring": "rain-spring"},
    "grey": {"bare": "cloud-bare", "snow": "snow", "spring": "cloud-spring"},
}
# Each shape: the end of its name, its size and the most it may weigh. HeroScene shows the wide
# one like object-fit: cover, and court.css places the upright one.
SCENES = {
    "court": ("court", GROUNDS, {"wide": ("", (3024, 1296), 108), "upright": ("-portrait", (1024, 2000), 68)}),
    "join": ("ross-join", GROUNDS[:2], {"wide": ("", (2320, 1114), 105), "upright": ("-portrait", (1170, 1977), 66)}),
}
# Without the rest of the page, whose blurred glass is slow to draw in software.
FILL = """.club-film[data-scene] img { inset: 0 !important; width: 100% !important; height: 100% !important; }
.club-film > div, .club-hero > *, .club-head, main > :not(.club-opening), footer { visibility: hidden !important; backdrop-filter: none !important; }"""
# The page draws gently in software and may take lighter pictures. For stills it takes the full ones, whole.
ALLOW = """window.forStills = true;
const get = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, how) {
  return get.call(this, kind, how && { ...how, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true });
};
// uHalted keeps drops and flakes out.
const { getUniformLocation, uniform1f } = WebGL2RenderingContext.prototype;
let halted;
Object.assign(WebGL2RenderingContext.prototype, {
  getUniformLocation(program, name) {
    const at = getUniformLocation.call(this, program, name);
    if (name === "uHalted") halted = at;
    return at;
  },
  uniform1f(at, value) { uniform1f.call(this, at, at && at === halted ? 1 : value); },
});
// Early afternoon in Ann Arbor, so no night gets the moon of today.
Date.now = () => Date.UTC(2026, 11, 23, 19);"""


def fit(image, path, most, jpg):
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
    if jpg:
        image.save(path + ".jpg", quality=78, progressive=True, optimize=True)
    print(os.path.basename(path), image.size, f"q{best[0]}", len(best[1]) // 1024, "KB", flush=True)


def main(asked):
    of = lambda all: [it for it in all if it in asked] or list(all)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for scene in of(SCENES):
            still, grounds, shapes = SCENES[scene]
            for end, (width, height), most in map(shapes.get, of(shapes)):
                # With motion turned down the page draws the moment the still shows, once.
                page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
                page.add_init_script(ALLOW)
                for weather in of(WEATHERS):
                    for ground in [it for it in of(GROUNDS) if it in grounds and it in WEATHERS[weather]]:
                        for hour in of(HOURS):
                            page.goto(f"http://127.0.0.1:5199/?hero={scene}&sky={hour}-{WEATHERS[weather][ground]}", wait_until="domcontentloaded")
                            page.add_style_tag(content=FILL)
                            page.evaluate("dispatchEvent(new Event('resize'))")
                            page.wait_for_selector(".club-film canvas[data-dive][data-live]", state="attached", timeout=120_000)
                            page.wait_for_timeout(1500)
                            picture = page.evaluate("document.querySelector('.club-film canvas[data-dive]').toDataURL('image/png')")
                            image = Image.open(io.BytesIO(base64.b64decode(picture.split(",")[1]))).convert("RGB")
                            assert image.size == (width, height), image.size
                            name = "".join(f"-{it}" for it, plain in ((hour, "night"), (ground, "bare"), (weather, "fair")) if it != plain) + end
                            fit(image, OUT + still + name, most, weather == "fair")
                page.close()
        browser.close()


main(sys.argv[1:])
