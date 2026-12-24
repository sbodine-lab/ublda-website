import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, CalendarPlus } from "lucide-react";
import { useMotionPaused } from "./motionPreference";
import { Agenda, AtMichigan, Deadlines, Employers, FieldIndex, FullIndex, Mosaic, Sums } from "./OpportunityCatalog";
import {
  byDate, calendarDates, eventDates, forDisabled, forEveryone, forMoney, nextDate, notOpen, opportunities, passed, whenLabel, whoLabel, type Opportunity,
} from "./opportunityList";
import { Mark } from "./OpportunityLogo";
import type { Featured } from "./opportunityPicks";
import { download, nearing, type View } from "./opportunityView";
import { matcher, norm, searchable, type Searchable } from "./search";

const texts = new Map<Opportunity, { title: Searchable; all: Searchable }>();
/** The words a listing can be found by, worked out at the first search. */
function wordsOf(o: Opportunity) {
  let words = texts.get(o);
  if (!words) {
    const title = [o.name, o.org, o.hook, o.type].filter(Boolean).join(" ");
    words = {
      title: searchable(title),
      all: searchable([title, o.summary, o.writeup, o.get, o.who, ...o.fields, o.note, o.tags, o.pay, o.place, o.only, o.when].filter(Boolean).join(" ")),
    };
    texts.set(o, words);
  }
  return words;
}

/** Cards carry the first clause of the date line; the write-up has all of it. */
function cardDate(o: Opportunity) {
  if (passed(o)) return whenLabel(o);
  if (o.starts && o.place) return `${eventDates(o)}, ${o.place}`;
  const first = whenLabel(o).split(/[.;]\s| · /)[0].replace(/, (?!\d{4}\b).*$/, "");
  return first === "Open now" ? nextDate(o) || first : first;
}

function SaveButton({ o, saved, onToggle }: { o: Opportunity; saved: boolean; onToggle: (id: string) => void }) {
  return (
    <button type="button" className="opps-save" aria-pressed={saved} aria-label={`Save ${o.name}`} onClick={() => onToggle(o.id)}>
      <Bookmark aria-hidden="true" />
    </button>
  );
}

/** What fits the search and filters, or the opening catalog. Kept apart from the
    search box so a letter never waits for a hundred cards. */
