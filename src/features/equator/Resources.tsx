import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Search, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { PageHeading } from "./PageHeading";
import { resources } from "./resourceList";
import { alongside, alsoFor, ask, COMMON, CRISIS, entryKey, guides, planFor, type Entry } from "./resourceGuides";
import { Actions, GuideCard, GuideList, More, NeedList, OfficeCard, Urgent } from "./ResourceCards";
import { Feedback } from "./ResourceFeedback";
import { PlanCard } from "./ResourcePlan";
import { Speak } from "./Speak";
import { NEEDS, title, type Saved } from "./resourceView";
import { useDay } from "./useDay";
import { thisWeeksPicks } from "./didYouKnow";
import { readHash, readParams } from "./search";
import "./resources.css";
import "./didYouKnow.css";

// One search box over our own guides and the U-M directory. Nothing here is
// generated: every answer is a guide or an office written in the data files.
// What someone types can say a lot about their health, so it stays out of the
// address bar, the browser's history list and every request. It lives in the
// history entry's own state, which is enough for back, forward and reload.
const readSaved = (): Saved => {
  const p = readParams();
  // Links shared before this change still carry ?q= and ?need=.
  return (history.state?.usr as Saved | null) ?? { q: p.get("q") ?? "", need: p.get("need") ?? "" };
};

// The two emails that used to live here, and the guides that replace them.
const MOVED: Record<string, string> = { "professor-letter": "letter-ignored", "recruiter-interview": "tell-a-recruiter" };

/** Letters the box holds. Enough for the longest recording Speak allows. */
const LONGEST = 800;

/** What was typed, short enough to repeat in a heading. */
const quoted = (q: string) => `“${q.length > 60 ? `${q.slice(0, 59).trimEnd()}…` : q}”`;
const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const listed = resources.filter((r) => !r.searchOnly);
const categories = [...new Set(listed.map((r) => r.category))];
const common = COMMON.flatMap((id) => guides.filter((g) => g.id === id));
const others = guides.filter((g) => !COMMON.includes(g.id) && g.id !== CRISIS);
const knownNeed = (need: string | null) => (need && Object.hasOwn(NEEDS, need) ? need : "");

const describe = (best: Entry | null, more: number, exact: boolean) =>
  best ? `${exact ? "Best match" : "Closest match"}: ${title(best)}. ${more} more below.` : "Nothing found.";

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
  useDay();
  const { picks: [lead], since } = thisWeeksPicks();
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

  // Kept with the page, so coming back from a guide finds the list still open.
  const unfold = (more: boolean) => {
    if (more === Boolean(saved.more)) return;
    const next = { ...saved, more };
    setSaved(next);
    try {
      history.replaceState({ ...history.state, usr: next }, "");
    } catch {
      // Safari and Firefox refuse after a burst of changes. The list still opens.
    }
  };

  // The box grows with the sentence, so all of it stays readable. On a phone a
  // long one gets the whole width, with the buttons under it.
  useLayoutEffect(() => {
    const box = input.current;
    if (!box) return;
    const fit = () => {
      const field = box.parentElement!;
      box.style.height = "auto";
      field.removeAttribute("data-long");
      field.toggleAttribute("data-long", box.scrollHeight > 4.5 * parseFloat(getComputedStyle(box).lineHeight));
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
          <label htmlFor={fieldId}>What do you need help with?</label>
          <Speak
            onText={(said) => {
              search(said.slice(0, LONGEST), "");
              showAnswer();
            }}
          >
            {(mic) => (
              <div className="res-field">
                <textarea
                  id={fieldId}
                  placeholder="Try “extra time”"
                  ref={input}
                  rows={1}
                  maxLength={LONGEST}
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
                {mic}
                <button type="submit" className="res-go" aria-label="Search">
                  <Search aria-hidden="true" />
                </button>
              </div>
            )}
          </Speak>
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
                <Actions list={[{ label: "SSD", phone: "734-763-3000" }, { label: "SSD", email: "SSDOffice@umich.edu" }, { label: "SSD website", url: "https://studentaccessibility.umich.edu/ssd" }]} />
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
              <details className="res-fold" open={saved.more} onToggle={(e) => unfold(e.currentTarget.open)}>
                <summary>More situations<Plus aria-hidden="true" /></summary>
                <GuideList list={others} />
              </details>
            </div>
          </section>
          <Link className="dyk-link" to="/resources/did-you-know">
            <span>Did you know?<small>Week of {since}</small></span>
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
