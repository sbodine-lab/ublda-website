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

const only = process.argv[2];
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
  const save = async (name, ...args) => {
    const url = await page.evaluate((a) => window.shoot(...a), args);
    writeFileSync(`${folder}/${name}.webp`, Buffer.from(url.split(",")[1], "base64"));
  };
  if (id === "roadmap") {
    // One building for the whole page, so each picture is a point on the climb.
    let step = 1;
    for (const [i, beat] of beats.entries()) {
      const p = (i + (i ? 0.5 : 0.45) + (i === beats.length - 1 ? 0.45 : 0)) / beats.length;
      if (!beat.choices) { await save(beat.key, "world", p, 0); continue; }
      for (let n = 0; n < beat.choices.options.length; n++) await save(`${beat.key}-${n}`, "world", p, n * step);
      step *= 3;
    }
    for (const [i, u] of [0.5, 2.75, 4.7, 6.95].entries()) await save(`poster-${i}`, "poster", u / beats.length, 0, 1500, 1050);
    return;
  }
  if (stories[id]) await save("backdrop", "backdrop", 1, 0, 900, 1240);
  for (const beat of beats) {
    if (beat.choices) for (let i = 0; i < beat.choices.options.length; i++) await save(`${beat.key}-${i}`, beat.key, beat.at ?? 0.8, i);
    else await save(beat.key, beat.key, beat.key === "fair" ? 0.6 : 0.85, 0);
  }
}));
await browser.close();