export const Found = memo(function Found({
  q, field, type, who, michigan, open, paid, browsing, shortlist, saved, results, turn, featured, onTurn, show, go, clear, onToggle,
}: View & {
  browsing: boolean;
  shortlist: string[] | null;
  saved: string[];
  results: React.RefObject<HTMLDivElement | null>;
  turn: number;
  featured: Featured;
  onTurn: () => void;
  show: (o: Opportunity) => void;
  go: (part: Partial<View>) => void;
  clear: () => void;
  onToggle: (id: string) => void;
}) {
  const match = useMemo(() => matcher(q), [q]);
  const matches = (o: Opportunity) =>
    (!shortlist || shortlist.includes(o.id) || saved.includes(o.id)) &&
    (!type || o.type === type) &&
    (!michigan || o.michigan) &&
    (!open || !notOpen(o)) &&
    (!paid || forMoney(o)) &&
    (!who || (who === "everyone" ? forEveryone(o) : forDisabled(o))) &&
    (!match || match(wordsOf(o).all));
  // Listings named for what was typed come before ones that only mention it.
  const phrase = norm(q);
  const named = (o: Opportunity) => {
    if (!match) return 0;
    const { title } = wordsOf(o);
    return title.text.includes(phrase) ? 0 : match(title) ? 1 : 2;
  };
  const soonest = byDate();
  const fits = browsing ? [] : opportunities.filter(matches).sort((a, b) => named(a) - named(b) || soonest(a, b));
  const found = field ? fits.filter((o) => o.fields.includes(field)) : fits;
  const focused = found.filter((o) => !o.general);
  const general = found.filter((o) => o.general);
  // Most scholarships take any major, so a field also shows what is open to all.
  const anyField = field ? fits.filter((o) => o.fields.length === 0) : [];
  const none = !browsing && found.length + anyField.length === 0;
  const counted = `${found.length ? `${found.length} result${found.length === 1 ? "" : "s"}` : "No matches"}${field ? ` in ${field}` : ""}`;
  const datedSaves = shortlist ? [...found, ...anyField].filter((o) => saved.includes(o.id) && calendarDates(o).length > 0) : [];
  const openField = (e: React.MouseEvent, f: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go({ field: f });
  };

  const card = (o: Opportunity) => (
    <li key={o.id} className="opps-item">
      <button type="button" className={notOpen(o) ? "opps-card is-later" : "opps-card"} onClick={() => show(o)}>
        <Mark o={o} />
        <span className="opps-name">{o.name}</span>
        {(o.hook || o.get) && <span className="opps-get">{o.hook || o.get}</span>}
        {o.pay?.includes("$") && !o.hook?.includes("$") && <span className="opps-pay">{o.pay}</span>}
        <span className="opps-when">{cardDate(o)}</span>
        {nearing(o) && <span className="opps-left">{nearing(o)}</span>}
        <span className="opps-who">{whoLabel(o)}</span>
      </button>
      <SaveButton o={o} saved={saved.includes(o.id)} onToggle={onToggle} />
    </li>
  );

  return (
    <>
      <div className="opps-status">
        <p role="status">{browsing ? "" : none ? <span className="sr-only">No matches</span> : counted}</p>
        {!browsing && !none && (
          <>
            {datedSaves.length > 0 && (
              <button type="button" onClick={() => download(datedSaves, "ublda-saved-dates")}>
                <CalendarPlus aria-hidden="true" /> Add saved dates to calendar
              </button>
            )}
            <button type="button" onClick={clear}>Clear filters</button>
          </>
        )}
      </div>
      {browsing ? (
        <div className="opps-catalog">
          <Mosaic show={show} tiles={featured.tiles} onTurn={onTurn} />
          <FieldIndex href={(f) => `/opportunities?field=${encodeURIComponent(f)}`} open={openField} />
          <Deadlines show={show} />
          <AtMichigan show={show} turn={turn} all={() => go({ michigan: true })} />
          <Sums show={show} turn={turn} all={(w) => go(w === "everyone" ? { paid: true, who: w } : { type: "Scholarships and grants", who: w })} />
          <Agenda show={show} lead={featured.lead} all={() => go({ type: "Events" })} />
          <Employers show={show} turn={turn} all={() => go({ who: "disability" })} />
          <FullIndex order={byDate()} show={show} all={(t) => go({ type: t })} />
        </div>
      ) : (
        <div ref={results}>
          {focused.length > 0 && <Shelf title="Disability and accessibility" wrap named>{focused.map(card)}</Shelf>}
          {general.length > 0 && <Shelf title={field ? `More in ${field.toLowerCase().replace(/\bhr\b/, "HR")}` : "General business"} wrap named>{general.map(card)}</Shelf>}
          {anyField.length > 0 && <Shelf key={`${field}${type}`} title="Open to any field">{anyField.map(card)}</Shelf>}
        </div>
      )}
      {none && (
        <div className="opps-empty">
          <h2>{shortlist && saved.length === 0 ? "Nothing saved yet" : "No matches"}</h2>
          <p>
            {shortlist && saved.length === 0
              ? "Press the bookmark on any card to keep it here."
              : `Nothing${q ? ` for “${q}”` : ""}${shortlist ? " in your saved list" : ""}${field ? ` in ${field}` : ""}${type ? ` under ${type}` : ""}${michigan ? " at Michigan" : ""}${paid ? " with pay or funding" : ""}${who === "everyone" ? " without a disability requirement" : who ? " for people with disabilities" : ""}${open ? " is open now" : ""}.`}
          </p>
          <button type="button" className="opps-more" onClick={clear}>
            {shortlist && saved.length === 0 ? "Show all opportunities" : "Clear filters"}
          </button>
        </div>
      )}
    </>
  );
});

function Shelf({
  title,
  wrap = false,
  named = false,
  children,
}: {
  title: string;
  wrap?: boolean;
  /** Show the heading above a wrapped grid. */
  named?: boolean;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLUListElement>(null);
  const paused = useMotionPaused();
  const id = useId();
  const [at, setAt] = useState({ start: true, end: false });
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const check = () => {
      const start = el.scrollLeft < 8;
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
      setAt((was) => (was.start === start && was.end === end ? was : { start, end }));
    };
    const ro = new ResizeObserver(check);
    ro.observe(el);
    el.addEventListener("scroll", check, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", check);
    };
  }, []);
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: paused ? "auto" : "smooth" });
  };
  return (
    <section
      className={"opps-row" + (wrap ? " is-wrap" : "") + (named ? " is-named" : "")}
      aria-labelledby={`${id}-h`}
    >
      <div className="opps-row-head">
        <h2 id={`${id}-h`} tabIndex={-1} className={wrap && !named ? "sr-only" : undefined}>{title}</h2>
        {!wrap && !(at.start && at.end) && (
          <div className="opps-arrows">
            <button type="button" onClick={() => scroll(-1)} aria-disabled={at.start} aria-label={`Previous in ${title}`}>
              <ArrowLeft aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scroll(1)} aria-disabled={at.end} aria-label={`Next in ${title}`}>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <ul ref={track} className="opps-track">
        {children}
      </ul>
    </section>
  );
}
