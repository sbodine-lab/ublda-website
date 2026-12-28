"""Makes the stills in public/film/end: every hour, drawn by the page's own shader.
Start the site with `npx vite --port 5199`, then run
`python3 scripts/end-stills/make.py [snow] [rain grey] [day sunrise sunset night]`.
With snow it makes the ones for snow on the ground. Those in rain and under a
grey sky show no drops or flakes in the air, because sky/falls.ts lets them
fall outside the windows. They come as AVIF only.
It needs Pillow and Playwright for Python. Set CHROME to use another browser."""
import io, os, sys
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), "../../public/film/end/")
SKIES = {"day": (22, 155), "sunrise": (1.5, 118), "sunset": (2, 237), "night": (-20, 265)}
WEATHERS = {"rain": dict(cover=1, rain=0.7, wind=0.35), "grey": dict(cover=1), "grey-snow": dict(cover=1, snow=0.7, wind=0.2, settled=1)}
# Each still: its name, size, the most it may weigh, how small the JPG is and where the words stand.
SHAPES = [
    ("", (1975, 1200), 110, 0.72, dict(left="9%", top="17%", width="33%", height="22%")),
    ("-portrait", (1456, 1690), 80, 0.62, dict(left="29%", top="16%", width="50%", height="19%")),
]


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


def stills(hours, snow, weather):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for name, (w, h), most, small, words in SHAPES:
            page = browser.new_page(viewport={"width": w, "height": h})
            # The page draws gently in software and may take lighter pictures. For stills it takes the full ones, whole.
            page.add_init_script("""window.forStills = true;
                const get = HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext = function (kind, how) {
                  return get.call(this, kind, how && { ...how, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true });
                };
                const { getUniformLocation, uniform1f } = WebGL2RenderingContext.prototype;
                let halted;
                Object.assign(WebGL2RenderingContext.prototype, {
                  getUniformLocation(program, name) {
                    const at = getUniformLocation.call(this, program, name);
                    if (name === "uHalted") halted = at;
                    return at;
                  },
                  uniform1f(at, value) { uniform1f.call(this, at, at && at === halted ? 1 : value); },
                });""")
            page.goto("http://127.0.0.1:5199/scripts/end-stills/index.html")
            page.wait_for_function("!!window.shoot")
            for hour in hours:
                height, bearing = SKIES[hour]
                page.evaluate("(job) => shoot(job)", {"height": height, "bearing": bearing, "words": words, "winter": snow and not weather, "weather": weather and WEATHERS[weather + "-snow" * (snow and weather == "grey")]})
                image = Image.open(io.BytesIO(page.screenshot())).convert("RGB")
                ground = "-snow" * snow + (f"-{weather}" if weather else "")
                fit(image, f"{OUT}still-{hour}{ground}{name}.avif", most, 62, speed=3)
                if not weather:
                    fit(image.resize((round(w * small), round(h * small)), Image.LANCZOS), f"{OUT}still-{hour}{'-snow' * snow}{name}.jpg", most, 82, progressive=True, optimize=True)
        browser.close()


asked = sys.argv[1:]
for kind in [it for it in ("rain", "grey") if it in asked] or [None]:
    stills([hour for hour in SKIES if hour in asked] or list(SKIES), "snow" in asked, kind)
