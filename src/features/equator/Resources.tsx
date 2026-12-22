import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus, Search, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { PageHeading } from "./Editions";
import { resources, type Resource } from "./resourceList";
import { alsoFor, ask, COMMON, CRISIS, entryKey, guides, type Contact, type Entry, type Guide } from "./resourceGuides";
import { readParams } from "./search";
import { FEEDBACK_FORM } from "../../lib/forms";
import "./resources.css";

// One search box over our own guides and the U-M directory. Nothing here is
// generated: every answer is a guide or an office written in the data files.
const EXAMPLES = ["I need extra time on exams", "Captions for class", "Where can I park?", "Scholarships"];

// Filters that older shared links carry as ?need=.
const NEEDS: Record<string, string> = {
  start: "New to this",
  urgent: "Help now",
  injury: "Injury or sudden illness",
  barrier: "Something is blocking me",
  money: "Money",
  career: "Jobs and internships",
  exams: "Exams",
  campus: "Housing and events",
};

// The two emails that used to live here, and the guides that replace them.
const MOVED: Record<string, string> = { "professor-letter": "letter-ignored", "recruiter-interview": "tell-a-recruiter" };

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const categories = [...new Set(resources.map((r) => r.category))];
const common = COMMON.flatMap((id) => guides.filter((g) => g.id === id));
const others = guides.filter((g) => !COMMON.includes(g.id) && g.id !== CRISIS);
const knownNeed = (need: string | null) => (need && need in NEEDS ? need : "");

