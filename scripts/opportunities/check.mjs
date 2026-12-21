// Health check for the opportunities page.
//   npm run opportunities:check            report only
//   npm run opportunities:check -- --json  machine-readable report
// It reads src/features/equator/opportunities.json and reports:
//   links that no longer answer, deadlines that have passed or are near,
//   entries whose dates were never confirmed, and entries not re-read in 60 days.
// Some sites refuse scripts (403). Those are listed as "open by hand", not as dead.
import { readFile } from "node:fs/promises";

const file = new URL("../../src/features/equator/opportunities.json", import.meta.url);
const list = JSON.parse(await readFile(file, "utf8"));
const today = new Date();
const days = (iso) => Math.ceil((new Date(iso + "T23:59:59") - today) / 86_400_000);
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131 Safari/537.36";

async function status(url) {
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": UA }, signal: AbortSignal.timeout(20_000) });
    return res.status;
  } catch (error) {
    return error.name === "TimeoutError" ? "timeout" : "unreachable";
  }
}

const report = { dead: [], byHand: [], passed: [], soon: [], unconfirmed: [], stale: [] };
const queue = [...list];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let o; (o = queue.shift()); ) {
      for (const url of new Set([o.url, o.applyUrl].filter(Boolean))) {
        let code = await status(url);
        // Busy sites drop parallel requests, so try once more before judging.
        if (typeof code === "string") code = (await new Promise((r) => setTimeout(r, 1500)), await status(url));
        if (code === 404 || code === 410) report.dead.push(`${o.name}: ${code} ${url}`);
        else if (code !== 200) report.byHand.push(`${o.name}: ${code} ${url}`);
      }
    }
  }),
);
for (const o of list) {
  if (o.deadline) {
    const left = days(o.deadline);
    if (left < 0) report.passed.push(`${o.name}: ${o.deadline} (${o.when})`);
    else if (left <= 30) report.soon.push(`${o.name}: ${o.deadline}, ${left} days`);
  }
  if (o.verify) report.unconfirmed.push(`${o.name}: ${o.when}`);
  if (-days(o.checked) > 60) report.stale.push(`${o.name}: last read ${o.checked}`);
}

if (process.argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
else {
  const section = (title, rows) => rows.length && console.log(`\n${title} (${rows.length})\n` + rows.map((r) => "  " + r).join("\n"));
  console.log(`${list.length} opportunities checked on ${today.toISOString().slice(0, 10)}`);
  section("Dead links, fix or remove", report.dead);
  section("Deadline passed, find the next cycle", report.passed);
  section("Due within 30 days", report.soon);
  section("Dates not confirmed yet", report.unconfirmed);
  section("Not re-read in 60 days", report.stale);
  section("Refused the script, open by hand", report.byHand);
}
process.exitCode = report.dead.length ? 1 : 0;
