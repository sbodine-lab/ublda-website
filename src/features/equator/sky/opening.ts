// The same part of the page under six skies stands right before this script in
// the page's HTML, each in a <template>. This keeps the one that is over Ross
// now, so the page opens under the right sky before any other code arrives. It
// also picks the picture for the season, or for the one in the address.
// scripts/prepare-github-pages.mjs writes both.
import { groundOf } from "./ground";
import { seasonOf } from "./light";
import { overhead, TREES, wanted, WEATHERS } from "./overhead";

const { hour, bright } = overhead();
const twilight = { sunrise: "dawn", sunset: "dusk", day: "day", night: "night" };
const asked = wanted();
const trees = asked.find((word) => Object.hasOwn(TREES, word));
const weather = asked.find((word) => Object.hasOwn(WEATHERS, word));
const ground = groundOf({
  settled: (weather && WEATHERS[weather].settled) || 0,
  season: trees ? TREES[trees] : seasonOf(Date.now()),
});
const sky = bright ? hour : twilight[hour];

const script = document.currentScript!;
let part = script.previousElementSibling;
while (part instanceof HTMLTemplateElement) {
  const before = part.previousElementSibling;
  if (part.dataset.sky === sky) {
    for (const it of part.content.querySelectorAll(".club-film source, .club-film img"))
      for (const name of ["src", "srcset"]) {
        const file = it.getAttribute(name);
        const dressed = ground === "snow" || (ground === "spring" && file?.includes("/court")) ? `-${ground}` : "";
        if (file) it.setAttribute(name, file.replace(/(-snow|-spring)?((-portrait)?\.\w+)$/, `${dressed}$2`));
      }
    script.after(part.content);
  }
  part.remove();
  part = before;
}
script.remove();
