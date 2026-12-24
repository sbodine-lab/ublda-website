// The same part of the page under six skies stands right before this script in
// the page's HTML, each in a <template>. This keeps the one that is over Ross
// now, so the page opens under the right sky before any other code arrives. It
// also picks the picture for the season and the weather, or for those in the
// address, and asks for the weather while the code is still on its way.
// scripts/prepare-github-pages.mjs writes both.
import { groundOf, weatherOf, WEATHERED } from "./ground";
import { FAIR, seasonOf, type Weather } from "./light";
import { overhead, TREES, wanted, WEATHERS } from "./overhead";
import { fetchWeather, recallWeather } from "./weather";

const { hour, bright, chosen } = overhead();
const twilight = { sunrise: "dawn", sunset: "dusk", day: "day", night: "night" };
const asked = wanted();
const trees = asked.find((word) => Object.hasOwn(TREES, word));
const made = asked.find((word) => Object.hasOwn(WEATHERS, word));
const picked = chosen || !!made;
const known = picked ? undefined : recallWeather();
const sky = bright ? hour : twilight[hour];

/** Points the pictures in a part of the page to those for this weather. */
function dress(part: ParentNode, now: Weather) {
  const ground = groundOf({ settled: now.settled, season: trees ? TREES[trees] : seasonOf(Date.now()) });
  const weather = weatherOf(now, ground);
  for (const it of part.querySelectorAll(".club-film source, .club-film img"))
    for (const name of ["src", "srcset"]) {
      const file = it.getAttribute(name);
      if (!file) continue;
      const dressed = ground === "snow" || (ground === "spring" && file.includes("/court")) ? `-${ground}` : "";
      const under = weather !== "fair" && file.endsWith(".avif") && WEATHERED.some((it) => file.includes(`/${it}`)) ? `-${weather}` : "";
      const next = file.replace(/(-snow|-spring)?(-rain|-grey)?((-portrait)?\.\w+)$/, `${dressed}${under}$3`);
      if (next !== file) it.setAttribute(name, next);
    }
}

const script = document.currentScript!;
let part = script.previousElementSibling;
let film = false;
while (part instanceof HTMLTemplateElement) {
  const before = part.previousElementSibling;
  if (part.dataset.sky === sky) {
    dress(part.content, known?.weather ?? { ...FAIR, ...(made && WEATHERS[made]) });
    film = !!part.content.querySelector(".club-film");
    script.after(part.content);
  }
  part.remove();
  part = before;
}
script.remove();
if (film && !picked && !known)
  void fetchWeather().then((now) => {
    // Once the code has taken over, it changes the picture.
    if (now && "first" in document.documentElement.dataset) dress(document, now);
  });
