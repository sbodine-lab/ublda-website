// The rules a change to opportunities.json must meet before it can go live
// without a person. Pure functions, so tests/opportunity-facts.test.ts can run
// them against made-up pages. verify.mjs supplies the real pages.

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const monthNumber = (word) => MONTHS.findIndex((m) => m.startsWith(word.slice(0, 3).toLowerCase())) + 1;
const pad = (n) => String(n).padStart(2, "0");

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: "..." };
const decode = (text) =>
  text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => {
    const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0;
    if (code) return code <= 0x10ffff ? String.fromCodePoint(code) : " ";
    return ENTITIES[name.toLowerCase()] ?? all;
  });

/** Same words, same string: case, spacing, dashes and curly quotes do not matter. */
export const plain = (text) =>
  text
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[\u200b-\u200d\ufeff\u00ad]/g, "")
    .replace(/\s+/g, " ")
    .replace(/ ([,.;:!?])/g, "$1")
    .trim()
    .toLowerCase();

/** The words a reader sees, from HTML. */
export const htmlText = (html) =>
  plain(
    decode(
      html
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ")
        .replace(/<\/?(?:a|abbr|b|em|i|mark|s|small|span|strong|sub|sup|u)\b[^>]*>/gi, "")
        .replace(/<[^>]+>/g, " "),
    ),
  );

/** Month and day pairs written in a text, as MM-DD, with "Feb 1 to 4" giving both days. */
export function monthDays(text) {
  const out = new Set();
  const t = plain(text);
  for (const m of t.matchAll(new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?(?:\\s*(?:-|to|through|and|&)\\s*(\\d{1,2})(?![\\d:])(?:st|nd|rd|th)?)?`, "g"))) {
    out.add(`${pad(monthNumber(m[1]))}-${pad(m[2])}`);
    if (m[3]) out.add(`${pad(monthNumber(m[1]))}-${pad(m[3])}`);
  }
  for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b`, "g"))) out.add(`${pad(monthNumber(m[2]))}-${pad(m[1])}`);
  for (const m of t.matchAll(/\b(\d{1,2})\/(\d{1,2})(?:\/(?:\d{4}|\d{2}))?\b/g)) out.add(`${pad(m[1])}-${pad(m[2])}`);
  for (const m of t.matchAll(/\b\d{4}-(\d{2})-(\d{2})\b/g)) out.add(`${m[1]}-${m[2]}`);
  return out;
}

const years = (text) => {
  const t = plain(text);
  return new Set([...t.matchAll(/\b(20\d{2})\b/g)].map((m) => m[1]).concat([...t.matchAll(/\b\d{1,2}\/\d{1,2}\/(\d{2})\b/g)].map((m) => `20${m[1]}`)));
};
const sums = (text) => new Set([...plain(text).matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)\s?(k|million|billion)?\b/g)].map((m) => `${Number(m[1].replaceAll(",", ""))}${m[2] ?? ""}`.replace(/^(\d+)k$/, (_, n) => String(n * 1000))));

export const site = (url) => {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return host.split(".").slice(-2).join(".");
};
const isPublic = (url) => /\.(gov|edu)$/.test(new URL(url).hostname);

const DISABILITY = /disab|blind|low vision|visual(?:ly)? impair|deaf|hard of hearing|hearing loss|autis|neurodiver|adhd|dyslex|learning differen|epilep|diabet|cystic fibrosis|spina bifida|hydroceph|paraly|spinal cord|cancer|chronic|down syndrome|accommodation/;

