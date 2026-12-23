"""Makes the pictures in public/film/end that don't come from Blender: the part of
the room that phones load, and a still of every hour drawn by the page's own shader.
Start the site with `npx vite --port 5199`, then run
`python3 scripts/end-stills/make.py [crop] [snow] [day sunrise sunset night]`.
With snow it makes the ones for ?sky=day-winter.
It needs Pillow and Playwright for Python. Set CHROME to use another browser."""
import io, os, sys
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "../../public/film/end/")
# As in src/features/equator/footer/endView.ts.
ROOM, UPRIGHT = (-1.01, 1.04), (-0.54, 0.66)
SKIES = {"day": (22, 155), "sunrise": (1.5, 118), "sunset": (2, 237), "night": (-20, 265)}
# Each still: its name, size, the most it may weigh, how small the JPG is and where the words stand.
SHAPES = [
    ("", (1975, 1200), 110, 0.72, dict(left="9%", top="17%", width="33%", height="22%")),
    ("-portrait", (1456, 1690), 80, 0.62, dict(left="29%", top="16%", width="50%", height="19%")),
]


def crop():
    for part, quality in (("day", 58), ("lamps", 55), ("masks", 60)):
        image = Image.open(f"{OUT}room-{part}.avif")
        tiles = 2 if part == "masks" else 1  # Masks are four pictures in one.
        w, h = image.width // tiles, image.height // tiles
        a, b = (2 * round((x - ROOM[0]) / (ROOM[1] - ROOM[0]) * w / 2) for x in UPRIGHT)
        cut = Image.new(image.mode, ((b - a) * tiles, h * tiles))
        for x in range(tiles):
            for y in range(tiles):
                cut.paste(image.crop((x * w + a, y * h, x * w + b, y * h + h)), (x * (b - a), y * h))
        color = {} if part == "masks" else {"subsampling": "4:2:0"}
        cut.save(f"{OUT}room-upright-{part}.avif", quality=quality, speed=4, **color)
        print("room-upright-" + part, cut.size)


def fit(image, path, most, start, **how):
    """Saves at the best quality that stays under a weight in KB."""
    for quality in range(start, 20, -4):
        file = io.BytesIO()
        image.save(file, "AVIF" if path.endswith("avif") else "JPEG", quality=quality, **how)
        if file.tell() < most * 1024:
            break
    with open(path, "wb") as to:
        to.write(file.getvalue())
    print(os.path.basename(path), image.size, f"q{quality}", file.tell() // 1024, "KB")


def stills(hours, snow):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for name, (w, h), most, small, words in SHAPES:
            page = browser.new_page(viewport={"width": w, "height": h})
            # The page turns software drawing down. For stills it is fine.
            page.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (kind, how) {
                  return get.call(this, kind, how && { ...how, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true });
                };""")
            page.goto("http://127.0.0.1:5199/scripts/end-stills/index.html")
            page.wait_for_function("!!window.shoot")
            for hour in hours:
                height, bearing = SKIES[hour]
                page.evaluate("(job) => shoot(job)", {"height": height, "bearing": bearing, "words": words, "winter": snow})
                image = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
                fit(image, f"{OUT}still-{hour}{'-snow' * snow}{name}.avif", most, 62, speed=3)
                fit(image.resize((round(w * small), round(h * small)), Image.LANCZOS), f"{OUT}still-{hour}{'-snow' * snow}{name}.jpg", most, 82, progressive=True, optimize=True)
        browser.close()


asked = sys.argv[1:] or ["crop", *SKIES]
if "crop" in asked:
    crop()
hours = [hour for hour in SKIES if hour in asked]
if hours:
    stills(hours, "snow" in asked)
