// The same part of the page under six skies stands right before this script in
// the page's HTML, each in a <template>. This keeps the one that is over Ross
// now, so the page opens under the right sky before any other code arrives. They
// are written without snow, so it changes the picture through winter break.
// scripts/prepare-github-pages.mjs writes both.
import { overhead } from "./overhead";
import { inWinter } from "./winterBreak";

const { hour, bright } = overhead();
const twilight = { sunrise: "dawn", sunset: "dusk", day: "day", night: "night" };
const sky = bright ? hour : twilight[hour];

const script = document.currentScript!;
let part = script.previousElementSibling;
while (part instanceof HTMLTemplateElement) {
  const before = part.previousElementSibling;
  if (part.dataset.sky === sky) {
    if (inWinter())
      for (const it of part.content.querySelectorAll(".club-film source, .club-film img"))
        for (const name of ["src", "srcset"]) {
          const file = it.getAttribute(name);
          if (file) it.setAttribute(name, file.replace(/(-portrait)?\.\w+$/, "-snow$&"));
        }
    script.after(part.content);
  }
  part.remove();
  part = before;
}
script.remove();
