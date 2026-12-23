import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { FEEDBACK_FORM } from "../../lib/forms";

// Anonymous feedback. Posts straight to a Google Form that collects no
// sign-in, email or name; the page adds nothing that identifies the sender.
export function Feedback({ open }: { open: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const id = useId();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const message = String(new FormData(form).get("message") ?? "").trim();
    if (state === "sending") return;
    if (!message) {
      // Only spaces counts as filled in, so empty the box and let the browser ask.
      form.reset();
      form.reportValidity();
      return;
    }
    if (!FEEDBACK_FORM.action) {
      setState("error");
      return;
    }
    setState("sending");
    const body = new URLSearchParams();
    body.set(FEEDBACK_FORM.message, message);
    const giveUp = new AbortController();
    const timer = setTimeout(() => giveUp.abort(), 60_000);
    try {
      await fetch(FEEDBACK_FORM.action, { method: "POST", mode: "no-cors", body, signal: giveUp.signal });
      setState("sent");
      form.reset();
    } catch {
      setState("error");
    } finally {
      clearTimeout(timer);
    }
  };
  return (
    <details className="res-fold res-feedback" id="feedback" open={open || undefined}>
      <summary><h3>Share anonymous feedback</h3><Plus aria-hidden="true" /></summary>
      <form onSubmit={submit}>
        <label htmlFor={`${id}-m`}>What should the club fix or do next?</label>
        <textarea id={`${id}-m`} name="message" rows={5} required maxLength={4000} />
        <button type="submit" aria-disabled={state === "sending"}>
          {state === "sending" ? "Sending" : "Send anonymously"}
        </button>
        <p role="status">
          {state === "sent" && "Thank you."}
          {state === "error" &&
            (FEEDBACK_FORM.action
              ? "That didn’t send. Please try again in a moment."
              : "The feedback form isn’t connected yet.")}
        </p>
      </form>
    </details>
  );
}
