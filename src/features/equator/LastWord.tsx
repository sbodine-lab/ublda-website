import type { ReactNode } from "react";

/** Words with a small icon after them. The icon keeps to the last word, so it
    never starts a line of its own. */
export function LastWord({ of: words, children }: { of: string; children: ReactNode }) {
  const at = words.lastIndexOf(" ") + 1;
  return <>{words.slice(0, at)}<span style={{ whiteSpace: "nowrap" }}>{words.slice(at)}{children}</span></>;
}
