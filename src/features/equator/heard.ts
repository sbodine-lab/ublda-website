// Tidies what the speech model wrote. It spells out letters ("a D H D") and
// mishears a few words people say here often, which the search can't match.
const LETTERS = ["ADHD", "SSD", "LSAT", "GRE", "GMAT", "MCAT", "PTSD", "OCD", "ASL", "IEP", "IBS", "CAPS", "POTS", "UHC", "GSI"];
const spelled = LETTERS.map((word) => [new RegExp(`\\b${[...word].join("[.\\s]+")}\\b\\.?`, "gi"), word] as const);
const misheard: [RegExp, string][] = [
  [/\bcrones?\b/gi, "Crohn’s"],
  [/\b(?:collarships|colossips|scholar ships)\b/gi, "scholarships"],
  [/\bmid[- ]term/gi, "midterm"],
  [/\bas est(?:y|ee|d)\b|^as st\.?(?= )/gi, "SSD"],
  [/\bpair of transit\b/gi, "paratransit"],
];

export function tidy(text: string) {
  let out = text.replace(/\s+/g, " ").trim();
  // A screen reader can say the button's new state into the microphone.
  out = out.replace(/^(?:listening|done button)[,.\s]+/i, "");
  for (const [pattern, word] of [...spelled, ...misheard]) out = out.replace(pattern, word);
  return out.trim();
}
