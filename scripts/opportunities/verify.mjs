// Decides whether a change to the listings can go live by itself.
//   node scripts/opportunities/verify.mjs --before <old checkout> --after <new checkout> [--report file.md]
// Every new or changed date, amount and eligibility rule must be quoted in
// proof.json, and the quote must be on the program's own page right now.
// Exit code 0: everything is confirmed. 1: something needs a person.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { judge } from "./facts.mjs";
import { reader } from "./read.mjs";
import { today as inAnnArbor } from "../../src/features/equator/calendarDay.ts";
import { current } from "../../src/features/equator/opportunityList.ts";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const json = async (root, file, fallback) => {
  try {
    return JSON.parse(await readFile(path.join(root, file), "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback) return fallback;
    throw error;
  }
};
const before = arg("--before", "."), after = arg("--after", ".");
const proof = await json(after, "scripts/opportunities/proof.json", {});
const { read, close } = reader();
const wants = new Map();
for (const p of Object.values(proof).flat()) if (p?.url && p?.quote) wants.set(p.url, [...(wants.get(p.url) ?? []), p.quote]);

const today = new Date();
const result = await judge({
  before: await json(before, "src/features/equator/opportunities.json"),
  after: await json(after, "src/features/equator/opportunities.json"),
  proof,
  sources: await json(before, "scripts/opportunities/sources.json", []),
  read: (url) => read(url, wants.get(url)),
  today: arg("--today", inAnnArbor(today)),
  isCurrent: (o) => current([o], today).length === 1,
});
await close();

const held = Object.entries(result.held);
const names = (label, ids) => (ids.length ? `- ${label}: ${ids.join(", ")}\n` : "");
const report =
  `### ${held.length ? "Needs a person" : "Every change is confirmed"}\n\n` +
  names("Added", result.added) + names("Updated", result.updated) + names("Removed", result.removed) +
  (held.length ? `\n${held.map(([id, reasons]) => `**${id}**\n${reasons.map((r) => `- ${r}`).join("\n")}`).join("\n\n")}\n` : "");
console.log(report);
if (arg("--report")) await writeFile(arg("--report"), report);
process.exitCode = held.length ? 1 : 0;
