// The picks on /opportunities change with every visit. So the page's HTML holds
// each part that changes several times, a <template> for each turn, right before
// this script, which keeps one of them. Otherwise everyone would see the same
// picks and photo first and then have them swapped once the code arrives.
// scripts/prepare-github-pages.mjs writes both.
import { nextTurn } from "./catalogTurn";

const script = document.currentScript!;
const turns: Element[] = [];
for (let it = script.previousElementSibling; it instanceof HTMLTemplateElement; it = it.previousElementSibling) turns.unshift(it);

const { dataset } = document.documentElement;
dataset.turn ??= String(nextTurn());

// A shared search or filter opens on a list, which only the code can draw.
if (/[?&](q|field|in|um|open|paid|who)=/.test(location.search) || history.state?.saved) {
  const catalog = script.closest<HTMLElement>(".opps-catalog");
  if (catalog) catalog.style.visibility = "hidden";
} else script.after((turns[Number(dataset.turn) % turns.length] as HTMLTemplateElement).content);

for (const it of turns) it.remove();
script.remove();
