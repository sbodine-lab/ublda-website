/* Counts what each model costs to draw and how long it takes to build.
   Start the site with `npx vite --port 5199`, then run
   `node scripts/story-pictures/measure.mjs [id ...]`, where an id is a file in stories/models.
   PORT and CHROME change the server and the browser. */
import { chromium } from "playwright";

const ids = process.argv.slice(2);
if (!ids.length) ids.push("page", "bernstein", "joshi", "damon", "lewis", "parker", "wathore", "arc-thrift", "december-panel", "nestidd", "events", "roadmap");
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const total = { calls: 0, triangles: 0, build: 0, longest: 0, frame: 0, n: 0 };
console.log("model".padEnd(26), "calls  triangles  build ms  longest step  frame ms");
for (const id of ids) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(id, e.message));
  await page.goto(`http://localhost:${process.env.PORT ?? 5199}/scripts/story-pictures/?id=${id}`);
  await page.waitForFunction("window.ready");
  for (const m of await page.evaluate("window.measure()")) {
    console.log(`${id}/${m.key}`.padEnd(26), String(m.calls).padStart(5), String(m.triangles).padStart(10), m.build.toFixed(0).padStart(9), m.longest.toFixed(0).padStart(13), m.frame.toFixed(2).padStart(9));
    total.calls += m.calls; total.triangles += m.triangles; total.build += m.build; total.longest = Math.max(total.longest, m.longest); total.frame += m.frame; total.n += 1;
  }
  await page.close();
}
console.log("average, longest".padEnd(26), (total.calls / total.n).toFixed(0).padStart(5), (total.triangles / total.n).toFixed(0).padStart(10), (total.build / total.n).toFixed(0).padStart(9), total.longest.toFixed(0).padStart(13), (total.frame / total.n).toFixed(2).padStart(9));
await browser.close();
