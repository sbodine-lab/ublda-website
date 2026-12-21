import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "./Editions";
import { resources } from "./resourceList";
import { matcher, readParams, writeParams } from "./search";
import { FEEDBACK_FORM } from "../../lib/forms";
import "./resources.css";

// A plain, searchable guide to University of Michigan disability and
// accessibility resources. Each entry was checked against the office's own page.
// What a student is trying to do, as a shortcut past the office names.
const needs: [string, string][] = [
  ["start", "I’m new to this"],
  ["urgent", "I need help now"],
  ["injury", "Injury or sudden illness"],
  ["barrier", "Something is blocking me"],
  ["money", "Money"],
  ["career", "Jobs and internships"],
  ["exams", "Exams"],
];

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function Resources() {
  const [query, setQuery] = useState(() => readParams().get("q") ?? "");
  const [need, setNeed] = useState(() => readParams().get("need") ?? "");
  const input = useRef<HTMLInputElement>(null);
  // The address bar carries the search, so a narrowed list can be shared.
  useEffect(() => writeParams({ q: query.trim(), need }), [query, need]);
  // Press / to jump to search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const searchId = useId();
  const categories = useMemo(
    () => [...new Set(resources.map((r) => r.category))],
    [],
  );
  const q = query.trim().toLowerCase();
  const match = useMemo(() => matcher(query), [query]);
  const shown = resources.filter(
    (r) =>
      (!need || r.needs.includes(need)) &&
      (!match || match(`${r.name} ${r.summary} ${r.category} ${new URL(r.url).hostname}`)),
  );
  const narrowed = Boolean(q || need);
  return (
    <div className="resources">
      <PageHeading>Disability resources at U-M</PageHeading>
      <div className="res-tools">
        <label htmlFor={searchId}>Search resources</label>
        <input
          id={searchId}
          ref={input}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: extra time, crutches, ADHD"
          autoComplete="off"
        />
        <p role="status" aria-live="polite">
          {narrowed ? `${shown.length} of ${resources.length} resources` : ""}
        </p>
        <div className="res-needs" role="group" aria-label="What do you need?">
          {needs.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={need === id} onClick={() => setNeed(need === id ? "" : id)}>
              {label}
            </button>
          ))}
        </div>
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
                    {narrowed && <span className="res-summary">{r.summary}</span>}
                    <span className="res-host">{new URL(r.url).hostname.replace(/^www\./, "")}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {narrowed && !shown.length && (
        <div className="res-empty" role="status">
          <p>Nothing matches. Try one of these:</p>
          <p className="res-needs">
            {["extra time", "note-taking", "therapy", "parking", "scholarships"].map((t) => (
              <button key={t} type="button" onClick={() => { setNeed(""); setQuery(t); }}>
                {t}
              </button>
            ))}
          </p>
          <p>
            Or <a href="https://studentaccessibility.umich.edu/ssd">ask Services for Students with Disabilities</a>.
          </p>
        </div>
      )}
      <Feedback />
    </div>
  );
}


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
      <h2 id={`${id}-h`} className="sr-only">Share feedback</h2>
      <form onSubmit={submit}>
        <p className="res-anon">
          Tell the board what to fix or do next. Responses are anonymous.
        </p>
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
