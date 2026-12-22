import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, CalendarPlus, Check, Link2, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { matcher, readParams, writeParams } from "./search";
import {
  applyBy,
  byDate,
  calendarDates,
  calendarFile,
  countdown,
  daysUntil,
  eventDates,
  fields,
  forDisabled,
  forEveryone,
  notOpen,
  oldTypes,
  opportunities,
  readSaved,
  shortDate,
  types,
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
const readWho = (value: string | null): Who => (value === "everyone" || value === "disability" ? value : "");
const byId = new Map(opportunities.map((o) => [o.id, o]));

/** The date line, corrected once a posted deadline has passed. */
function whenLabel(o: Opportunity) {
  const by = applyBy(o);
  if (by && daysUntil(by) < 0 && /^apply by/i.test(o.when)) return `Closed ${shortDate(by)}`;
  return o.when;
}

/** Cards carry the first clause of the date line; the write-up has all of it. */
function cardDate(o: Opportunity) {
  if (o.starts && o.place) return `${eventDates(o)}, ${o.place}`;
  const first = whenLabel(o).split(/[.;]\s| · /)[0];
  return first.replace(/, (?!\d{4}\b).*$/, "");
}

/** Days left, only once a deadline is within a month. */
function nearing(o: Opportunity) {
  const by = applyBy(o);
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
  const [type, setType] = useState(() => {
    const t = readParams().get("in") ?? "";
    const now = oldTypes[t] ?? t;
    return types.includes(now) ? now : "";
  });
  const [field, setField] = useState(() => {
    const f = readParams().get("field") ?? "";
    return fields.includes(f) ? f : "";
  });
  const [michigan, setMichigan] = useState(() => readParams().get("um") === "1" || readParams().get("in") === "Here at Michigan");
  const [query, setQuery] = useState(() => readParams().get("q") ?? "");
  const [openOnly, setOpenOnly] = useState(() => readParams().get("open") === "1");
  const [paidOnly, setPaidOnly] = useState(() => readParams().get("paid") === "1");
  const [who, setWho] = useState<Who>(() => readWho(readParams().get("who")));
  const [saved, setSaved] = useState(readSaved);
  // The Saved view keeps what it opened with, so a card can be saved again
  // after a slip and focus is never lost.
  const [shortlist, setShortlist] = useState<string[] | null>(null);
  const [open, setOpen] = useState<Opportunity | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);

  useEffect(
    () => writeParams({ q: query.trim(), field, in: type, um: michigan ? "1" : "", open: openOnly ? "1" : "", paid: paidOnly ? "1" : "", who }),
    [query, field, type, michigan, openOnly, paidOnly, who],
  );
  // On a phone the types slide, so bring the chosen one into view.
  useEffect(() => {
    const on = tabs.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (on) tabs.current!.scrollLeft = on.offsetLeft - tabs.current!.offsetLeft - 24;
  }, [type]);
  const toggleSaved = useCallback((id: string) => {
    // Read again first: another tab may have changed the list.
    const now = readSaved();
    const base = now.length ? now : saved;
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    writeSaved(next);
    setSaved(next);
  }, [saved]);

  const q = query.trim();
  const match = useMemo(() => matcher(query), [query]);
  const matches = (o: Opportunity) =>
    (!shortlist || shortlist.includes(o.id) || saved.includes(o.id)) &&
    (!type || o.type === type) &&
    (!michigan || o.michigan) &&
    (!openOnly || !notOpen(o)) &&
    (!paidOnly || Boolean(o.pay)) &&
    (!who || (who === "everyone" ? forEveryone(o) : forDisabled(o))) &&
    (!match ||
      match([o.name, o.org, o.hook, o.summary, o.writeup, o.get, o.who, o.type, ...o.fields, o.note, o.tags, o.pay, o.place, o.only].filter(Boolean).join(" ")));
  const fits = opportunities.filter(matches).sort(byDate());
  const found = field ? fits.filter((o) => o.fields.includes(field)) : fits;
  const focused = found.filter((o) => !o.general);
  const general = found.filter((o) => o.general);
  // Most scholarships take any major, so a field also shows what is open to all.
  const anyField = field ? fits.filter((o) => o.fields.length === 0) : [];
  const browsing = !field && !type && !michigan && !q && !openOnly && !paidOnly && !who && !shortlist;
  const none = found.length + anyField.length === 0;
  const counted = `${found.length === 1 ? "1 result" : `${found.length} results`}${field ? ` in ${field}` : ""}`;
  const datedSaves = shortlist ? [...found, ...anyField].filter((o) => saved.includes(o.id) && calendarDates(o).length > 0) : [];

  const clear = () => {
    setQuery("");
    setField("");
    setType("");
    setMichigan(false);
    setOpenOnly(false);
    setPaidOnly(false);
    setWho("");
    setShortlist(null);
    input.current?.focus({ preventScroll: true });
  };
  const showResults = () =>
    requestAnimationFrame(() => {
      tools.current?.scrollIntoView({ block: "start", behavior: "instant" });
      results.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
  // Moving from the catalog into a list is a page of its own, so Back returns.
  const go = (search: string, change: () => void) => {
    history.pushState(null, "", `/opportunities?${search}`);
    change();
    showResults();
  };
  const fieldHref = (f: string) => `/opportunities?field=${encodeURIComponent(f)}`;
  const openField = (e: React.MouseEvent, f: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    go(`field=${encodeURIComponent(f)}`, () => setField(f));
  };
  useEffect(() => {
    const back = () => {
      const p = readParams();
      const f = p.get("field") ?? "";
      setField(fields.includes(f) ? f : "");
      setType(types.includes(p.get("in") ?? "") ? p.get("in")! : "");
      setQuery(p.get("q") ?? "");
      setMichigan(p.get("um") === "1");
      setOpenOnly(p.get("open") === "1");
      setPaidOnly(p.get("paid") === "1");
      setWho(readWho(p.get("who")));
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  // Deep links: /opportunities#program-id opens that write-up.
  useEffect(() => {
    const fromHash = () => setOpen(byId.get(decodeURIComponent(location.hash.slice(1))) ?? null);
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener("popstate", fromHash);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener("popstate", fromHash);
    };
  }, []);
  // Opening adds a history entry so the browser Back button closes the write-up.
  const show = (o: Opportunity | null) => {
    if (o) {
      history.pushState(null, "", `#${o.id}`);
      setOpen(o);
    } else if (location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
      setOpen(null);
    } else setOpen(null);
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
      <SaveButton o={o} saved={saved.includes(o.id)} onToggle={toggleSaved} />
    </li>
  );

  return (
    <div className="opps">
      <PageHeading aside={`${opportunities.filter(forEveryone).length} of these ${opportunities.length} opportunities don’t require a disability.`}>
        Every field has an accessibility side.
      </PageHeading>
      <div className="opps-tools" ref={tools}>
        <label className="opps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search opportunities</span>
          <input type="search" ref={input} value={query} onChange={(e) => setQuery(e.target.value)}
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
            <button key={label} type="button" aria-pressed={who === value} onClick={() => setWho(value)}>
              {label}
            </button>
          ))}
        </div>
        <div className="opps-toggles" role="group" aria-label="Narrow the list">
          <button type="button" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}>
            Open now
          </button>
          <button type="button" aria-pressed={paidOnly} onClick={() => setPaidOnly(!paidOnly)}>
            Paid or funded
          </button>
          <button type="button" aria-pressed={michigan} onClick={() => setMichigan(!michigan)}>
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
                <button key={f} type="button" aria-pressed={field === f} onClick={() => setField(field === f ? "" : f)}>
                  {f}
                </button>
              ))}
            </div>
            <div className="opps-tabs" ref={tabs} role="group" aria-label="Type">
              {["", ...types].map((t) => (
                <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>
                  {t || "All"}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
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
          <FieldIndex href={fieldHref} open={openField} />
          <Deadlines show={show} />
          <AtMichigan show={show} all={() => go("um=1", () => setMichigan(true))} />
          <Sums
            show={show}
            all={(w) =>
              w === "everyone"
                ? go("paid=1&who=everyone", () => { setPaidOnly(true); setWho(w); })
                : go(`in=${encodeURIComponent("Scholarships and grants")}&who=${w}`, () => { setType("Scholarships and grants"); setWho(w); })
            }
          />
          <Agenda show={show} all={() => go("in=Events", () => setType("Events"))} />
          <Employers show={show} all={() => go("who=disability", () => setWho("disability"))} />
          <FullIndex order={byDate()} show={show} all={(t) => go(`in=${encodeURIComponent(t)}`, () => setType(t))} />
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
              ? "Press the bookmark on any card to keep it here, on this device."
              : `Nothing${q ? ` for “${q}”` : ""}${shortlist ? " in your saved list" : ""}${field ? ` in ${field}` : ""}${type ? ` under ${type}` : ""}${michigan ? " at Michigan" : ""}${openOnly ? " is open now" : ""}${paidOnly ? " with listed pay or funding" : ""}${who === "everyone" ? " without a disability requirement" : who ? " for people with disabilities" : ""}.`}
          </p>
          <button type="button" className="opps-more" onClick={clear}>
            {shortlist && saved.length === 0 ? "Show all opportunities" : "Clear filters"}
          </button>
        </div>
      )}
      <p className="opps-suggest">
        <Link to="/contact?topic=opportunity#write">Suggest an opportunity</Link>
        <span>Logos show who runs each program. They don’t mean a partnership with UBLDA.</span>
        {browsing && <PhotoCredits />}
      </p>
      <Writeup o={open} saved={open ? saved.includes(open.id) : false} onSave={toggleSaved} onClose={() => show(null)} />
    </div>
  );
}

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
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (o && !el.open) el.showModal();
    if (!o && el.open) el.close();
    // Keep the page behind the write-up from scrolling.
    document.documentElement.style.overflow = o ? "hidden" : "";
    if (o) el.scrollTop = 0;
    return () => {
      document.documentElement.style.overflow = "";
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
  return (
    <dialog
      ref={dialog}
      className="opps-sheet"
      aria-labelledby="opps-sheet-h"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {o && (
        <article>
          <button type="button" className="opps-close" aria-label="Close" onClick={onClose}>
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
          {o.org && <p className="opps-org">{o.org}</p>}
          <h2 id="opps-sheet-h">{o.name}</h2>
          <p className="opps-badge">{whoLabel(o)}</p>
          <div className="opps-actions">
            {o.applyUrl && (
              <a className="opps-go" href={o.applyUrl}>
                Apply <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            <a className={o.applyUrl ? "opps-link" : "opps-go"} href={o.url}>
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
        navigator.clipboard?.writeText(`${location.origin}${location.pathname}#${id}`).then(() => setDone(true))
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
