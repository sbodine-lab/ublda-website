// The same part of the page under six skies stands right before this script in
// the page's HTML, each in a <template>. This keeps the one that is over Ross
// now, so the page opens under the right sky before any other code arrives.
// scripts/prepare-github-pages.mjs writes both.
import { overhead } from "./overhead";

const { hour, bright } = overhead();
const twilight = { sunrise: "dawn", sunset: "dusk", day: "day", night: "night" };
const sky = bright ? hour : twilight[hour];

const script = document.currentScript!;
let part = script.previousElementSibling;
while (part instanceof HTMLTemplateElement) {
  const before = part.previousElementSibling;
  if (part.dataset.sky === sky) script.after(part.content);
  part.remove();
  part = before;
}
script.remove();
