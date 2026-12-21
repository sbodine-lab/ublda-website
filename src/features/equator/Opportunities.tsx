import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from "lucide-react";
import {
  categories,
  closingSoon,
  daysLeft,
  featuredIds,
  opportunities,
  shortDate,
  type Opportunity,
} from "./opportunityList";
import "./opportunities.css";

// A front page of programs worth applying to. Every card opens our own short
// write-up first, with buttons out to the organization's application.
const byId = new Map(opportunities.map((o) => [o.id, o]));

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
        <img src={o.logo} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="opps-tile-text is-mark">{o.mark ?? o.org ?? o.name}</span>
      )}
    </span>
  );
}

export function Opportunities() {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Opportunity | null>(null);
  const [allSoon, setAllSoon] = useState(false);
  const soon = useMemo(() => closingSoon(), []);
  const q = query.trim().toLowerCase();
  const matches = (o: Opportunity) =>
    !q || [o.name, o.org, o.hook, o.summary, o.writeup, o.get, o.who, o.category, o.note, o.tags].some((t) => t?.toLowerCase().includes(q));
  const shown = categories.filter((c) => filter === "All" || filter === c);
  const browsing = filter === "All" && !q;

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
      <h1 className="opps-title">Paid work, funding and networks.</h1>
      {browsing && (
        <Shelf title="Featured" big>
          {featuredIds.map((id, i) => {
            const o = byId.get(id);
            return o ? (
              <li key={id}>
                <button type="button" className={`opps-feature tone-${i % 3}`} onClick={() => show(o)}>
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
      <div className="opps-tools">
        <label className="opps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search opportunities</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
          />
        </label>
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
          .sort((a, b) => Number(notOpen(a)) - Number(notOpen(b)));
        return items.length ? (
          <Shelf key={title} title={title} count={items.length} wrap={!browsing}>
            {items.map((o) => (
              <li key={o.id}>
                <button type="button" className={notOpen(o) ? "opps-card is-later" : "opps-card"} onClick={() => show(o)}>
                  <Mark o={o} />
                  <span className="opps-name">{o.name}</span>
                  {(o.get || o.hook) && <span className="opps-get">{o.hook || o.get}</span>}
                  {o.when && <span className="opps-when">{brief(whenLabel(o))}</span>}
                </button>
              </li>
            ))}
          </Shelf>
        ) : null;
      })}
      {!opportunities.some((o) => matches(o) && (filter === "All" || o.category === filter)) && (
        <p className="opps-empty" role="status">
          Nothing matches “{query}”{filter !== "All" ? ` in ${filter}` : ""}.
        </p>
      )}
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
          {o.verify && <p className="opps-note">Confirm dates on the program page.</p>}
        </article>
      )}
    </dialog>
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
