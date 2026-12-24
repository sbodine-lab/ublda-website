import type { ReactNode } from "react";

/** Words with a small icon after them. The icon keeps to the last word, so it
    never starts a line of its own. */
export function LastWord({ of: words, children }: { of: string; children: ReactNode }) {
  const at = words.lastIndexOf(" ") + 1;
  return <>{words.slice(0, at)}<span style={{ whiteSpace: "nowrap" }}>{words.slice(at)}{children}</span></>;
}

/** Text whose names such as U-M and phone numbers never break at the hyphen. */
export function Whole({ text }: { text: string }) {
  return text.split(/(\b(?:[A-Z]-[A-Z][a-z]*|\d{3}-\d{3}-\d{4})\b)/)
    .map((part, i) => (i % 2 ? <span key={i} style={{ whiteSpace: "nowrap" }}>{part}</span> : part));
}
