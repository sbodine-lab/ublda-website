import { useId, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "./Editions";
import { resources } from "./resourceList";
import { FEEDBACK_FORM } from "../../lib/forms";
import "./resources.css";

// A plain, searchable guide to University of Michigan disability and
// accessibility resources. Each entry was checked against the office's own page.
const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function Resources() {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const categories = useMemo(
    () => [...new Set(resources.map((r) => r.category))],
    [],
  );
  const q = query.trim().toLowerCase();
  const shown = q
    ? resources.filter((r) =>
        [r.name, r.summary, r.category].some((t) => t.toLowerCase().includes(q)),
      )
    : resources;
  return (
    <div className="resources">
      <PageHeading aside="Offices, services and groups at the University of Michigan, in one place.">
        Disability resources at U-M
      </PageHeading>
      <div className="res-tools">
        <label htmlFor={searchId}>Search resources</label>
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try “testing”, “parking” or “career”"
          autoComplete="off"
        />
        <p role="status" aria-live="polite">
          {q ? `${shown.length} of ${resources.length} resources` : ""}
        </p>
        {!q && (
          <nav aria-label="Resource categories">
            <ul>
              {categories.map((c) => (
                <li key={c}>
                  <a href={`#${slug(c)}`}>{c}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      {categories.map((c) => {
        const list = shown.filter((r) => r.category === c);
        if (!list.length) return null;
        return (
          <section key={c} id={slug(c)} className="res-group" aria-labelledby={`${slug(c)}-h`}>
            <h2 id={`${slug(c)}-h`}>{c}</h2>
            <ul>
              {list.map((r) => (
                <li key={r.url + r.name}>
                  <a href={r.url}>
                    <span className="res-name">
                      {r.name}
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                    <span className="res-summary">{r.summary}</span>
                    <span className="res-host">{new URL(r.url).hostname.replace(/^www\./, "")}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {q && !shown.length && (
        <p className="res-empty">
          Nothing matches “{query}”. Try a shorter word, or{" "}
          <a href="https://ssd.umich.edu/">contact Services for Students with Disabilities</a>.
        </p>
      )}
      <Feedback />
      <p className="res-note">
        UBLDA is a student club, not a university office. For accommodations,
        start with Services for Students with Disabilities.
      </p>
    </div>
  );
}

const topics = ["This website", "An event", "The club", "Accessibility", "Something else"];

// Anonymous feedback. Posts straight to a Google Form that collects no
// sign-in, email or name; the page adds nothing that identifies the sender.
function Feedback() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const id = useId();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") ?? "").trim();
    if (!message) return;
    if (!FEEDBACK_FORM.action) {
      setState("error");
      return;
    }
    setState("sending");
    const body = new URLSearchParams();
    body.set(FEEDBACK_FORM.topic, String(data.get("topic") ?? ""));
    body.set(FEEDBACK_FORM.message, message);
    try {
      await fetch(FEEDBACK_FORM.action, { method: "POST", mode: "no-cors", body });
      setState("sent");
      form.reset();
    } catch {
      setState("error");
    }
  };
  return (
    <section className="res-feedback" aria-labelledby={`${id}-h`} id="feedback">
      <h2 id={`${id}-h`}>Tell us anything</h2>
      <form onSubmit={submit}>
        <p className="res-anon">
          We want UBLDA to be a welcoming and valuable community for everyone, and
          your feedback helps us get there. Responses are anonymous, so please share openly.
        </p>
        <fieldset>
          <legend>What is this about?</legend>
          <div className="res-topics">
            {topics.map((t, i) => (
              <label key={t}>
                <input type="radio" name="topic" value={t} defaultChecked={i === 0} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor={`${id}-m`}>Your feedback</label>
        <textarea id={`${id}-m`} name="message" rows={6} required maxLength={4000} />
        <button type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending" : "Send anonymously"}
        </button>
        <p role="status" aria-live="polite" className="res-status">
          {state === "sent" && "Thank you. The board reads every response."}
          {state === "error" &&
            (FEEDBACK_FORM.action
              ? "That didn’t send. Please try again in a moment."
              : "The feedback form isn’t connected yet.")}
        </p>
      </form>
    </section>
  );
}
