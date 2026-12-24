/* Makes the still pictures in public/stories from the models.
   Start the site with `npx vite --port 5199`, then run
   `node --experimental-strip-types scripts/story-pictures/make.mjs [speaker, event or roadmap]`,
   or with `events` for the scene at the top of /events.
   Set CHROME to use a browser other than Playwright's own. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { past } from "../../src/features/equator/pastEvents.ts";
import { roadmap } from "../../src/features/equator/roadmapGoals.ts";
import { recaps } from "../../src/features/equator/recaps.ts";
import { stories } from "../../src/features/equator/stories/copy.ts";
import { PICKS } from "../../src/features/equator/stories/picks.ts";

const only = process.argv[2];
/* Most scenes are clearest near their end. In these the camera has moved past part of the scene by then. */
const best = { "damon/fair": 0.6, "wathore/path": 0.45, "december-panel/opening": 0.5 };
const events = Object.values(recaps).map((r) => [r.id, r.parts]);
// The opening of /events is one model, with a view of everything and one of each event.
events.push(["events", [{ key: "swirl", at: 1, choices: { options: [null, ...past] } }]]);
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
await Promise.all([...Object.entries(stories), ...events, ["roadmap", roadmap]].filter(([id]) => !only || id === only).map(async ([id, beats]) => {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(id, e.message));
  await page.goto(`http://localhost:5199/scripts/story-pictures/?id=${id}`);
  await page.waitForFunction("window.ready");
  const folder = `public/stories/${id}`;
  mkdirSync(folder, { recursive: true });
  // A busy scene is saved at a lower quality, so no picture is over 80 KB unless it would look rough.
  const save = async (name, key, p, pick, w = 1200, h = 1000, most = 80_000) => {
    let file, quality = 0.86;
    do {
      const url = await page.evaluate((a) => window.shoot(...a), [key, p, pick, w, h, quality]);
      file = Buffer.from(url.split(",")[1], "base64");
      quality -= 0.08;
    } while (file.length > most && quality > 0.4);
    writeFileSync(`${folder}/${name}.webp`, file);
  };
  if (id === "roadmap") {
    // One building for the whole page, so each picture is a floor.
    let step = 1;
    for (const [i, beat] of beats.entries()) {
      const p = (i + (i ? 0.5 : 0.45) + (i === beats.length - 1 ? 0.45 : 0)) / beats.length;
      if (!beat.choices) { await save(beat.key, "world", p, 0); continue; }
      for (let n = 0; n < beat.choices.options.length; n++) await save(`${beat.key}-${n}`, "world", p, n * step);
      step *= PICKS;
    }
    await save("home", "home", 1, 0, 1200, 1200);
    // Stands in until the 3D arrives.
    await save("start", "world", 0, 0);
    return;
  }
  for (const beat of beats) {
    if (beat.choices) for (let i = 0; i < beat.choices.options.length; i++) await save(`${beat.key}-${i}`, beat.key, beat.at ?? 0.8, i);
    else await save(beat.key, beat.key, best[`${id}/${beat.key}`] ?? 0.85, 0);
  }
}));
await browser.close();
