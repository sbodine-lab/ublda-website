import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Plus, Search, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { daysUntil } from "./calendarDay";
import { PageHeading } from "./Editions";
import { resources, type Resource } from "./resourceList";
import { alongside, alsoFor, ask, COMMON, CRISIS, entryKey, guides, planFor, SSD_FORM, type Contact, type Entry, type Guide } from "./resourceGuides";
import { thisWeeksPicks } from "./didYouKnow";
import { readHash, readParams } from "./search";
import { FEEDBACK_FORM } from "../../lib/forms";
import "./resources.css";
import "./didYouKnow.css";

// One search box over our own guides and the U-M directory. Nothing here is
// generated: every answer is a guide or an office written in the data files.
// What someone types can say a lot about their health, so it stays out of the
// address bar, the browser's history list and every request. It lives in the
// history entry's own state, which is enough for back, forward and reload.
type Saved = { q?: string; need?: string; added?: string[]; removed?: string[] };
const readSaved = (): Saved => {
  const p = readParams();
  // Links shared before this change still carry ?q= and ?need=.
  return (history.state?.usr as Saved | null) ?? { q: p.get("q") ?? "", need: p.get("need") ?? "" };
};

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

/** What was typed, short enough to repeat in a heading. */
const quoted = (q: string) => `“${q.length > 60 ? `${q.slice(0, 59).trimEnd()}…` : q}”`;
const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const listed = resources.filter((r) => !r.searchOnly);
const categories = [...new Set(listed.map((r) => r.category))];
const common = COMMON.flatMap((id) => guides.filter((g) => g.id === id));
const others = guides.filter((g) => !COMMON.includes(g.id) && g.id !== CRISIS);
const knownNeed = (need: string | null) => (need && need in NEEDS ? need : "");

