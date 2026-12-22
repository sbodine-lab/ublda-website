// Health report for the opportunities page.
//   npm run opportunities:check                    report only
//   npm run opportunities:check -- --json          machine-readable report
//   npm run opportunities:check -- --markdown      the report GitHub posts each week
//   add --browser to open pages that refuse scripts in a real browser
// It reads src/features/equator/opportunities.json and proof.json and reports:
//   links that no longer answer, quotes that have changed on the program's page,
//   deadlines that have passed or are near, unconfirmed dates, entries not
//   re-read in 30 days and how many listings each career and type has.
import { readFile } from "node:fs/promises";
import { plain } from "./facts.mjs";
import { reader } from "./read.mjs";
import { allOpportunities as list, fields, opportunities, types } from "../../src/features/equator/opportunityList.ts";

const has = (flag) => process.argv.includes(flag);
const proof = JSON.parse(await readFile(new URL("./proof.json", import.meta.url), "utf8"));
const today = new Date();
const days = (iso) => Math.ceil((new Date(iso + "T23:59:59") - today) / 86_400_000);
const { read, close } = reader({ browser: has("--browser") });

const report = { dead: [], changed: [], passed: [], soon: [], opening: [], unconfirmed: [], stale: [], byHand: [], thin: [] };
const queue = [...list];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let o; (o = queue.shift()); ) {
      const quotes = Array.isArray(proof[o.id]) ? proof[o.id] : [];
      for (const url of new Set([o.url, o.applyUrl, ...quotes.map((p) => p.url)].filter(Boolean))) {
        const said = quotes.filter((p) => p.url === url).map((p) => p.quote);
        const { status, text } = await read(url, said);
        if (status === 404 || status === 410) report.dead.push(`${o.id}: ${status} ${url}`);
        else if (status !== 200) report.byHand.push(`${o.id}: ${status} ${url}`);
        else for (const q of said) if (!text.includes(plain(q))) report.changed.push(`${o.id}: no longer says "${q}" on ${url}`);
      }
    }
  }),
);
await close();

const shown = new Set(opportunities.map((o) => o.id));
for (const o of list) {
  const by = o.deadline ?? o.ends ?? o.starts;
  if (by) {
    const left = days(by);
    if (left < 0) report.passed.push(`${o.id}: ${by}${shown.has(o.id) ? "" : ", already off the page"}`);
    else if (o.deadline && left <= 30) report.soon.push(`${o.id}: ${o.deadline}, ${left} days`);
  }
  if (o.opens && days(o.opens) <= 14) report.opening.push(`${o.id}: opens ${o.opens}`);
  if (o.verify) report.unconfirmed.push(`${o.id}: ${o.when}`);
  if (-days(o.checked) > 30) report.stale.push(`${o.id}: last read ${o.checked}`);
}
// The page is about disability in business, so general programs do not count here.
const themed = opportunities.filter((o) => !o.general);
for (const f of fields) report.thin.push([themed.filter((o) => o.fields.includes(f)).length, f]);
for (const t of types) report.thin.push([themed.filter((o) => o.type === t).length, t]);
report.thin = report.thin.sort((a, b) => a[0] - b[0]).slice(0, 6).map(([n, name]) => `${name}: ${n}`);
for (const key of ["passed", "soon", "stale"]) report[key].sort((a, b) => a.match(/\d{4}-\d\d-\d\d/)[0].localeCompare(b.match(/\d{4}-\d\d-\d\d/)[0]));

const sections = [
  ["Dead links, fix or remove", report.dead],
  ["The program's page changed, read it again", report.changed],
  ["Past its date, find the next cycle or remove", report.passed],
  ["Due within 30 days", report.soon],
  ["Opening now or soon", report.opening],
  ["Dates not confirmed yet", report.unconfirmed],
  ["Not re-read in 30 days", report.stale],
  ["Fewest disability and accessibility listings", report.thin],
  ["Could not be read by a script, open by hand", report.byHand],
];
const newest = list.map((o) => o.checked).sort().at(-1);
const head = `${opportunities.length} opportunities on the page, checked ${today.toISOString().slice(0, 10)}. Last update to a listing: ${newest}.`;
if (has("--json")) console.log(JSON.stringify(report, null, 2));
else if (has("--markdown")) {
  if (-days(newest) > 21) console.log("**The weekly update has not run for three weeks. See .claude/skills/update-opportunities/SKILL.md to run it by hand.**\n");
  console.log(head);
  for (const [title, rows] of sections) if (rows.length) console.log(`\n<details${rows.length <= 12 ? " open" : ""}><summary>${title} (${rows.length})</summary>\n\n${rows.map((r) => `- ${r.replaceAll("@", "(at)")}`).join("\n")}\n</details>`);
} else {
  console.log(head);
  for (const [title, rows] of sections) if (rows.length) console.log(`\n${title} (${rows.length})\n${rows.map((r) => "  " + r).join("\n")}`);
}
if (!has("--markdown")) process.exitCode = report.dead.length ? 1 : 0;
