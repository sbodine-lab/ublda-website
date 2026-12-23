// Runs before the home page is drawn, so it opens on the color of its sky
// instead of flashing dark or pale, and starts on the right still at once.
// scripts/prepare-github-pages.mjs builds it into /opening.js on its own.
import { overhead } from "./overhead";

const { hour, bright } = overhead();
const page = document.documentElement.style;
page.setProperty("--opening", !bright ? "#22384f" : hour === "day" ? "#e6eff6" : "#f6ebe6");
page.setProperty("--opening-ink", bright ? "#0a3658" : "#fff");

const still = hour === "night" ? "glass" : `glass-${hour}`;
for (const [name, media] of [
  [`${still}-portrait`, "(max-width:767px), (max-aspect-ratio:11/10)"],
  [still, "(min-width:768px) and (min-aspect-ratio:1101/1000)"],
]) {
  const link = document.createElement("link");
  Object.assign(link, { rel: "preload", as: "image", type: "image/avif", media, href: `/film/${name}.avif` });
  document.head.append(link);
}
