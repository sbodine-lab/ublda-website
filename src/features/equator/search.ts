// Plain-word search shared by the resources and opportunities pages. Every
// word typed must match; a word also matches through a short list of related
// terms, or when it is one letter off (so "accomodation" still finds things).

const GROUPS: string[][] = [
  ["adhd", "add", "attention", "focus", "neurodivergent", "neuro divergent", "neurodiversity", "neurodiverse", "executive function"],
  ["autism", "autistic", "asd", "aspergers", "neurodivergent", "neuro divergent", "neurodiversity", "neurodiverse"],
  ["dyslexia", "learning disability", "reading", "print", "audiobook", "text-to-speech"],
  ["blind", "low vision", "vision", "visual", "screen reader", "braille", "magnification"],
  ["deaf", "hard of hearing", "hearing", "asl", "sign language", "interpreter", "cart", "caption", "captioning"],
  ["wheelchair", "wheel chair", "mobility", "crutches", "paratransit", "ramp", "elevator", "accessible parking", "stairs"],
  ["injury", "injured", "broken", "broke", "leg", "arm", "ankle", "wrist", "foot", "knee", "concussion", "surgery", "temporary", "crutches", "sprain", "sprained"],
  ["anxiety", "depression", "mental health", "therapy", "therapist", "counseling", "counselor", "caps", "stress"],
  ["crisis", "emergency", "urgent", "suicide", "988", "right now"],
  ["chronic", "illness", "flare", "fatigue", "crohns", "colitis", "lupus"],
  ["exam", "exams", "test", "testing", "extra time", "extended time", "quiet room", "midterm", "final"],
  ["notes", "note-taking", "notetaking", "recording", "lecture", "genio", "read&write"],
  ["housing", "dorm", "residence", "lease", "landlord", "apartment"],
  ["money", "funding", "scholarship", "scholarships", "grant", "grants", "emergency funding", "financial aid", "tuition", "paying"],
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
  ["startup", "start up", "founder", "entrepreneur", "entrepreneurship", "accelerator", "pitch", "venture"],
  ["government", "federal", "policy", "congress", "washington", "dc", "public service"],
  ["remote", "virtual", "online"],
  ["healthcare", "health care"],
  ["umich", "u m"],
  ["nyc", "new york"],
  ["nonprofit", "non profit"],
  ["lime connect", "limeconnect"],
  ["nextgen", "next gen"],
  ["a11y", "accessibility"],
  ["jpmorganchase", "jp morgan", "j p morgan", "chase"],
  ["paid", "stipend", "salary", "wage"],
  ["freshman", "freshmen", "first-year", "sophomore", "junior", "senior", "undergraduate", "undergrad", "bba"],
];

const STOP = new Set(("i im my me a an the to for of or and need needs help with have got is am are be in on at by how do can get want find any some that who " +
  "this these there it its from about as please im ive id would like looking look just really what where which when dont doesnt " +
  "student students program programs opportunity opportunities").split(" "));

/** Lower case, no accents or punctuation, and "$5,000" as 5000. */
export const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f’'‘]/g, "").toLowerCase().replace(/(\d),(?=\d{3})/g, "$1").replace(/[^a-z0-9&]+/g, " ").trim();

const TERMS = GROUPS.map((group) => group.map(norm));

/** A text broken up once, so each key press only has to look words up. */
export type Searchable = { text: string; words: string[]; has: Set<string> };
export function searchable(text: string): Searchable {
  const plain = norm(text);
  const has = new Set(plain.split(" "));
  return { text: plain, words: [...has], has };
}

/** One letter added, missing, wrong or swapped with its neighbor. */
export function oneOff(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  return swapped || a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

const single = (word: string) => (word.length < 4 || /(ss|us|is)$/.test(word) ? word : word.replace(/ies$/, "y").replace(/s$/, ""));

function related(word: string) {
  const one = single(word);
  const out = new Set([word, one]);
  for (const g of TERMS) if (g.some((t) => t === one || t === word || (word.length > 3 && t.startsWith(word)))) g.forEach((t) => out.add(t));
  return [...out];
}

/** Build a matcher for a query. Returns null when the query is empty. */
export function matcher(query: string): ((text: Searchable) => boolean) | null {
  if (!query.trim()) return null;
  const q = norm(query);
  if (!q) return () => false;
  const wholeGroup = related(q);
  const kept = q.split(" ").filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w)));
  const asked = (kept.length ? kept : q.split(" ")).map(related);
  // Only what was typed may match the start of a longer word. Apple is not a
  // misspelled "apply", which is in nearly every listing.
  const hit = ({ text, words, has }: Searchable, terms: string[]) =>
    terms.some((t) => (t.includes(" ") ? text.includes(t) : has.has(t) || has.has(`${t}s`))) ||
    (terms[0].length > 3 && words.some((w) => w.startsWith(terms[0])));
  return (item) =>
    ((q.includes(" ") ? wholeGroup.length > 1 : wholeGroup.length > 2) && hit(item, wholeGroup)) ||
    asked.every(
      (alts) =>
        hit(item, alts) ||
        (alts[0].length >= 5 && item.words.some((w) => w.length >= 4 && w !== "apply" && oneOff(w.slice(0, alts[0].length + 1), alts[0]))),
    );
}

/** Keep a page's search and filters in the address bar so a view can be shared.
    `state` stays with this visit and out of the address. */
export function readParams() {
  return new URLSearchParams(location.search);
}
export function writeParams(values: Record<string, string>, state: object = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(values)) if (v) p.set(k, v);
  const s = p.toString();
  try {
    history.replaceState({ ...history.state, ...state }, "", location.pathname + (s ? `?${s}` : "") + location.hash);
  } catch {
    // Safari and Firefox refuse after a burst of typing. The next change tries again.
  }
}

/** The part of the address after #. A cut-off link can hold text that cannot be decoded. */
export function readHash(hash = location.hash) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return "";
  }
}
