import { useEffect, useRef, useState } from "react";
import { sendForm, type SiteFormId, type Values } from "../../lib/siteForms";
import { countForm } from "../../lib/visitCounts";

/** Sending, shared by every form. `send` returns field messages when the
    Sheet turns an answer down. */
export function useSend(id: SiteFormId | "coffee") {
  const opened = useRef(0);
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  const [problem, setProblem] = useState("");
  useEffect(() => {
    opened.current = Date.now();
  }, []);

  async function send(values: Values): Promise<Record<string, string> | undefined> {
    setProblem("");
    setState("sending");
    try {
      // The Sheet ignores anything sent within three seconds of opening.
      const early = 3200 - (Date.now() - opened.current);
      if (early > 0) await new Promise((r) => setTimeout(r, early));
      const result = await sendForm(id, values, Math.round((Date.now() - opened.current) / 1000));
      if (result.ok) {
        countForm(id);
        return void setState("done");
      }
      setProblem(result.error ?? "That didn’t send.");
      setState("failed");
      if (result.fields?.length) return Object.fromEntries(result.fields.map((f) => [f, result.error ?? "Check this."]));
    } catch {
      setProblem("That didn’t send. Your answers are still here.");
      setState("failed");
    }
  }
  const again = () => {
    opened.current = Date.now();
    setState("idle");
  };
  return { state, problem, send, again, clearProblem: () => setProblem("") };
}
