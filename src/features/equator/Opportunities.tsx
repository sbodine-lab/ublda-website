import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, CalendarPlus, Check, Link2, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { matcher, readParams, writeParams } from "./search";
import {
  applyBy,
  areas,
  byDate,
  calendarDates,
  calendarFile,
  closingSoon,
  countdown,
  daysUntil,
  eventDates,
  fields,
  inPerson,
  notOpen,
  oldTypes,
  opportunities,
  readSaved,
  shortDate,
  types,
  writeSaved,
  type Opportunity,
} from "./opportunityList";
import { PageHeading } from "./Editions";
import "./opportunities.css";

// Large cards for the careers Ross students go into come first, then search and
// the type of program. What is due soon opens the list.
// Every card opens our own short write-up with buttons out to the program.
const count = (f: string) => opportunities.filter((o) => o.fields.includes(f)).length;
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

/**
 * Wide wordmarks and square badges get the same area rather than the same
 * width, so none of them shouts. `box` is the shape of the space around the
 * logo; without one the logo is sized in pixels.
 */
function Logo({ o, box, eager = false }: { o: Opportunity; box: number; eager?: boolean }) {
  const ratio = o.logoRatio ?? 3;
  const width = box ? `${Math.min(box > 2 ? 78 : 70, 100 * Math.sqrt((0.14 * ratio) / box)).toFixed(1)}%` : `${Math.round(Math.min(168, Math.sqrt(2500 * ratio)))}px`;
  return (
    <span className={o.logoDark ? "opps-logo is-dark" : "opps-logo"}>
      <img src={o.logo} alt="" style={{ width, aspectRatio: ratio }} loading={eager ? "eager" : "lazy"} decoding="async" />
    </span>
  );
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
  const [everyone, setEveryone] = useState(() => readParams().get("who") === "everyone");
  const [saved, setSaved] = useState(readSaved);
  // The Saved view keeps what it opened with, so a card can be saved again
  // after a slip and focus is never lost.
  const [shortlist, setShortlist] = useState<string[] | null>(null);
  const [open, setOpen] = useState<Opportunity | null>(null);
  const [allSoon, setAllSoon] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const toolsTop = useRef<number | null>(null);

  useEffect(
    () => writeParams({ q: query.trim(), field, in: type, um: michigan ? "1" : "", open: openOnly ? "1" : "", paid: paidOnly ? "1" : "", who: everyone ? "everyone" : "" }),
    [query, field, type, michigan, openOnly, paidOnly, everyone],
  );
  // On a phone the types slide, so bring the chosen one into view.
  useEffect(() => {
    const on = tabs.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (on) tabs.current!.scrollLeft = on.offsetLeft - tabs.current!.offsetLeft - 24;
  }, [type]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleSaved = useCallback((id: string) => {
    // Read again first: another tab may have changed the list.
    const now = readSaved();
    const base = now.length ? now : saved;
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    writeSaved(next);
    setSaved(next);
  }, [saved]);

  const soon = useMemo(() => closingSoon(), []);
  const events = useMemo(() => inPerson(), []);
  const q = query.trim();
  const match = useMemo(() => matcher(query), [query]);
  const matches = (o: Opportunity) =>
    (!shortlist || shortlist.includes(o.id) || saved.includes(o.id)) &&
    (!type || o.type === type) &&
    (!michigan || o.michigan) &&
    (!openOnly || !notOpen(o)) &&
    (!paidOnly || Boolean(o.pay)) &&
    (!everyone || o.open === "Everyone" || o.open === "U-M students") &&
    (!match ||
      match([o.name, o.org, o.hook, o.summary, o.writeup, o.get, o.who, o.type, ...o.fields, o.note, o.tags, o.pay, o.place].filter(Boolean).join(" ")));
  const fits = opportunities.filter(matches).sort(byDate());
  const found = field ? fits.filter((o) => o.fields.includes(field)) : fits;
  // Most scholarships take any major, so a field also shows what is open to all.
  const anyField = field ? fits.filter((o) => o.fields.length === 0) : [];
  const browsing = !field && !type && !michigan && !q && !openOnly && !paidOnly && !everyone && !shortlist;
  const none = found.length + anyField.length === 0;
  const counted = `${found.length === 1 ? "1 result" : `${found.length} results`}${field ? ` in ${field}` : ""}`;
  const datedSaves = shortlist ? [...found, ...anyField].filter((o) => saved.includes(o.id) && calendarDates(o).length > 0) : [];

  // The shelves above the search bar step aside while someone is filtering.
  // Keep the bar where it was on screen so the page does not jump.
  const narrow = (change: () => void) => {
    toolsTop.current = tools.current?.getBoundingClientRect().top ?? null;
    change();
  };
  useLayoutEffect(() => {
    if (toolsTop.current === null || !tools.current) return;
    const moved = tools.current.getBoundingClientRect().top - toolsTop.current;
    toolsTop.current = null;
    if (moved) window.scrollBy({ top: moved, behavior: "instant" });
  }, [browsing]);
  const clear = () =>
    narrow(() => {
      setQuery("");
      setField("");
      setType("");
      setMichigan(false);
      setOpenOnly(false);
      setPaidOnly(false);
      setEveryone(false);
      setShortlist(null);
      input.current?.focus({ preventScroll: true });
    });
  const showResults = () =>
    requestAnimationFrame(() => {
      tools.current?.scrollIntoView({ block: "start", behavior: "instant" });
      results.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
  const seeAll = (t: string) => {
    setType(t);
    showResults();
  };
  // A career area is a page of its own, so Back returns to the cards.
  const fieldHref = (f: string) => `/opportunities?field=${encodeURIComponent(f)}`;
  const openField = (e: React.MouseEvent, f: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, "", fieldHref(f));
    setField(f);
    showResults();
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
      setEveryone(p.get("who") === "everyone");
      if (!p.size && !location.hash) requestAnimationFrame(() => cards.current?.scrollIntoView({ block: "start", behavior: "instant" }));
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
      </button>
      <SaveButton o={o} saved={saved.includes(o.id)} onToggle={toggleSaved} />
    </li>
  );

  return (
    <div className="opps">
      <PageHeading>Paid work, funding and networks.</PageHeading>
      {browsing && (
        <section className="opps-areas" ref={cards} aria-labelledby="opps-areas-h">
          <h2 id="opps-areas-h">What do you want to go into?</h2>
          <ul>
            {areas.map(({ field: f, ids }) => (
              <li key={f}>
                <a className="opps-area" href={fieldHref(f)} onClick={(e) => openField(e, f)}>
                  <span className="opps-area-name">{f}</span>
                  <span className="opps-area-count">{count(f)} opportunities</span>
                  <span className="opps-area-logos">
                    {ids.map((id) => <Logo key={id} o={byId.get(id)!} box={2.1} eager />)}
                  </span>
                </a>
              </li>
            ))}
            {fields.filter((f) => !areas.some((a) => a.field === f)).map((f) => (
              <li key={f} className="is-small">
                <a className="opps-area" href={fieldHref(f)} onClick={(e) => openField(e, f)}>
                  <span className="opps-area-name">{f}</span>
                  <span className="opps-area-count">{count(f)} opportunities</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="opps-tools" ref={tools}>
        {!browsing && (
          <div className="opps-fields" role="group" aria-label="Career area">
            {fields.map((f) => (
              <button key={f} type="button" aria-pressed={field === f} onClick={() => narrow(() => setField(field === f ? "" : f))}>
                {f}
              </button>
            ))}
          </div>
        )}
        <label className="opps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search opportunities</span>
          <input
            type="search"
            ref={input}
            value={query}
            onChange={(e) => narrow(() => setQuery(e.target.value))}
            placeholder="Search finance, remote, autism"
          />
        </label>
        <div className="opps-toggles" role="group" aria-label="Narrow the list">
          <button type="button" aria-pressed={openOnly} onClick={() => narrow(() => setOpenOnly(!openOnly))}>
            Open now
          </button>
          <button type="button" aria-pressed={paidOnly} onClick={() => narrow(() => setPaidOnly(!paidOnly))}>
            Paid or funded
          </button>
          <button type="button" aria-pressed={michigan} onClick={() => narrow(() => setMichigan(!michigan))}>
            At Michigan
          </button>
          <button type="button" aria-pressed={everyone} onClick={() => narrow(() => setEveryone(!everyone))}>
            No disability required
          </button>
          <button type="button" aria-pressed={Boolean(shortlist)} onClick={() => narrow(() => setShortlist(shortlist ? null : saved))}>
            <Bookmark aria-hidden="true" /> Saved{saved.length > 0 ? ` ${saved.length}` : ""}
          </button>
        </div>
        <div className="opps-tabs" ref={tabs} role="group" aria-label="Type">
          {["", ...types].map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => narrow(() => setType(t))}>
              {t || "All"}
            </button>
          ))}
        </div>
      </div>
      <div className="opps-status">
        <p role="status">{browsing || none ? "" : counted}</p>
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
      <div ref={results}>
        {!browsing && !field && found.length > 0 && (
          <Shelf title={type || "Results"} wrap>
            {found.map(card)}
          </Shelf>
        )}
        {field && types.map((title) => {
          const items = found.filter((o) => o.type === title);
          return items.length ? <Shelf key={title} title={title} wrap named>{items.map(card)}</Shelf> : null;
        })}
        {anyField.length > 0 && (
          <Shelf key={`${field}${type}`} title="Open to any field">{anyField.map(card)}</Shelf>
        )}
      {browsing && soon.length > 0 && (
        <section className="opps-soon" aria-labelledby="opps-soon-h">
          <h2 id="opps-soon-h">Closing soon</h2>
          <ol id="opps-soon-list">
            {(allSoon ? soon : soon.slice(0, 6)).map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => show(o)}>
                  <time dateTime={o.deadline}>{shortDate(o.deadline!)}</time>
                  <span className="opps-soon-name">{o.name}</span>
                  <span className="opps-soon-get">{o.hook || o.get}</span>
                  <span className="opps-soon-left">{countdown(o.deadline!)}</span>
                </button>
              </li>
            ))}
          </ol>
          {soon.length > 6 && (
            <button type="button" className="opps-more" aria-expanded={allSoon} aria-controls="opps-soon-list" onClick={() => setAllSoon(!allSoon)}>
              {allSoon ? "Show fewer" : `Show all ${soon.length}`}
            </button>
          )}
        </section>
      )}
        {browsing && events.length > 0 && <Shelf title="Go in person">{events.map(card)}</Shelf>}
        {browsing && types.map((title) => {
          const items = found.filter((o) => o.type === title);
          return items.length ? (
            <Shelf key={title} title={title} all={items.length > 5 ? { count: items.length, go: () => seeAll(title) } : undefined}>
              {items.map(card)}
            </Shelf>
          ) : null;
        })}
      </div>
      {none && (
        <div className="opps-empty">
          <h2>{shortlist && saved.length === 0 ? "Nothing saved yet" : "No matches"}</h2>
          <p>
            {shortlist && saved.length === 0
              ? "Press the bookmark on any card to keep it here, on this device."
              : `Nothing${q ? ` for “${q}”` : ""}${shortlist ? " in your saved list" : ""}${field ? ` in ${field}` : ""}${type ? ` under ${type}` : ""}${michigan ? " at Michigan" : ""}${openOnly ? " is open now" : ""}${paidOnly ? " with listed pay or funding" : ""}${everyone ? " that anyone can apply to" : ""}.`}
          </p>
          <button type="button" className="opps-more" onClick={clear}>
            {shortlist && saved.length === 0 ? "Show all opportunities" : "Clear filters"}
          </button>
        </div>
      )}
      <p className="opps-suggest">
        <Link to="/contact?topic=opportunity#write">Suggest an opportunity</Link>
        <span>Logos show who runs each program. They don’t mean a partnership with UBLDA.</span>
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
      {done ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />} {done ? "Link copied" : "Copy link"}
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
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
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
