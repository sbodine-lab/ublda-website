// Plain-word search shared by the resources and opportunities pages. Every
// word typed must match; a word also matches through a short list of related
// terms, or when it is one letter off (so "accomodation" still finds things).

const GROUPS: string[][] = [
  ["adhd", "add", "attention", "focus", "neurodivergent", "neurodiversity", "executive function"],
  ["autism", "autistic", "asd", "neurodivergent", "neurodiversity"],
  ["dyslexia", "learning disability", "reading", "print", "audiobook", "text-to-speech"],
  ["blind", "low vision", "vision", "visual", "screen reader", "braille", "magnification"],
  ["deaf", "hard of hearing", "hearing", "asl", "sign language", "interpreter", "cart", "caption", "captioning"],
  ["wheelchair", "mobility", "crutches", "paratransit", "ramp", "elevator", "accessible parking", "stairs"],
  ["injury", "injured", "broken", "broke", "leg", "arm", "ankle", "wrist", "foot", "knee", "concussion", "surgery", "temporary", "crutches", "sprain", "sprained"],
  ["anxiety", "depression", "mental health", "therapy", "therapist", "counseling", "counselor", "caps", "stress"],
  ["crisis", "emergency", "urgent", "suicide", "988", "right now"],
  ["chronic", "illness", "flare", "fatigue"],
  ["exam", "exams", "test", "testing", "extra time", "extended time", "quiet room", "midterm", "final"],
  ["notes", "note-taking", "notetaking", "recording", "lecture", "genio", "read&write"],
  ["housing", "dorm", "residence", "lease", "landlord", "apartment"],
  ["money", "funding", "scholarship", "scholarships", "grant", "grants", "emergency funding"],
  ["benefits", "ssi", "medicaid", "social security"],
  ["food", "groceries", "pantry", "allergy", "allergies", "diet", "celiac", "dining"],
  ["job", "jobs", "career", "careers", "internship", "internships", "employer", "recruiting"],
  ["complaint", "discrimination", "discriminated", "denied", "appeal", "appeals"],
  ["lawyer", "legal", "attorney", "advocacy"],
  ["snow", "ice", "sidewalk", "winter"],
  ["travel", "airport", "flight", "flying"],
  ["bus", "ride", "transport", "transportation", "paratransit"],
  ["dog", "service animal", "emotional support", "esa", "animal"],
  ["software", "technology", "tech", "assistive", "laptop", "computer"],
  ["grad school", "gmat", "gre", "lsat", "mcat", "law school", "mba"],
  ["friends", "club", "clubs", "student group", "meet people", "peer"],
  ["withdraw", "withdrawal", "withdrawing", "time off", "medical leave"],
  ["finance", "banking", "investment", "bank", "wall street"],
  ["consulting", "strategy", "big four"],
  ["startup", "founder", "entrepreneur", "accelerator", "pitch", "venture"],
  ["government", "federal", "policy", "congress", "washington", "dc", "public service"],
  ["remote", "virtual", "online"],
  ["paid", "stipend", "salary", "wage"],
  ["freshman", "first-year", "sophomore", "junior", "senior", "undergraduate", "undergrad"],
];

const STOP = new Set("i im my me a an the to for of need needs help with have got is am and in on at how do can get want".split(" "));

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/\s+/g, " ").trim();

function oneOff(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function related(word: string) {
  const out = new Set([word]);
  for (const g of GROUPS) if (g.some((t) => t === word || (word.length > 3 && t.startsWith(word)))) g.forEach((t) => out.add(t));
  return [...out];
}

/** Build a matcher for a query. Returns null when the query is empty. */
export function matcher(query: string): ((text: string) => boolean) | null {
  const q = norm(query);
  if (!q) return null;
  const wholeGroup = related(q);
  const kept = q.split(" ").filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w)));
  const words = (kept.length ? kept : q.split(" ")).map(related);
  const hit = (hay: string, tokens: Set<string>, list: string[], alts: string[]) =>
    alts.some((t, i) =>
      t.includes(" ")
        ? hay.includes(t)
        : tokens.has(t) || tokens.has(t + "s") || (i === 0 && t.length > 3 && list.some((tok) => tok.startsWith(t))),
    );
  return (text: string) => {
    const hay = norm(text);
    const list = hay.split(/[^a-z0-9&]+/);
    const tokens = new Set(list);
    if (wholeGroup.length > 1 && hit(hay, tokens, list, wholeGroup)) return true;
    return words.every(
      (alts) =>
        hit(hay, tokens, list, alts) ||
        (alts[0].length >= 5 && list.some((tok) => tok.length >= 4 && oneOff(tok.slice(0, alts[0].length + 1), alts[0]))),
    );
  };
}

/** Keep a page's search and filters in the address bar so a view can be shared. */
export function readParams() {
  return new URLSearchParams(location.search);
}
export function writeParams(values: Record<string, string>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) if (v) p.set(k, v);
  const s = p.toString();
  history.replaceState(history.state, "", location.pathname + (s ? `?${s}` : "") + location.hash);
}
