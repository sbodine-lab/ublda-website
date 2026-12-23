import { memo, useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, CalendarPlus, Check, Link2, Search, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { daysUntil } from "./calendarDay";
import { matcher, norm, readHash, readParams, searchable, writeParams } from "./search";
import {
  allOpportunities,
  byDate,
  calendarDates,
  calendarFile,
  countdown,
  dueBy,
  eventDates,
  fields,
  forDisabled,
  forEveryone,
  nextDate,
  notOpen,
  oldTypes,
  opportunities,
  passed,
  readSaved,
  shortDate,
  types,
  whenLabel,
  whoLabel,
  writeSaved,
  type Opportunity,
} from "./opportunityList";
import { PageHeading } from "./Editions";
import { Agenda, AtMichigan, Catalog, Deadlines, Employers, FieldIndex, FullIndex, Mosaic, PhotoCredits, Sums } from "./OpportunityCatalog";
import { Logo } from "./OpportunityLogo";
import { useMotionPaused } from "./motionPreference";
import "./opportunities.css";
import "./opportunityCatalog.css";

// The opening view is a catalog (OpportunityCatalog.tsx). Searching or picking a
// filter swaps it for a grid of cards. Every item opens our own short write-up
// with buttons out to the program.
type Who = "" | "everyone" | "disability";
const whoOptions: [Who, string][] = [
  ["", "All"],
  ["everyone", "No disability required"],
  ["disability", "For people with disabilities"],
];
const text = new Map(
  opportunities.map((o) => {
    const title = [o.name, o.org, o.hook, o.type].filter(Boolean).join(" ");
    return [o.id, {
      title: searchable(title),
      all: searchable([title, o.summary, o.writeup, o.get, o.who, ...o.fields, o.note, o.tags, o.pay, o.place, o.only].filter(Boolean).join(" ")),
    }];
  }),
);

/** What someone has asked to see. All of it is in the address, so a view can be shared. */
type View = { q: string; field: string; type: string; who: Who; michigan: boolean; open: boolean; paid: boolean };
const everything: View = { q: "", field: "", type: "", who: "", michigan: false, open: false, paid: false };
function readView(): View {
  const p = readParams();
  const field = p.get("field") ?? "";
  const type = oldTypes[p.get("in") ?? ""] ?? p.get("in") ?? "";
  const who = p.get("who");
  return {
    q: p.get("q") ?? "",
    field: fields.includes(field) ? field : "",
    type: types.includes(type) ? type : "",
    who: who === "everyone" || who === "disability" ? who : "",
    michigan: p.get("um") === "1" || p.get("in") === "Here at Michigan",
    open: p.get("open") === "1",
    paid: p.get("paid") === "1",
  };
}
/** The Saved view is this browser's own, so it stays out of the address. */
const inSaved = () => Boolean((history.state as { saved?: boolean } | null)?.saved);
/** /opportunities#program-id opens that write-up, even after the listing has left the page. */
const inHash = () => allOpportunities.find((o) => o.id === readHash()) ?? null;

/** Cards carry the first clause of the date line; the write-up has all of it. */
function cardDate(o: Opportunity) {
  if (passed(o)) return whenLabel(o);
  if (o.starts && o.place) return `${eventDates(o)}, ${o.place}`;
  const first = whenLabel(o).split(/[.;]\s| · /)[0].replace(/, (?!\d{4}\b).*$/, "");
  return first === "Open now" ? nextDate(o) || first : first;
}

/** Days left, only once a deadline is within a month. */
function nearing(o: Opportunity) {
  const by = dueBy(o);
  return by && !notOpen(o) && daysUntil(by) <= 30 ? countdown(by) : "";
}

function download(list: Opportunity[], name: string) {
  const url = URL.createObjectURL(new Blob([calendarFile(list)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function Mark({ o, chip = false }: { o: Opportunity; chip?: boolean }) {
  const base = chip ? "opps-chip" : "opps-tile";
  return (
    <span className={o.logoDark ? `${base} is-dark` : base}>
      {o.logo ? (
        <Logo o={o} box={chip ? 0 : 4 / 3} eager={chip} />
      ) : (
        <span className="opps-mark">{o.mark ?? o.org ?? o.name}</span>
      )}
    </span>
  );
}

function SaveButton({ o, saved, onToggle }: { o: Opportunity; saved: boolean; onToggle: (id: string) => void }) {
  return (
    <button type="button" className="opps-save" aria-pressed={saved} aria-label={`Save ${o.name}`} onClick={() => onToggle(o.id)}>
      <Bookmark aria-hidden="true" />
    </button>
  );
}

export function Opportunities() {
  const paused = useMotionPaused();
  const { key } = useLocation();
  const [view, setView] = useState(readView);
  const { q: query, field, type, who, michigan } = view;
  const change = useCallback((part: Partial<View>) => setView((was) => ({ ...was, ...part })), []);
  const [saved, setSaved] = useState(readSaved);
  // The Saved view keeps what it opened with, so a card can be saved again
  // after a slip and focus is never lost.
  const [shortlist, setShortlist] = useState<string[] | null>(() => (inSaved() ? readSaved() : null));
  const [open, setOpen] = useState(inHash);
  const input = useRef<HTMLInputElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  // The menu's link to this page, pressed while on it, starts over.
  const [visit, setVisit] = useState(key);
  if (visit !== key) {
    setVisit(key);
    setView(readView());
    setShortlist((was) => (inSaved() ? (was ?? readSaved()) : null));
    setOpen(inHash());
  }

  // Letters show up at once; the results follow when a slow phone catches up.
  const q = useDeferredValue(query.trim());
  const narrowed = Object.values({ ...view, q }).some(Boolean);
  const browsing = !narrowed && !shortlist;
  useEffect(() => {
    const yes = (on: boolean) => (on ? "1" : "");
    writeParams({ q, field, in: type, um: yes(michigan), open: yes(view.open), paid: yes(view.paid), who }, { saved: Boolean(shortlist) });
  }, [q, field, type, michigan, view.open, view.paid, who, shortlist]);
  // On a phone the careers and types slide, so bring the chosen ones into view.
  useEffect(() => {
    for (const row of tools.current?.querySelectorAll<HTMLElement>(".opps-fields, .opps-tabs") ?? []) {
      const on = row.querySelector<HTMLElement>('[aria-pressed="true"]');
      row.scrollLeft = on ? on.offsetLeft - row.offsetLeft - 24 : 0;
    }
  }, [field, type, browsing]);
  const toggleSaved = useCallback((id: string) => {
    // Read again first: another tab may have changed the list.
    const now = readSaved();
    const base = now.length ? now : saved;
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    writeSaved(next);
    setSaved(next);
  }, [saved]);

  const clear = useCallback(() => {
    setView(everything);
    setShortlist(null);
    // On a phone, focus in the box would bring the keyboard up over the page.
    (matchMedia("(pointer: coarse)").matches ? tools : input).current?.focus({ preventScroll: true });
  }, []);
  // Moving from the catalog into a list is a page of its own, so Back returns.
  const go = useCallback((part: Partial<View>) => {
    history.pushState(null, "", location.pathname);
    change(part);
    requestAnimationFrame(() => {
      tools.current?.scrollIntoView({ block: "start", behavior: "instant" });
      results.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
  }, [change]);
  useEffect(() => {
    const read = () => setOpen(inHash());
    const back = () => {
      setView(readView());
      setShortlist((was) => (inSaved() ? (was ?? readSaved()) : null));
      read();
    };
    window.addEventListener("popstate", back);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("hashchange", read);
    };
  }, []);

  // Opening adds a history entry so the browser's Back button closes the
  // write-up. Closing it here takes that entry away again.
  const show = useCallback((o: Opportunity) => {
    history.pushState({ saved: inSaved(), sheet: true }, "", `#${o.id}`);
    setOpen(o);
  }, []);
  const close = () => {
    setOpen(null);
    if (!open || location.hash !== `#${open.id}`) return;
    if ((history.state as { sheet?: boolean } | null)?.sheet) history.back();
    else history.replaceState(history.state, "", location.pathname + location.search);
  };

  return (
    <div className="opps">
      <PageHeading>Every field has an accessibility side.</PageHeading>
      <div className="opps-tools" ref={tools} role="search" aria-label="Opportunities" tabIndex={-1}>
        <label className="opps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search opportunities</span>
          <input type="search" ref={input} value={query} maxLength={120} enterKeyHint="search" onChange={(e) => change({ q: e.target.value })}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing || !query.trim()) return;
              // Puts the results in view and closes a phone's keyboard.
              e.currentTarget.blur();
              document.querySelector(".opps-status")?.scrollIntoView({ block: "start", behavior: paused ? "instant" : "smooth" });
            }}
            placeholder="Search finance, remote, autism" />
        </label>
        <div className="opps-whom" role="group" aria-label="Who it is for">
          {whoOptions.map(([value, label]) => (
            <button key={label} type="button" aria-pressed={who === value} onClick={() => change({ who: value })}>
              {label}
            </button>
          ))}
        </div>
        <div className="opps-toggles" role="group" aria-label="Narrow the list">
          <button type="button" aria-pressed={view.open} onClick={() => change({ open: !view.open })}>
            Open now
          </button>
          <button type="button" aria-pressed={view.paid} onClick={() => change({ paid: !view.paid })}>
            Paid or funded
          </button>
          <button type="button" aria-pressed={michigan} onClick={() => change({ michigan: !michigan })}>
            At Michigan
          </button>
          <button type="button" aria-pressed={Boolean(shortlist)} onClick={() => setShortlist(shortlist ? null : saved)}>
            <Bookmark aria-hidden="true" /> Saved{saved.length > 0 ? ` ${saved.length}` : ""}
          </button>
        </div>
        {!browsing && (
          <>
            <div className="opps-fields" role="group" aria-label="Career area">
              {fields.map((f) => (
                <button key={f} type="button" aria-pressed={field === f} onClick={() => change({ field: field === f ? "" : f })}>
                  {f}
                </button>
              ))}
            </div>
            <div className="opps-tabs" role="group" aria-label="Type">
              {["", ...types].map((t) => (
                <button key={t} type="button" aria-pressed={type === t} onClick={() => change({ type: t })}>
                  {t || "All"}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <Found {...view} q={q} browsing={browsing} shortlist={shortlist} saved={saved} results={results} show={show} go={go} clear={clear} onToggle={toggleSaved} />
      <p className="opps-suggest">
        <Link to="/contact?topic=opportunity#write">Suggest an opportunity</Link>
        <span>Program logos don’t mean a partnership with UBLDA.</span>
        {browsing && <PhotoCredits />}
      </p>
      <Writeup o={open} saved={open ? saved.includes(open.id) : false} onSave={toggleSaved} onClose={close} />
    </div>
  );
}

/** What fits the search and filters, or the opening catalog. Kept apart from the
    search box so a letter never waits for a hundred cards. */
const Found = memo(function Found({
  q, field, type, who, michigan, open, paid, browsing, shortlist, saved, results, show, go, clear, onToggle,
}: View & {
  browsing: boolean;
  shortlist: string[] | null;
  saved: string[];
  results: React.RefObject<HTMLDivElement | null>;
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
    (!paid || Boolean(o.pay)) &&
    (!who || (who === "everyone" ? forEveryone(o) : forDisabled(o))) &&
    (!match || match(text.get(o.id)!.all));
  // Listings named for what was typed come before ones that only mention it.
  const phrase = norm(q);
  const named = (o: Opportunity) => {
    const { title } = text.get(o.id)!;
    return !match || title.text.includes(phrase) ? 0 : match(title) ? 1 : 2;
  };
  const soonest = byDate();
  const fits = opportunities.filter(matches).sort((a, b) => named(a) - named(b) || soonest(a, b));
  const found = field ? fits.filter((o) => o.fields.includes(field)) : fits;
  const focused = found.filter((o) => !o.general);
  const general = found.filter((o) => o.general);
  // Most scholarships take any major, so a field also shows what is open to all.
  const anyField = field ? fits.filter((o) => o.fields.length === 0) : [];
  const none = found.length + anyField.length === 0;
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
        <Catalog>
          <Mosaic show={show} />
          <FieldIndex href={(f) => `/opportunities?field=${encodeURIComponent(f)}`} open={openField} />
          <Deadlines show={show} />
          <AtMichigan show={show} all={() => go({ michigan: true })} />
          <Sums show={show} all={(w) => go(w === "everyone" ? { paid: true, who: w } : { type: "Scholarships and grants", who: w })} />
          <Agenda show={show} all={() => go({ type: "Events" })} />
          <Employers show={show} all={() => go({ who: "disability" })} />
          <FullIndex order={byDate()} show={show} all={(t) => go({ type: t })} />
        </Catalog>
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
              : `Nothing${q ? ` for “${q}”` : ""}${shortlist ? " in your saved list" : ""}${field ? ` in ${field}` : ""}${type ? ` under ${type}` : ""}${michigan ? " at Michigan" : ""}${paid ? " with listed pay or funding" : ""}${who === "everyone" ? " without a disability requirement" : who ? " for people with disabilities" : ""}${open ? " is open now" : ""}.`}
          </p>
          <button type="button" className="opps-more" onClick={clear}>
            {shortlist && saved.length === 0 ? "Show all opportunities" : "Clear filters"}
          </button>
        </div>
      )}
    </>
  );
});

function Writeup({
  o,
  saved,
  onSave,
  onClose,
}: {
  o: Opportunity | null;
  saved: boolean;
  onSave: (id: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Selecting text and letting go outside the sheet is not a press outside it.
  const pressed = useRef<EventTarget>(null);
  const dismiss = () => dialog.current?.close();
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (o && !el.open) el.showModal();
    if (!o && el.open) el.close();
    // Keep the page behind the write-up from scrolling.
    const page = document.documentElement.style;
    if (o) {
      el.scrollTop = 0;
      page.overflow = "hidden";
      page.scrollbarGutter = innerWidth > document.documentElement.clientWidth ? "stable" : "";
    }
    return () => {
      page.overflow = page.scrollbarGutter = "";
    };
  }, [o]);
  const facts = o
    ? ([
        ["Field", o.fields.join(", ")],
        ["Who", o.who],
        ["Pay", o.pay && !o.get?.includes(o.pay) ? o.pay : undefined],
        ["What you get", o.get],
        ["When", [whenLabel(o), nearing(o)].filter(Boolean).join(". ")],
        ["Good to know", o.note],
      ].filter(([, v]) => v) as [string, string][])
    : [];
  const dates = o ? calendarDates(o) : [];
  const applying = o?.applyUrl && !notOpen(o);
  return (
    <dialog
      ref={dialog}
      className="opps-sheet"
      aria-labelledby="opps-sheet-h"
      onClose={onClose}
      onPointerDown={(e) => { pressed.current = e.target; }}
      onClick={(e) => e.target === e.currentTarget && pressed.current === e.currentTarget && dismiss()}
    >
      {o && (
        <article>
          <button type="button" className="opps-close" aria-label="Close" onClick={dismiss}>
            <X aria-hidden="true" />
          </button>
          {o.photo && (
            <figure className="opps-photo">
              <img src={o.photo.src} alt={o.photo.alt} />
              <figcaption>
                {o.photo.caption} <a href={o.photo.url}>Photo: {o.photo.credit}</a>,{" "}
                <a href={o.photo.licenseUrl}>{o.photo.license}</a>
              </figcaption>
            </figure>
          )}
          {o.logo && <Mark o={o} chip />}
          {o.org && !` ${o.name} `.includes(` ${o.org} `) && <p className="opps-org">{o.org}</p>}
          <h2 id="opps-sheet-h">{o.name}</h2>
          <p className="opps-badge">{whoLabel(o)}</p>
          <div className="opps-actions">
            {applying && (
              <a className="opps-go" href={o.applyUrl}>
                Apply <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            <a className={applying ? "opps-link" : "opps-go"} href={o.url}>
              Program page <ArrowUpRight aria-hidden="true" />
            </a>
            <button type="button" className={saved ? "opps-keep is-on" : "opps-keep"} onClick={() => onSave(o.id)}>
              <Bookmark aria-hidden="true" /> {saved ? "Saved" : "Save"}
            </button>
          </div>
          <p className="opps-writeup">{o.writeup || o.summary}</p>
          {facts.length > 0 && (
            <dl>
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {o.links && (
            <p className="opps-more-links">
              {o.links.map((l) => (
                <a key={l.url} href={l.url}>
                  {l.label}
                </a>
              ))}
            </p>
          )}
          <p className="opps-util">
            {dates.length > 0 && (
              <button type="button" onClick={() => download([o], o.id)}>
                <CalendarPlus aria-hidden="true" /> {dates[0].key === "deadline" ? "Add deadline to calendar" : "Add to calendar"}
              </button>
            )}
            <CopyLink key={o.id} id={o.id} />
          </p>
          <p className="opps-note">
            {o.verify ? "Confirm dates on the program page. " : ""}
            {o.checked ? `Checked ${shortDate(o.checked)}.` : ""}
          </p>
        </article>
      )}
    </dialog>
  );
}

function CopyLink({ id }: { id: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(`${location.origin}${location.pathname}#${id}`).then(() => setDone(true), () => setDone(false))
      }
    >
      {done ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />} <span aria-live="polite">{done ? "Link copied" : "Copy link"}</span>
    </button>
  );
}

function Shelf({
  title,
  wrap = false,
  named = false,
  all,
  children,
}: {
  title: string;
  wrap?: boolean;
  /** Show the heading above a wrapped grid. */
  named?: boolean;
  all?: { count: number; go: () => void };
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
        {all && (
          <button type="button" className="opps-all" onClick={all.go}>
            See all {all.count}<span className="sr-only"> in {title}</span>
          </button>
        )}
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
