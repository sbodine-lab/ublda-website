import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarPlus, Check, Link2, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { matcher, readParams, writeParams } from "./search";
import {
  categories,
  closingSoon,
  daysLeft,
  featuredIds,
  opportunities,
  shortDate,
  type Opportunity,
} from "./opportunityList";
import { PageHeading } from "./Editions";
import "./opportunities.css";

// A front page of programs worth applying to. Every card opens our own short
// write-up first, with buttons out to the organization's application.
const byId = new Map(opportunities.map((o) => [o.id, o]));

/** Events we have a real photo of, in date order. */
const inPerson = [
  "la28-games-time-volunteer-program",
  "nfb-washington-seminar",
  "disability-policy-seminar-2027",
  "reelabilities-film-festival-new-york",
  "global-accessibility-awareness-day-gaad",
  "microsoft-imagine-cup",
].flatMap((id) => (byId.get(id)?.photo ? [byId.get(id)!] : []));

/** The date line, corrected once a posted deadline has passed. */
function whenLabel(o: Opportunity) {
  const left = daysLeft(o);
  if (left !== null && left < 0 && /^apply by/i.test(o.when)) return `Closed ${shortDate(o.deadline!)}`;
  return o.when;
}

/** Cards carry the first clause of the date line; the write-up has all of it. */
function brief(when: string) {
  const first = when.split(/[.;]\s| · /)[0];
  return first.replace(/, (?!\d{4}\b).*$/, "");
}

/** Not taking applications right now: closed, not yet open or dates unknown. */
function notOpen(o: Opportunity) {
  const left = daysLeft(o);
  if (left !== null) return left < 0;
  return /closed|not posted|not announced|not yet|open each|opens|tba|expected|usually/i.test(o.when);
}

function Mark({ o, chip = false }: { o: Opportunity; chip?: boolean }) {
  const base = chip ? "opps-chip" : "opps-tile";
  return (
    <span className={o.logoDark ? `${base} is-dark` : base}>
      {o.logo ? (
        <img src={o.logo} alt="" loading={chip ? "eager" : "lazy"} decoding="async" />
      ) : (
        <span className="opps-tile-text is-mark">{o.mark ?? o.org ?? o.name}</span>
      )}
    </span>
  );
}