export function Resources() {
  const { hash, key } = useLocation();
  const [query, setQuery] = useState(() => readParams().get("q") ?? "");
  const [need, setNeed] = useState(() => knownNeed(readParams().get("need")));
  // Back and forward bring the search back with the page.
  const [visit, setVisit] = useState(key);
  const [closed, setClosed] = useState("");
  if (visit !== key) {
    setVisit(key);
    setQuery(readParams().get("q") ?? "");
    setNeed(knownNeed(readParams().get("need")));
  }
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const fieldId = useId();

  const target = decodeHash(hash);
  const open = closed === key ? undefined : guides.find((g) => g.id === (MOVED[target] ?? target));
  const q = query.trim();
  const searching = q.length > 1 || Boolean(need);
  const answer = useMemo(() => (q.length > 1 ? ask(q, need) : null), [q, need]);

  // Typing replaces the address in place, so a search can be shared and the
  // page never jumps. It also closes a guide that a link had opened.
  const search = (next: string, nextNeed = need) => {
    setQuery(next);
    setNeed(nextNeed);
    if (open) setClosed(key);
    const p = new URLSearchParams();
    if (next.trim()) p.set("q", next.trim());
    if (nextNeed) p.set("need", nextNeed);
    const s = p.toString();
    history.replaceState(history.state, "", location.pathname + (s ? `?${s}` : ""));
  };
  const clear = () => {
    search("", "");
    input.current?.focus();
  };

  // Moving to the answer also puts the phone keyboard away.
  const showAnswer = () =>
    requestAnimationFrame(() => results.current?.querySelector<HTMLElement>("h2")?.focus());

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

  // Say what came up once typing pauses.
  const [status, setStatus] = useState("");
  const said = open || !answer ? "" : describe(answer.best, answer.more.length, answer.exact);
  useEffect(() => {
    const t = setTimeout(() => setStatus(said), 600);
    return () => clearTimeout(t);
  }, [said]);

  const back = q || need ? `?${new URLSearchParams({ ...(q && { q }), ...(need && { need }) })}` : "";

  return (
    <div className="resources">
      <div className="res-hero">
        <PageHeading>Disability resources at U-M</PageHeading>
        <form
          role="search"
          className="res-search"
          onSubmit={(e) => {
            e.preventDefault();
            if (!searching) return input.current?.focus();
            if (open) setClosed(key);
            showAnswer();
          }}
        >
          <label htmlFor={fieldId}>What do you need help with?</label>
          <div className="res-field">
            <input
              id={fieldId}
              ref={input}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => search(e.target.value)}
              autoComplete="off"
              spellCheck
            />
            {query && (
              <button type="button" className="res-clear" onClick={clear} aria-label="Clear search">
                <X aria-hidden="true" />
              </button>
            )}
            <button type="submit" className="res-go" aria-label="Search">
              <Search aria-hidden="true" />
            </button>
          </div>
          <p role="status" className="sr-only">{status}</p>
        </form>
        {!searching && !open && (
          <ul className="res-examples" aria-label="Example searches">
            {EXAMPLES.map((t) => (
              <li key={t}>
                <button type="button" onClick={() => { search(t); showAnswer(); }}>{t}</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {open ? (
        <div className="res-results">
          <Link className="res-back" to={`/resources${back}`}>
            <ArrowLeft aria-hidden="true" />
            {back ? "Back to results" : "All resources"}
          </Link>
          {/* An old link may carry a retired id, so it stays on the page. */}
          <div id={target !== open.id ? target : undefined}>
            <GuideCard guide={open} />
          </div>
          <More entries={alsoFor(open)} search={back} />
        </div>
      ) : searching ? (
        <div className="res-results" ref={results}>
          {need && (
            <button type="button" className="res-filter" onClick={() => search(query, "")}>
              {NEEDS[need]}
              <X aria-hidden="true" />
              <span className="sr-only">Remove filter</span>
            </button>
          )}
          {!answer ? (
            <NeedList need={need} />
          ) : answer.best ? (
            <>
              {!answer.exact && <p className="res-miss">Nothing here matches “{q}” exactly. This is the closest.</p>}
              {answer.best.kind === "guide"
                ? <GuideCard key={entryKey(answer.best)} guide={answer.best.guide} />
                : <OfficeCard key={entryKey(answer.best)} resource={answer.best.resource} />}
              <More entries={answer.more} search={back} />
            </>
          ) : (
            <div className="res-card is-office">
              <div>
                <h2 tabIndex={-1}>Nothing found for “{q}”</h2>
                <p className="res-lead">Ask Services for Students with Disabilities (SSD).</p>
                <Actions list={[{ label: "SSD", phone: "734-763-3000" }, { label: "SSD website", url: "https://studentaccessibility.umich.edu/ssd" }]} />
              </div>
            </div>
          )}
        </div>
      ) : null}

      {!searching && !open && (
        <>
          <section className="res-group" id="answers" aria-labelledby="answers-h">
            <h2 id="answers-h">Common situations</h2>
            <div>
              <GuideList list={common} />
              <details className="res-fold">
                <summary>More situations<Plus aria-hidden="true" /></summary>
                <GuideList list={others} />
              </details>
            </div>
          </section>
          <section className="res-group" id="directory" aria-labelledby="directory-h">
            <h2 id="directory-h">All resources</h2>
            <div>
              {categories.map((c) => (
                <details key={`${c}${target === slug(c) ? key : ""}`} id={slug(c)} className="res-fold" open={target === slug(c) || undefined}>
                  <summary><h3>{c}</h3><Plus aria-hidden="true" /></summary>
                  <ul className="res-names">
                    {resources.filter((r) => r.category === c).map((r) => (
                      <li key={r.name}><a href={r.url}>{r.name}</a></li>
                    ))}
                  </ul>
                </details>
              ))}
              <Feedback key={target === "feedback" ? key : "feedback"} open={target === "feedback"} />
            </div>
          </section>
        </>
      )}

      {!(answer?.best?.kind === "guide" && answer.best.guide.id === CRISIS) && open?.id !== CRISIS && <Urgent />}
    </div>
  );
}

function decodeHash(hash: string) {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return "";
  }
}

const title = (e: Entry) => (e.kind === "guide" ? e.guide.title : e.resource.name);
const describe = (best: Entry | null, more: number, exact: boolean) =>
  best ? `${exact ? "Best match" : "Closest match"}: ${title(best)}. ${more} more below.` : "Nothing found.";

const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, "")}`;

function Reach({ to }: { to: Contact }) {
  if (to.phone)
    return (
      <a href={tel(to.phone)}>
        Call {to.label} {to.phone !== to.label && !to.label.endsWith(to.phone) && <span className="res-num">{to.phone}</span>}
      </a>
    );
  if (to.email) return <a href={`mailto:${to.email}`}>Email {to.label}</a>;
  return <a href={to.url}>{to.label}</a>;
}

function Actions({ list }: { list: Contact[] }) {
  return (
    <div className="res-actions">
      {list.map((a) => <Reach key={a.label} to={a} />)}
    </div>
  );
}

const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

function GuideCard({ guide }: { guide: Guide }) {
  return (
    <article className="res-card" id={guide.id}>
      <div>
        <h2 tabIndex={-1}>{guide.title}</h2>
        <p className="res-lead">{guide.answer}</p>
        <Actions list={guide.actions} />
      </div>
      <div className="res-steps">
        {guide.note && <p className="res-note">{guide.note}</p>}
        <ul>
          {guide.steps.map((s) => (
            <li key={s.text}>
              {s.text}
              {s.links && <span>{s.links.map((l) => <Reach key={l.label} to={l} />)}</span>}
            </li>
          ))}
        </ul>
        <p className="res-checked">Checked {day(guide.checked)}</p>
      </div>
    </article>
  );
}

function OfficeCard({ resource: r }: { resource: Resource }) {
  return (
    <article className="res-card is-office">
      <div>
        <h2 tabIndex={-1}>{r.name}</h2>
        <p className="res-lead">{r.summary}</p>
        {r.where && <p>{r.where}</p>}
        <Actions list={[{ label: "Visit the website", url: r.url }, ...(r.phone ? [{ label: "", phone: r.phone }] : [])]} />
      </div>
    </article>
  );
}

function Row({ entry, search }: { entry: Entry; search: string }) {
  if (entry.kind === "guide")
    return (
      <li>
        <Link to={`/resources${search}#${entry.guide.id}`}>
          <span className="res-name">{entry.guide.title}<ArrowRight aria-hidden="true" /></span>
          <span className="res-summary">{entry.guide.answer}</span>
        </Link>
      </li>
    );
  const r = entry.resource;
  return (
    <li>
      <a href={r.url}>
        <span className="res-name">{r.name}<ArrowUpRight aria-hidden="true" /></span>
        <span className="res-summary">{r.summary}</span>
      </a>
      {r.phone && <a className="res-phone" href={tel(r.phone)} aria-label={`Call ${r.name}, ${r.phone}`}>{r.phone}</a>}
    </li>
  );
}