/** Fields whose value has to be backed by the program's page, and the label a quote uses for them. */
const NEEDS = { deadline: "deadline", opens: "opens", starts: "starts", ends: "ends", pay: "pay", open: "who", only: "who", who: "who" };
const DATES = ["deadline", "opens", "starts", "ends"];
const PROSE = ["name", "org", "hook", "summary", "writeup", "who", "get", "when", "note", "place", "dates", "pay", "only"];
const HANDMADE = ["logo", "logoDark", "logoRatio", "photo", "featured"];
const FIELDS = new Set(["id", "type", "fields", "michigan", "url", "applyUrl", "links", "mark", "tags", "verify", "general", "checked", ...PROSE, ...DATES, "open", ...HANDMADE]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function style(o, changed) {
  const out = [];
  for (const key of PROSE) {
    const text = o[key];
    if (text === undefined || !changed(key)) continue;
    if (typeof text !== "string") { out.push(`${key} is not text`); continue; }
    if (/[\u2013\u2014]/.test(text)) out.push(`${key} has a long dash`);
    if (/<|https?:/.test(text)) out.push(`${key} has a link or markup`);
    if (/\w+, [\w' ]+, (?:and|or) /.test(text)) out.push(`${key} has an Oxford comma`);
  }
  if ((o.hook ?? "").split(" ").length > 8) out.push("hook is longer than 8 words");
  if ((o.summary ?? "").length > 220) out.push("summary is longer than 220 characters");
  if ((o.writeup ?? "").length > 700) out.push("writeup is longer than 700 characters");
  return out;
}

/** What the page says around the day or amount a wrong quote was after, to help fix it. */
export function near(text, quote) {
  const days = monthDays(quote), amounts = sums(quote);
  if (!days.size && !amounts.size) return "";
  const lines = text.split(/(?<=[.!?|]) /).flatMap((line) => line.match(/.{1,200}(?: |$)/g) ?? []);
  const hits = lines.filter((line) => [...monthDays(line)].some((d) => days.has(d)) || [...sums(line)].some((n) => amounts.has(n)));
  return [...new Set(hits.map((line) => line.trim()))].slice(0, 3).map((line) => `"${line}"`).join(" and ");
}

/**
 * Compares two versions of the listings.
 * read(url) resolves to { status, text, links } where text is plain() text and
 * links is every address on the page. It must not throw.
 * Returns { added, updated, removed, held: { id: [reasons] } }.
 */
export async function judge({ before, after, proof, sources = [], read, today, isCurrent }) {
  const old = new Map(before.map((o) => [o.id, o]));
  const now = new Map(after.map((o) => [o.id, o]));
  const known = new Set([...before.flatMap((o) => [o.url, o.applyUrl]), ...sources.map((s) => s.url)].filter(Boolean).map(site));
  const added = after.filter((o) => !old.has(o.id));
  const updated = after.filter((o) => old.has(o.id) && !same(o, old.get(o.id)));
  const removed = before.filter((o) => !now.has(o.id));
  const held = {};
  const hold = (id, reason) => (held[id] ??= []).push(reason);

  if (now.size !== after.length) hold("the file", "two entries share an id");
  if (added.length > 10) hold("the file", `${added.length} new entries at once, the most is 10`);
  if (updated.length > 60) hold("the file", `${updated.length} updated entries at once, the most is 60`);

  /** Quotes for this entry that really are on an official page. */
  async function quotes(o) {
    const own = new Set([o.url, old.get(o.id)?.url].filter(Boolean).map(site));
    const good = [];
    for (const p of Array.isArray(proof[o.id]) ? proof[o.id] : []) {
      if (typeof p?.url !== "string" || typeof p?.quote !== "string" || !Array.isArray(p?.shows) || !p.url.startsWith("https://")) {
        hold(o.id, "a proof is missing its url, quote or shows");
        continue;
      }
      if (!own.has(site(p.url))) { hold(o.id, `proof is on ${site(p.url)}, not the program's own site`); continue; }
      if (plain(p.quote).length < 12) { hold(o.id, `quote is too short: "${p.quote}"`); continue; }
      const page = await read(p.url);
      if (page.status !== 200) hold(o.id, `could not read ${p.url} (${page.status})`);
      else if (!page.text.includes(plain(p.quote))) {
        const hint = near(page.text, p.quote);
        hold(o.id, `quote is not on ${p.url}: "${p.quote}"${hint ? `. The page says ${hint}` : ""}`);
      }
      else good.push(p);
    }
    return good;
  }

  const check = async (o, was) => {
    for (const key of Object.keys(o)) if (!FIELDS.has(key)) hold(o.id, `unknown field ${key}`);
    if (typeof o.url !== "string" || !o.url.startsWith("https://")) return hold(o.id, "url is missing or not https");
    const changed = (key) => !same(o[key], was?.[key]);
    for (const reason of style(o, changed)) hold(o.id, reason);
    for (const key of HANDMADE) if (changed(key) && !(was && o[key] === undefined && key === "featured")) hold(o.id, `${key} changed, which a person adds`);
    if (!was) {
      for (const key of ["name", "org", "type", "fields", "hook", "summary", "writeup", "who", "get", "when", "mark"]) if (o[key] === undefined || o[key] === "") hold(o.id, `${key} is missing`);
      if (o.general) hold(o.id, "has no disability or accessibility focus, so a person decides");
    }
    if (!known.has(site(o.url)) && !isPublic(o.url)) hold(o.id, `${site(o.url)} is new to the page, so a person confirms the organization`);
    if (o.checked !== today && !(was && !changed("checked"))) hold(o.id, `checked is ${o.checked}, not ${today}`);
    if (was && Object.keys({ ...was, ...o }).some((key) => changed(key) && key !== "checked") && o.checked !== today) hold(o.id, "changed without setting checked to today");
    if (!isCurrent(o)) hold(o.id, "is already past its date");

    const home = await read(o.url);
    if (home.status !== 200) hold(o.id, `could not read ${o.url} (${home.status})`);

    const good = await quotes(o);
    const about = (label) => good.filter((p) => p.shows.includes(label)).map((p) => p.quote);
    const all = good.map((p) => p.quote).join(" . ");

    for (const key of DATES) {
      const iso = o[key];
      if (iso === undefined) continue;
      // Re-reading an entry means confirming its dates again, even unchanged ones.
      if (!changed(key) && !changed("checked")) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) { hold(o.id, `${key} is not a date`); continue; }
      const lines = about(key);
      if (!lines.some((q) => monthDays(q).has(iso.slice(5)))) hold(o.id, `no quote shows ${key} ${iso}`);
      else if (!years(all).has(iso.slice(0, 4))) hold(o.id, `no quote shows the year for ${key} ${iso}`);
    }

    if (!was || ["open", "only", "who"].some(changed)) {
      const lines = plain(about("who").join(" . "));
      // The page can say "Eligibility not posted" for an event and nothing else.
      if (o.open === undefined) { if (was?.open || o.type !== "Events") hold(o.id, "open is missing"); }
      else if (!lines) hold(o.id, "no quote shows who can take part");
      else if (o.open === "Everyone" && DISABILITY.test(lines)) hold(o.id, "is marked open to everyone but the eligibility quote mentions a disability");
      else if (o.open === "Disabled students" && !DISABILITY.test(lines)) hold(o.id, "is marked for people with disabilities but the eligibility quote does not say so");
      else if (o.open === "Specific disability") {
        const words = plain(o.only ?? "").split(/[^a-z]+/).filter((w) => w.length > 3 && !/^(students?|people|with|who|have|that|from|and|adults?|college)$/.test(w));
        if (!words.some((w) => lines.includes(w.slice(0, 6)))) hold(o.id, "the eligibility quote does not name the group in `only`");
      } else if (o.open === "U-M students" && !/michigan|u-m|umich/.test(lines)) hold(o.id, "the eligibility quote does not name the University of Michigan");
    }

    // Any amount or day in the wording has to be in a quote too.
    const proven = { sums: sums(all), days: monthDays(all) };
    for (const key of DATES) if (o[key] && !changed(key)) proven.days.add(o[key].slice(5));
    for (const key of PROSE) {
      if (!changed(key) || typeof o[key] !== "string") continue;
      const kept = typeof was?.[key] === "string" ? was[key] : "";
      for (const n of sums(o[key])) if (!proven.sums.has(n) && !sums(kept).has(n)) hold(o.id, `${key} says $${n} but no quote does`);
      for (const d of monthDays(o[key])) if (!proven.days.has(d)) hold(o.id, `${key} says ${d} but no quote does`);
    }
    if (o.pay && changed("pay") && !about("pay").length) hold(o.id, "no quote shows pay");

    // A new button may only lead somewhere the program itself links to.
    const linked = new Set(home.links ?? []);
    for (const p of good) for (const href of (await read(p.url)).links ?? []) linked.add(href);
    const trim = (u) => u.replace(/[#?].*$/, "").replace(/\/$/, "");
    const targets = new Set([...linked].map(trim));
    const buttons = [["applyUrl", o.applyUrl], ...(Array.isArray(o.links) ? o.links.map((l) => ["links", l?.url]) : [])];
    const already = new Set([was?.applyUrl, was?.url, ...(was?.links ?? []).map((l) => l.url)]);
    for (const [key, url] of buttons) {
      if (url === undefined || already.has(url)) continue;
      if (typeof url !== "string" || !url.startsWith("https://")) hold(o.id, `${key} is not an https address`);
      else if (site(url) !== site(o.url) && !targets.has(trim(url))) hold(o.id, `${key} goes to ${url}, which the program's page does not link to`);
      else {
        const { status } = await read(url);
        if (status === 404 || status === 410) hold(o.id, `${key} is a dead link (${status})`);
      }
    }
  };
  for (const o of added) await check(o);
  for (const o of updated) await check(o, old.get(o.id));

  for (const o of removed) {
    if (!isCurrent(o)) continue;
    const page = await read(o.url);
    if (page.status === 404 || page.status === 410) continue;
    const ended = (await quotes(o)).filter((p) => p.shows.includes("ended"));
    if (!ended.length) hold(o.id, "was removed but is not past its date, its page still works and no quote shows it ended");
  }

  const ids = (list) => list.map((o) => o.id);
  return { added: ids(added), updated: ids(updated), removed: ids(removed), held };
}