export function Opportunities() {
  const [filter, setFilter] = useState(() => {
    const c = readParams().get("in");
    return c && categories.includes(c) ? c : "All";
  });
  const [query, setQuery] = useState(() => readParams().get("q") ?? "");
  const [openOnly, setOpenOnly] = useState(() => readParams().get("open") === "1");
  const [paidOnly, setPaidOnly] = useState(() => readParams().get("paid") === "1");
  const [everyone, setEveryone] = useState(() => readParams().get("who") === "everyone");
  const input = useRef<HTMLInputElement>(null);
  useEffect(
    () => writeParams({ q: query.trim(), in: filter === "All" ? "" : filter, open: openOnly ? "1" : "", paid: paidOnly ? "1" : "", who: everyone ? "everyone" : "" }),
    [query, filter, openOnly, paidOnly, everyone],
  );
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
  const [open, setOpen] = useState<Opportunity | null>(null);
  const [allSoon, setAllSoon] = useState(false);
  const soon = useMemo(() => closingSoon(), []);
  const q = query.trim().toLowerCase();
  const match = useMemo(() => matcher(query), [query]);
  const matches = (o: Opportunity) =>
    (!openOnly || !notOpen(o)) &&
    (!paidOnly || Boolean(o.pay)) &&
    (!everyone || o.open === "Everyone" || o.open === "U-M students") &&
    (!match ||
      match([o.name, o.org, o.hook, o.summary, o.writeup, o.get, o.who, o.category, o.note, o.tags, o.pay].filter(Boolean).join(" ")));
  const total = opportunities.filter((o) => matches(o) && (filter === "All" || o.category === filter)).length;
  const shown = categories.filter((c) => filter === "All" || filter === c);
  const browsing = filter === "All" && !q && !openOnly && !paidOnly && !everyone;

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

  return (
    <div className="opps">
      <PageHeading>Paid work, funding and networks.</PageHeading>
      {browsing && (
        <Shelf title="Featured" big>
          {featuredIds.map((id, i) => {
            const o = byId.get(id);
            return o ? (
              <li key={id}>
                <button type="button" className={o.photo ? "opps-feature has-photo" : `opps-feature tone-${i % 3}`} onClick={() => show(o)}>
                  {o.photo && <img className="opps-feature-photo" src={o.photo.src} alt="" decoding="async" />}
                  {o.logo ? <Mark o={o} chip /> : <span className="opps-feature-org">{o.mark ?? o.org}</span>}
                  <span className="opps-feature-text">
                    {o.hook && <span className="opps-hook">{o.hook}</span>}
                    <span className="opps-feature-name">{o.name}</span>
                    <span className="opps-feature-when">{brief(whenLabel(o))}</span>
                  </span>
                </button>
              </li>
            ) : null;
          })}
        </Shelf>
      )}
      {browsing && soon.length > 0 && (
        <section className="opps-soon" aria-labelledby="opps-soon-h">
          <h2 id="opps-soon-h">Closing soon</h2>
          <ol>
            {(allSoon ? soon : soon.slice(0, 6)).map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => show(o)}>
                  <time dateTime={o.deadline}>{shortDate(o.deadline!)}</time>
                  <span className="opps-soon-name">{o.name}</span>
                  <span className="opps-soon-get">{o.hook || o.get}</span>
                  <ArrowUpRight aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>
          {soon.length > 6 && (
            <button type="button" className="opps-more" aria-expanded={allSoon} onClick={() => setAllSoon(!allSoon)}>
              {allSoon ? "Show fewer" : `Show all ${soon.length}`}
            </button>
          )}
        </section>
      )}
      {browsing && (
        <Shelf title="Go in person" big>
          {inPerson.map((o) => (
            <li key={o.id}>
              <button type="button" className="opps-feature has-photo" onClick={() => show(o)}>
                <img className="opps-feature-photo" src={o.photo!.src} alt="" loading="lazy" decoding="async" />
                <span className="opps-feature-text">
                  {o.hook && <span className="opps-hook">{o.hook}</span>}
                  <span className="opps-feature-name">{o.name}</span>
                  <span className="opps-feature-when">{brief(whenLabel(o))}</span>
                </span>
              </button>
            </li>
          ))}
        </Shelf>
      )}
      <div className="opps-tools">
        <label className="opps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search opportunities</span>
          <input
            type="search"
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: finance, remote, scholarship"
          />
        </label>
        <div className="opps-bar is-toggles" role="group" aria-label="Narrow the list">
          <button type="button" className="opps-open" aria-pressed={openOnly} onClick={() => setOpenOnly(!openOnly)}>
            Open now
          </button>
          <button type="button" className="opps-open" aria-pressed={paidOnly} onClick={() => setPaidOnly(!paidOnly)}>
            Paid or funded
          </button>
          <button type="button" className="opps-open" aria-pressed={everyone} onClick={() => setEveryone(!everyone)}>
            No disability required
          </button>
        </div>
        <nav className="opps-bar" aria-label="Filter by category">
          {["All", ...categories].map((t) => (
            <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(t)}>
              {t}
            </button>
          ))}
        </nav>
      </div>
      {shown.map((title) => {
        const items = opportunities
          .filter((o) => o.category === title && matches(o))
          .sort(
            (a, b) =>
              Number(notOpen(a)) - Number(notOpen(b)) ||
              (openOnly ? (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") : 0),
          );
        return items.length ? (
          <Shelf key={title} title={title} count={items.length} wrap={!browsing}>
            {items.map((o) => (
              <li key={o.id}>
                <button type="button" className={notOpen(o) ? "opps-card is-later" : "opps-card"} onClick={() => show(o)}>
                  {o.photo ? (
                    <span className="opps-tile has-photo">
                      <img src={o.photo.src} alt="" loading="lazy" decoding="async" />
                      {o.logo && <span className="opps-badge"><img src={o.logo} alt="" loading="lazy" /></span>}
                    </span>
                  ) : (
                    <Mark o={o} />
                  )}
                  <span className="opps-name">{o.name}</span>
                  {(o.get || o.hook) && <span className="opps-get">{o.hook || o.get}</span>}
                  {o.pay?.includes("$") && !o.hook?.includes("$") && <span className="opps-pay">{o.pay}</span>}
                  {o.when && <span className="opps-when">{brief(whenLabel(o))}</span>}
                </button>
              </li>
            ))}
          </Shelf>
        ) : null;
      })}
      <p className="sr-only" role="status">
        {browsing ? "" : `${total} opportunities`}
      </p>
      {total === 0 && (
        <p className="opps-empty">
          Nothing matches{q ? ` “${query}”` : ""}
          {filter !== "All" ? ` in ${filter}` : ""}
          {openOnly ? " that is open now" : ""}
          {paidOnly ? " with listed pay or funding" : ""}
          {everyone ? " that anyone can apply to" : ""}.{" "}
          <button type="button" onClick={() => { setQuery(""); setFilter("All"); setOpenOnly(false); setPaidOnly(false); setEveryone(false); }}>
            Clear filters
          </button>
        </p>
      )}
      <p className="opps-suggest">
        <Link to="/contact?topic=opportunity#write">Suggest an opportunity</Link>
      </p>
      <Writeup o={open} onClose={() => show(null)} />
    </div>
  );
}

function Writeup({ o, onClose }: { o: Opportunity | null; onClose: () => void }) {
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
        ["Who", o.who],
        ["Pay", o.pay && !o.get?.includes(o.pay) ? o.pay : undefined],
        ["What you get", o.get],
        ["When", whenLabel(o)],
        ["Good to know", o.note],
      ].filter(([, v]) => v) as [string, string][])
    : [];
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
            {o.links?.map((l) => (
              <a key={l.url} href={l.url}>
                {l.label}
              </a>
            ))}
            </p>
          )}
          <p className="opps-util">
            {o.deadline && (daysLeft(o) ?? -1) >= 0 && (
              <a href={ics(o)} download={`${o.id}.ics`}>
                <CalendarPlus aria-hidden="true" /> Add deadline to calendar
              </a>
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

/** A one-event calendar file for the application deadline. */
function ics(o: Opportunity) {
  const day = o.deadline!.replace(/-/g, "");
  const next = new Date(Date.parse(o.deadline! + "T00:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const esc = (t: string) => t.replace(/([,;\\])/g, "\\$1");
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UBLDA//Opportunities//EN", "BEGIN:VEVENT",
    `UID:${o.id}@ublda.org`, `DTSTAMP:${day}T000000Z`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${esc(`Deadline: ${o.name}`)}`, `URL:${o.applyUrl ?? o.url}`,
    `DESCRIPTION:${esc(`${o.applyUrl ?? o.url}`)}`,
    "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:One week left", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(body);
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
  big = false,
  wrap = false,
  count,
  children,
}: {
  title: string;
  big?: boolean;
  wrap?: boolean;
  count?: number;
  children: React.ReactNode;
}) {
  const track = useRef<HTMLUListElement>(null);
  const id = useId();
  const [scrolls, setScrolls] = useState(true);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <section
      className={"opps-row" + (big ? " is-big" : "") + (wrap ? " is-wrap" : "")}
      aria-labelledby={`${id}-h`}
    >
      <div className="opps-row-head">
        <h2 id={`${id}-h`}>
          {title}
          {count !== undefined && <span className="opps-count">{count}</span>}
        </h2>
        {!wrap && scrolls && (
          <div className="opps-arrows">
            <button type="button" onClick={() => scroll(-1)} aria-label={`Previous ${title}`}>
              <ArrowLeft aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scroll(1)} aria-label={`Next ${title}`}>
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