function More({ entries, search }: { entries: Entry[]; search: string }) {
  if (!entries.length) return null;
  return (
    <section className="res-more" aria-label="More that may help">
      <h3>Also useful</h3>
      <ul className="res-rows">{entries.map((e) => <Row key={entryKey(e)} entry={e} search={search} />)}</ul>
    </section>
  );
}

/** What an old ?need= link opens: that topic's guides, then its offices. */
function NeedList({ need }: { need: string }) {
  const entries: Entry[] = [
    ...guides.filter((g) => g.need === need).map((guide) => ({ kind: "guide", guide }) as Entry),
    ...resources.filter((r) => r.needs.includes(need)).map((resource) => ({ kind: "resource", resource }) as Entry),
  ];
  return (
    <section className="res-more">
      <h2 tabIndex={-1} className="sr-only">{NEEDS[need]}</h2>
      <ul className="res-rows">{entries.map((e) => <Row key={entryKey(e)} entry={e} search={`?need=${need}`} />)}</ul>
    </section>
  );
}

function GuideList({ list }: { list: Guide[] }) {
  return (
    <ul className="res-asks">
      {list.map((g) => (
        <li key={g.id}>
          <Link to={`/resources#${g.id}`}>{g.title}<ArrowRight aria-hidden="true" /></Link>
        </li>
      ))}
    </ul>
  );
}

function Urgent() {
  return (
    <section className="res-group res-urgent" aria-labelledby="urgent-h">
      <h2 id="urgent-h">Urgent help</h2>
      <div>
      <ul>
        <li><a href="tel:911">911</a><span>If anyone is in danger</span></li>
        <li><a href="tel:7347648312">734-764-8312</a><span>CAPS, day or night. Press 0</span></li>
        <li><a href="tel:988">988</a><span>Crisis line. Call or text</span></li>
      </ul>
      <Link to={`/resources#${CRISIS}`}>More urgent help<ArrowRight aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

// Anonymous feedback. Posts straight to a Google Form that collects no
// sign-in, email or name; the page adds nothing that identifies the sender.
function Feedback({ open }: { open: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const id = useId();
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const message = String(new FormData(form).get("message") ?? "").trim();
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
    <details className="res-fold res-feedback" id="feedback" open={open || undefined}>
      <summary><h3>Share anonymous feedback</h3><Plus aria-hidden="true" /></summary>
      <form onSubmit={submit}>
        <label htmlFor={`${id}-m`}>What should the club fix or do next?</label>
        <textarea id={`${id}-m`} name="message" rows={5} required maxLength={4000} />
        <button type="submit" disabled={state === "sending"}>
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