export function Resources() {
  const { hash, key } = useLocation();
  const [saved, setSaved] = useState(readSaved);
  // Back and forward bring the search back with the page.
  const [visit, setVisit] = useState(key);
  const [closed, setClosed] = useState("");
  if (visit !== key) {
    setVisit(key);
    setSaved(readSaved());
  }
  const query = saved.q ?? "";
  const need = knownNeed(saved.need ?? null);
  const [lead] = useState(() => thisWeeksPicks().picks[0]);
  const input = useRef<HTMLTextAreaElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const fieldId = useId();

  const target = readHash(hash);
  const open = closed === key ? undefined : guides.find((g) => g.id === (MOVED[target] ?? target));
  const q = query.trim();
  const searching = q.length > 1 || Boolean(need);
  const answer = useMemo(() => (q.length > 1 ? ask(q, need) : null), [q, need]);
  const plan = useMemo(() => (q.length > 1 && !need ? planFor(q) : { steps: [], missed: [] }), [q, need]);

  // One need gets its answer. Two or more, typed or added below, get a plan.
  const crisis = answer?.best?.kind === "guide" && answer.best.guide.id === CRISIS;
  const heard = plan.steps.length ? plan.steps : answer?.best ? [answer.best] : [];
  const extra = (saved.added ?? []).flatMap((id) => guides.filter((g) => g.id === id)).map((guide) => ({ kind: "guide", guide }) as Entry);
  const steps = [...heard, ...extra.filter((e) => !heard.some((h) => entryKey(h) === entryKey(e)))]
    .filter((e) => !saved.removed?.includes(entryKey(e)));
  const planned = steps.length > 1;
  const best = steps[0];
  // A weak match may have missed something serious, so urgent help moves up.
  const unsure = Boolean(answer) && !open && !planned && !answer!.exact;
  const offers = crisis || !answer || !steps.length ? [] : alongside(steps);

  const save = (next: Saved) => {
    setSaved(next);
    if (open) setClosed(key);
    try {
      history.replaceState({ ...history.state, usr: next }, "", location.pathname);
    } catch {
      // Safari and Firefox refuse after a burst of typing. The next change tries again.
    }
  };
  const search = (next: string, nextNeed = need) => save({ q: next, need: nextNeed });
  const clear = () => {
    search("", "");
    input.current?.focus();
  };

  // Moving to the answer also puts the phone keyboard away.
  const showAnswer = () =>
    requestAnimationFrame(() => results.current?.querySelector<HTMLElement>("h2")?.focus());

  const add = (id: string) => {
    save({ ...saved, added: [...(saved.added ?? []).filter((a) => a !== id), id], removed: saved.removed?.filter((r) => r !== id) });
    requestAnimationFrame(() => document.getElementById(`step-${id}`)?.focus());
  };
  const remove = (e: Entry) => {
    const id = entryKey(e);
    save({ ...saved, added: saved.added?.filter((a) => a !== id), removed: [...(saved.removed ?? []), id] });
    showAnswer();
  };

  // The box grows with the sentence, so all of it stays readable.
  useLayoutEffect(() => {
    const box = input.current;
    if (!box) return;
    const fit = () => {
      box.style.height = "auto";
      box.style.height = `${box.scrollHeight}px`;
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [query]);

  // Say what came up once typing pauses.
  const [status, setStatus] = useState("");
  const said = open || !answer ? ""
    : planned ? `${steps.length} steps. ${steps.map(title).join(". ")}.`
    : describe(best ?? null, answer.more.length, answer.exact);
  useEffect(() => {
    const t = setTimeout(() => setStatus(said), 600);
    return () => clearTimeout(t);
  }, [said]);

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
          <label htmlFor={fieldId}>What’s going on?</label>
          <div className="res-field">
            <textarea
              id={fieldId}
              ref={input}
              rows={1}
              maxLength={400}
              enterKeyHint="search"
              value={query}
              onChange={(e) => search(e.target.value.replace(/\n/g, " "))}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                } else if (e.key === "Escape" && query) clear();
              }}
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
      </div>

      {open ? (
        <div className="res-results">
          <Link className="res-back" to="/resources" state={searching ? saved : null}>
            <ArrowLeft aria-hidden="true" />
            {searching ? "Back to results" : "All resources"}
          </Link>
          {/* An old link may carry a retired id, so it stays on the page. */}
          <div id={target !== open.id ? target : undefined}>
            <GuideCard guide={open} />
          </div>
          <More entries={alsoFor(open)} state={saved} />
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
          ) : best ? (
            <>
              {planned ? (
                <PlanCard steps={steps} missed={plan.missed} onRemove={remove} />
              ) : (
                <>
                  {!answer.exact && entryKey(best) === entryKey(answer.best!) && <p className="res-miss">Nothing here matches {quoted(q)} exactly. This is the closest.</p>}
                  {best.kind === "guide"
                    ? <GuideCard key={entryKey(best)} guide={best.guide} />
                    : <OfficeCard key={entryKey(best)} resource={best.resource} />}
                  {unsure && <Urgent />}
                </>
              )}
              {offers.length > 0 && (
                <section className="res-offers" aria-labelledby="offers-h">
                  <h3 id="offers-h">Also happening? Add it</h3>
                  <ul>
                    {offers.map((g) => (
                      <li key={g.id}>
                        <button type="button" onClick={() => add(g.id)}>
                          <Plus aria-hidden="true" />
                          <span className="sr-only">Add </span>{g.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <More
                entries={answer.more.filter((e) => ![...steps, ...offers.map((guide) => ({ kind: "guide", guide }) as Entry)].some((s) => entryKey(s) === entryKey(e)))}
                state={saved}
              />
            </>
          ) : (
            <>
            <div className="res-card is-office">
              <div>
                <h2 tabIndex={-1}>Nothing found for {quoted(q)}</h2>
                <p className="res-lead">Ask Services for Students with Disabilities (SSD).</p>
                <Actions list={[{ label: "SSD", phone: "734-763-3000" }, { label: "SSD website", url: "https://studentaccessibility.umich.edu/ssd" }]} />
              </div>
            </div>
            <Urgent />
            </>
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
          <Link className="dyk-link" to="/resources/did-you-know">
            <span>Did you know?</span>
            <strong>{lead.fact}</strong>
            <ArrowRight aria-hidden="true" />
          </Link>
          <section className="res-group" id="directory" aria-labelledby="directory-h">
            <h2 id="directory-h">All resources</h2>
            <div>
              {categories.map((c) => (
                <details key={`${c}${target === slug(c) ? key : ""}`} id={slug(c)} className="res-fold" open={target === slug(c) || undefined}>
                  <summary><h3>{c}</h3><Plus aria-hidden="true" /></summary>
                  <ul className="res-names">
                    {listed.filter((r) => r.category === c).map((r) => (
                      <li key={r.name}><a href={r.url}>{r.name}</a></li>
                    ))}
                  </ul>
                </details>
              ))}
              <Link className="res-link" to="/community#clubs">Campus disability groups<ArrowRight aria-hidden="true" /></Link>
              <Feedback key={target === "feedback" ? key : "feedback"} open={target === "feedback"} />
            </div>
          </section>
        </>
      )}

      {!crisis && !unsure && open?.id !== CRISIS && <Urgent />}
    </div>
  );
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

const reach = (c: Contact) => `${c.label ? `${c.label} ` : ""}${c.phone ?? c.email ?? c.url ?? ""}`;
const officeActions = (r: Resource): Contact[] => [{ label: "Visit the website", url: r.url }, ...(r.phone ? [{ label: "", phone: r.phone }] : [])];
const answerOf = (e: Entry) => (e.kind === "guide" ? e.guide.answer : e.resource.summary);
const actionsOf = (e: Entry) => (e.kind === "guide" ? e.guide.actions : officeActions(e.resource));

const inWords = (n: number[]) => (n.length > 2 ? `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}` : n.join(" and "));

function PlanCard({ steps, missed, onRemove }: { steps: Entry[]; missed: string[]; onRemove: (e: Entry) => void }) {
  const [copied, setCopied] = useState("");
  const shared = steps.flatMap((e, i) => (actionsOf(e).some((a) => a.url === SSD_FORM) ? [i + 1] : []));
  const text = steps
    .map((e, i) => [`${i + 1}. ${title(e)}`, answerOf(e), ...actionsOf(e).map(reach), ...(e.kind === "guide" ? e.guide.steps.map((s) => `- ${s.text}${s.links ? ` (${s.links.map(reach).join(", ")})` : ""}`) : [])].join("\n"))
    .join("\n\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      setCopied("");
    }
  };
  const done = copied === text;
  return (
    <section className="res-plan" aria-labelledby="plan-h">
      <div className="res-plan-head">
        <h2 id="plan-h" tabIndex={-1}>Your {steps.length}-step plan</h2>
        <button type="button" onClick={copy}>
          {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span aria-live="polite">{done ? "Copied" : "Copy plan"}</span>
        </button>
      </div>
      {shared.length > 1 && <p className="res-shared">Steps {inWords(shared)} start with the same SSD form, so send it once.</p>}
      <ol>
        {steps.map((e) => (
          <li key={entryKey(e)}>
            <div className="res-step">
              <h3 id={`step-${entryKey(e)}`} tabIndex={-1}>{title(e)}</h3>
              <p>{answerOf(e)}</p>
              <Actions list={actionsOf(e)} />
              {e.kind === "guide" && (
                <details className="res-fold">
                  <summary>Next steps<Plus aria-hidden="true" /></summary>
                  <GuideSteps guide={e.guide} />
                </details>
              )}
            </div>
            <button type="button" className="res-remove" onClick={() => onRemove(e)} aria-label={`Remove ${title(e)}`}>
              <X aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      {missed.map((m) => (
        <p key={m} className="res-missed">
          No guide here covers “{m}”, so ask <a href="tel:7347633000">SSD at 734-763-3000</a> about it.
        </p>
      ))}
    </section>
  );
}

function GuideSteps({ guide }: { guide: Guide }) {
  return (
    <div className="res-steps">
      {guide.note && !(guide.noteUntil && daysUntil(guide.noteUntil) < 0) && <p className="res-note">{guide.note}</p>}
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
  );
}

function GuideCard({ guide }: { guide: Guide }) {
  return (
    <article className="res-card" id={guide.id}>
      <div>
        <h2 tabIndex={-1}>{guide.title}</h2>
        <p className="res-lead">{guide.answer}</p>
        <Actions list={guide.actions} />
      </div>
      <GuideSteps guide={guide} />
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
        <Actions list={officeActions(r)} />
      </div>
    </article>
  );
}

function Row({ entry, state }: { entry: Entry; state: Saved }) {
  if (entry.kind === "guide")
    return (
      <li>
        <Link to={`/resources#${entry.guide.id}`} state={state}>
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

function More({ entries, state }: { entries: Entry[]; state: Saved }) {
  if (!entries.length) return null;
  return (
    <section className="res-more" aria-label="More that may help">
      <h3>Also useful</h3>
      <ul className="res-rows">{entries.map((e) => <Row key={entryKey(e)} entry={e} state={state} />)}</ul>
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
      <ul className="res-rows">{entries.map((e) => <Row key={entryKey(e)} entry={e} state={{ need }} />)}</ul>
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
        <li><a href="tel:7347648312">734-764-8312</a><span>CAPS, day or night. Press{"\u00a0"}0</span></li>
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
