import { useEffect, useEffectEvent, useRef, useState } from "react";
import { drafts } from "../../lib/drafts";
import { sendForm, tidy, type SiteFormId, type Values } from "../../lib/siteForms";
import { countForm } from "../../lib/visitCounts";
import { TRAP } from "./FormParts";

const UNSENT = "That didn’t send. Your answers are still here.";

type Options = {
  /** Where this form keeps its unsent answers. */
  draft: string;
  /** Tells forms that share their unsent answers apart. */
  about?: string;
  /** The page already saw this one sent. */
  sent?: boolean;
  onSent?: (values: Values) => void;
};

/** How a try went. `fields` are the ones the Sheet turned down. */
type Outcome = { ok: true; values: Values } | { ok: false; problem: string; fields: string[] };
/** The last try of each form, until its answer has been seen. Someone who leaves
    while it sends and comes back finds out how it went. */
const tries = new Map<string, Promise<Outcome>>();

/** Sends the answers once the form has been open for as long as the Sheet asks. */
async function attempt(id: SiteFormId, values: Values, opened: number): Promise<Outcome> {
  try {
    // The Sheet ignores anything sent within three seconds of opening.
    const early = 3200 - (performance.now() - opened);
    if (early > 0) await new Promise((r) => setTimeout(r, early));
    const seconds = Math.max(3, Math.round((performance.now() - opened) / 1000));
    const { ok, error = "That didn’t send.", fields = [] } = await sendForm(id, tidy(values), seconds);
    return ok ? { ok, values } : { ok, problem: error, fields };
  } catch {
    return { ok: false, problem: navigator.onLine ? UNSENT : "You’re offline. Your answers are still here.", fields: [] };
  }
}

/** Sending, shared by every form. `send` returns field messages when the
    Sheet turns an answer down. */
export function useSend(id: SiteFormId, { draft, about = draft, sent, onSent }: Options) {
  const key = `${id} ${about}`;
  const opened = useRef(0);
  const busy = useRef(false);
  const here = useRef(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">(sent ? "done" : tries.has(key) ? "sending" : "idle");
  const [problem, setProblem] = useState("");

  async function follow(outcome: Promise<Outcome>): Promise<Record<string, string> | undefined> {
    busy.current = true;
    setProblem("");
    setState("sending");
    const result = await outcome;
    busy.current = false;
    if (result.ok) {
      if (here.current) tries.delete(key);
      onSent?.(result.values);
      return void setState("done");
    }
    setState("failed");
    const { problem, fields } = result;
    if (fields.length) return Object.fromEntries(fields.map((f) => [f, problem]));
    // The line after this one says to try again.
    setProblem(problem.replace("didn't", "didn’t").replace(/ Please try again.*$/, ""));
  }
  const resume = useEffectEvent(() => {
    if (sent) tries.delete(key);
    const earlier = tries.get(key);
    // Which answers were turned down is not kept, so this says it once for all.
    if (earlier) void follow(earlier).then((fields) => fields && setProblem(UNSENT));
  });
  // Not the time of day, which jumps when a device corrects its clock.
  useEffect(() => {
    opened.current = performance.now();
    here.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- An earlier try is already shown as sending. This only waits for its answer.
    resume();
    return () => { here.current = false; };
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
    const unsent = drafts.get(draft);
    const outcome = attempt(id, values, opened.current).then((result) => {
      if (result.ok) {
        countForm(id);
        // Someone may have started another form with the same answers since.
        if (drafts.get(draft) === unsent) drafts.delete(draft);
      }
      return result;
    });
    tries.set(key, outcome);
    return follow(outcome);
  }
  const clearProblem = () => {
    setProblem("");
    // Said once, a failed try is over.
    if (!busy.current) tries.delete(key);
  };
  return { state, problem, send, clearProblem };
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
