/* Makes the still pictures in public/stories from the models.
   Start the site with `npx vite --port 5199`, then run
   `node --experimental-strip-types scripts/story-pictures/make.mjs [speaker or event]`.
   Set CHROME to use a browser other than Playwright's own. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { recaps } from "../../src/features/equator/recaps.ts";
import { stories } from "../../src/features/equator/stories/copy.ts";

const only = process.argv[2];
const events = Object.values(recaps).map((r) => [r.id, r.parts]);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all([...Object.entries(stories), ...events].filter(([id]) => !only || id === only).map(async ([id, beats]) => {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(id, e.message));
  await page.goto(`http://localhost:5199/scripts/story-pictures/?id=${id}`);
  await page.waitForFunction("window.ready");
  const folder = `public/stories/${id}`;
  mkdirSync(folder, { recursive: true });
  const save = async (name, ...args) => {
    const url = await page.evaluate((a) => window.shoot(...a), args);
    writeFileSync(`${folder}/${name}.webp`, Buffer.from(url.split(",")[1], "base64"));
  };
  if (stories[id]) await save("backdrop", "backdrop", 1, 0, 900, 1240);
  for (const beat of beats) {
    if (beat.choices) for (let i = 0; i < beat.choices.options.length; i++) await save(`${beat.key}-${i}`, beat.key, 0.8, i);
    else await save(beat.key, beat.key, beat.key === "fair" ? 0.6 : 0.85, 0);
  }
}));
await browser.close();
