"""Makes the stills of the Winter Garden behind the About page, drawn by the
page's own shader: public/film/garden[-hour][-portrait].avif and .jpg.
Start the site with `npx vite --port 5199`, then run
`python3 scripts/garden-stills.py [snow] [day sunrise sunset night]`.
With snow it makes the ones for ?sky=day-winter.
It needs Pillow and Playwright for Python. Set CHROME to use another browser."""
import io, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = os.path.join(os.path.dirname(__file__), "../public/film/")
# As wide and as tall as the whole view in gardenShader.ts. Name, size, most KB, how small the JPG is.
SHAPES = [("", (1920, 1200), 130, 0.75), ("-portrait", (1200, 1680), 95, 0.7)]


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


snow = "snow" in sys.argv
hours = [it for it in sys.argv[1:] if it != "snow"] or ["day", "sunrise", "sunset", "night"]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    for shape, (w, h), most, small in SHAPES:
        page = browser.new_page(viewport={"width": w, "height": h}, reduced_motion="reduce")
        # The page draws gently in software and may take lighter pictures. For stills it takes the full ones, whole.
        page.add_init_script("""window.forStills = true;
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (kind, how) {
              return get.call(this, kind, how && { ...how, failIfMajorPerformanceCaveat: false, preserveDrawingBuffer: true });
            };""")
        for hour in hours:
            page.goto(f"http://127.0.0.1:5199/about?sky={hour}-{'winter' if snow else 'fair'}")
            page.add_style_tag(content=".ab-story, .club-head, .eq-skip { visibility: hidden !important } .ab-view canvas { transition: none !important }")
            page.wait_for_selector(".ab-view canvas[data-live]", timeout=120_000)
            page.wait_for_timeout(500)
            image = Image.open(io.BytesIO(page.screenshot(timeout=120_000))).convert("RGB")
            name = f"{OUT}garden{'' if hour == 'night' else '-' + hour}{'-snow' * snow}{shape}"
            fit(image, name + ".avif", most, 62, speed=3)
            fit(image.resize((round(w * small), round(h * small)), Image.LANCZOS), name + ".jpg", most * 2, 82, progressive=True, optimize=True)
        page.close()
    browser.close()
