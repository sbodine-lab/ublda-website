// Checks that the live site and everything it leans on still work.
//   node --experimental-strip-types scripts/watch/check.mjs
// .github/workflows/watch.yml runs this every morning and opens a GitHub issue
// when something is wrong. It exits with 1 then and writes the problems to
// problems.md. Nothing here saves a form entry or counts a visit.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve4, resolveNs } from "node:dns/promises";
import { connect } from "node:tls";
import { setTimeout as sleep } from "node:timers/promises";
import vm from "node:vm";
import { FEEDBACK_FORM, REMOVAL_FORM_URL } from "../../src/lib/forms.ts";
import { FORM_ENDPOINT } from "../../src/lib/siteForms.ts";
import { COUNT_ENDPOINT } from "../../src/lib/visitCounts.ts";
import { DATES } from "./dates.mjs";
import { dueSoon, daysUntil, expiryOf, formIsOpen, scriptIsBehind } from "./rules.mjs";

const SITE = "https://ublda.org";
const GITHUB = ["185.199.108.153", "185.199.109.153", "185.199.110.153", "185.199.111.153"];
/** GitHub renews the certificate about a month early, and GoDaddy the domain on the day. */
const CERTIFICATE_DAYS = 14;
const DOMAIN_DAYS = 21;

const get = (url, options) => fetch(url, { signal: AbortSignal.timeout(45_000), ...options });
const must = (ok, problem) => { if (!ok) throw new Error(problem); };
const facts = [];

/** The live script's own list of forms and required answers, from the copy in this repository. */
const { FORMS } = vm.runInNewContext(`${readFileSync(new URL("../../google-apps-script.js", import.meta.url), "utf8")};({ FORMS })`);

const checks = {
  "The site": async () => {
    for (const path of ["/", "/join", "/contact", "/consulting/apply"]) {
      const page = await get(SITE + path);
      must(page.status === 200, `${path} answers ${page.status}`);
      const code = (await page.text()).match(/<script[^>]+src="(\/assets\/[^"]+\.js)"/)?.[1];
      must(code, `${path} has no code in it`);
      const file = await get(SITE + code);
      must(file.status === 200, `${path} asks for ${code}, which answers ${file.status}`);
    }
  },
  "Other ways to type the address": async () => {
    for (const url of ["http://ublda.org/", "https://www.ublda.org/"]) {
      const page = await get(url);
      must(page.ok && page.url === `${SITE}/`, `${url} ends at ${page.url} with ${page.status}`);
    }
  },
  "Sign ups and other forms": async () => {
    const hello = await get(FORM_ENDPOINT);
    const answer = await hello.json().catch(() => ({}));
    must(answer.service === "UBLDA forms", `the forms script answers ${hello.status} without its name. Sign ups may not be saved`);
    for (const form of Object.keys(FORMS)) {
      // An entry with every answer missing. The script turns it down before it saves anything.
      const sent = await get(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ form, seconds: 9 }) });
      const reply = await sent.json().catch(() => ({}));
      must(!scriptIsBehind(FORMS[form].required, reply), `the ${form} form got an unexpected answer (${sent.status}). The script on the Sheet may differ from google-apps-script.js`);
    }
  },
  "Unsubscribe form": async () => {
    const page = await get(REMOVAL_FORM_URL);
    must(formIsOpen(page, await page.text()), "the Google Form is closed or gone, and every club email links to it");
  },
  "Anonymous feedback form": async () => {
    const page = await get(FEEDBACK_FORM.action.replace("formResponse", "viewform"));
    const text = await page.text();
    must(formIsOpen(page, text), "the Google Form is closed or gone, and the page still says thank you");
    must(text.includes(FEEDBACK_FORM.message.replace("entry.", "")), "its question was replaced, so answers are lost");
  },
  "Visitor counts": async () => {
    const page = await get(COUNT_ENDPOINT);
    must(page.ok && (await page.text()).includes("U-M account"), `the counting script answers ${page.status} with something else`);
  },
  "Domain": async () => {
    const record = await get("https://rdap.publicinterestregistry.org/rdap/domain/ublda.org");
    must(record.ok, `the registry answers ${record.status}`);
    const ends = expiryOf(await record.json());
    facts.push(`Domain paid until ${ends}`);
    must(daysUntil(ends) > DOMAIN_DAYS, `ublda.org runs out on ${ends}. Check automatic renewal and the card at GoDaddy`);
  },
  "Domain's address records": async () => {
    facts.push(`Name servers ${(await resolveNs("ublda.org")).sort().join(", ")}`);
    const found = await resolve4("ublda.org");
    const other = found.filter((ip) => !GITHUB.includes(ip));
    must(!other.length, `ublda.org points at ${other.join(", ")}, which isn't GitHub Pages`);
  },
  "Secure connection": async () => {
    const ends = await new Promise((done, stop) => {
      const line = connect({ host: "ublda.org", port: 443, servername: "ublda.org", timeout: 20_000 }, () => {
        done(new Date(line.getPeerCertificate().valid_to).toISOString().slice(0, 10));
        line.end();
      });
      line.on("error", stop);
      line.on("timeout", () => line.destroy(new Error("no answer")));
    });
    facts.push(`Certificate good until ${ends}`);
    must(daysUntil(ends) > CERTIFICATE_DAYS, `the certificate runs out on ${ends}. In the repository's Pages settings, remove the custom domain and add it again`);
  },
  "Coming up": async () => {
    const due = dueSoon(DATES);
    must(!due.length, due.map(({ day, what }) => `${day}: ${what}`).join("\n  "));
  },
};

/** One lost connection is not an outage, so each check gets three tries. */
async function run([name, check]) {
  for (const wait of [15_000, 45_000, 0]) {
    try {
      await check();
      return console.log(`ok       ${name}`);
    } catch (error) {
      if (wait && name !== "Coming up") { await sleep(wait); continue; }
      console.log(`PROBLEM  ${name}: ${error.message}`);
      return `- **${name}**: ${error.message}`;
    }
  }
}

const problems = (await Promise.all(Object.entries(checks).map(run))).filter(Boolean);
console.log(facts.sort().join("\n"));
writeFileSync("problems.md", problems.map((line) => `${line}\n`).join(""));
process.exitCode = problems.length ? 1 : 0;
