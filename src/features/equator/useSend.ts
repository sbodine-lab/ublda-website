import { useEffect, useRef, useState } from "react";
import { drafts } from "../../lib/drafts";
import { sendForm, tidy, type SiteFormId, type Values } from "../../lib/siteForms";
import { countForm } from "../../lib/visitCounts";
import { TRAP } from "./FormParts";

const UNSENT = "That didn’t send. Your answers are still here.";

type Options = {
  /** Where this form keeps its unsent answers. */
  draft: string;
  /** The page already saw this one sent. */
  sent?: boolean;
  onSent?: () => void;
};

/** Sending, shared by every form. `send` returns field messages when the
    Sheet turns an answer down. */
export function useSend(id: SiteFormId, { draft, sent, onSent }: Options) {
  const opened = useRef(0);
  const busy = useRef(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">(sent ? "done" : "idle");
  const [problem, setProblem] = useState("");
  // Not the time of day, which jumps when a device corrects its clock.
  useEffect(() => {
    opened.current = performance.now();
  }, []);

  async function send(values: Values, form: HTMLFormElement): Promise<Record<string, string> | undefined> {
    if (busy.current) return;
    // A browser can fill the trap for a real person, and the Sheet would then
    // drop them without a word. Empty it and let them press again.
    const trap = form.elements.namedItem(TRAP) as HTMLInputElement;
    if (trap.value) {
      trap.value = "";
      setProblem(UNSENT);
      return void setState("failed");
    }
    busy.current = true;
    setProblem("");
    setState("sending");
    try {
      // The Sheet ignores anything sent within three seconds of opening.
      const early = 3200 - (performance.now() - opened.current);
      if (early > 0) await new Promise((r) => setTimeout(r, early));
      const seconds = Math.max(3, Math.round((performance.now() - opened.current) / 1000));
      const { ok, error = "That didn’t send.", fields = [] } = await sendForm(id, tidy(values), seconds);
      if (ok) {
        countForm(id);
        drafts.delete(draft);
        onSent?.();
        return void setState("done");
      }
      setState("failed");
      if (fields.length) return Object.fromEntries(fields.map((f) => [f, error]));
      // The line after this one says to try again.
      setProblem(error.replace("didn't", "didn’t").replace(/ Please try again.*$/, ""));
    } catch {
      setProblem(navigator.onLine ? UNSENT : "You’re offline. Your answers are still here.");
      setState("failed");
    } finally {
      busy.current = false;
    }
  }
  return { state, problem, send, clearProblem: () => setProblem("") };
}

/** Puts the cursor in a field, with its label below the menu and its message
    above the edge of the screen or the keyboard. */
export function showField(field: HTMLElement | null | undefined) {
  if (!field) return;
  field.focus({ preventScroll: true });
  const { top, bottom } = (field.closest(".sform-field, .guided-answer") ?? field).getBoundingClientRect();
  const by = Math.min(top - 96, Math.max(0, bottom + 24 - (visualViewport?.height ?? innerHeight)));
  if (by) scrollBy({ top: by, behavior: "instant" });
}
