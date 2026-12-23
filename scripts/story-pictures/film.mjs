/* Films a model frame by frame, to look for glitches as it moves.
   Start the site with `npx vite --port 5199`, then run
   `node scripts/story-pictures/film.mjs <id> <folder> <key:progress:option> <key:progress:option> ...`.
   It settles on the first and films the way to each of the others.
   --every and --len are in milliseconds and --bg is the page's color. PORT and CHROME change the server and the browser. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2), set = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => a.slice(2).split("=")));
const [id, folder, ...stops] = args.filter((a) => !a.startsWith("--"));
const every = Number(set.every ?? 90), length = Number(set.len ?? 2000), ground = set.bg ?? "#cfe3df";
const stop = (text) => { const [key, p = "0.3", option = "0"] = text.split(":"); return [key, Number(p), Number(option)]; };
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
page.on("pageerror", (e) => console.error(id, e.message));
await page.goto(`http://localhost:${process.env.PORT ?? 5199}/scripts/story-pictures/film.html?id=${id}`);
await page.waitForFunction("window.ready", null, { timeout: 60000, polling: 100 });
await page.evaluate(([key, p, option]) => { window.stage.show(key, p, option); for (let i = 0; i < 200; i++) window.tick(16.7); }, stop(stops[0]));
mkdirSync(folder, { recursive: true });
let n = 0;
for (const next of stops.slice(1)) {
  await page.evaluate((s) => window.stage.show(...s), stop(next));
  for (let t = 0; t < length; t += every) {
    const url = await page.evaluate(([ms, color]) => { const k = Math.max(1, Math.round(ms / 16.7)); for (let i = 0; i < k; i++) window.tick(ms / k); return window.snap(color); }, [every, ground]);
    writeFileSync(`${folder}/${id}-${String(n++).padStart(3, "0")}.jpg`, Buffer.from(url.split(",")[1], "base64"));
  }
}
await browser.close();
