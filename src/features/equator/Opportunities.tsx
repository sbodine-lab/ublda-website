import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { featured, logos, opportunities, rows, type Opportunity } from "./opportunityList";
import "./opportunities.css";

// Laid out like a streaming or app-store front page: one large featured
// carousel, then a shelf of smaller cards per category. Every card links to
// the organization's own page.
const byName = new Map(opportunities.map((o) => [o.name, o]));

export function Opportunities() {
  const [filter, setFilter] = useState("All");
  const shown = filter === "All" ? rows : rows.filter((r) => r.title === filter);
  return (
    <div className="opps">
      <h1 className="opps-title">Change your life. Change the lives of others.</h1>
      {filter === "All" && (
        <Shelf title="Featured" big>
          {featured.map(({ name, image }) => {
            const o = byName.get(name)!;
            return (
              <li key={name}>
                <a href={o.url} className="opps-feature">
                  <img src={image} alt="" loading="eager" decoding="async" />
                  <span className="opps-feature-text">
                    {logos[o.name] && (
                      <span className={logos[o.name].dark ? "opps-chip is-dark" : "opps-chip"}>
                        <img src={logos[o.name].src} alt="" />
                      </span>
                    )}
                    {o.hook && <span className="opps-hook">{o.hook}</span>}
                    <span className="opps-feature-name">{o.name}</span>
                    {o.when && <span className="opps-feature-when">{o.when}</span>}
                  </span>
                </a>
              </li>
            );
          })}
        </Shelf>
      )}
      <nav className="opps-bar" aria-label="Filter by category">
        {["All", ...rows.map((r) => r.title)].map((t) => (
          <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(t)}>
            {t}
          </button>
        ))}
      </nav>
      {shown.map((row) => {
        const items = opportunities.filter((o) => o.category === row.title);
        return items.length ? (
          <Shelf key={row.title} title={row.title}>
            {items.map((o) => (
              <Card key={o.url + o.name} o={o} />
            ))}
          </Shelf>
        ) : null;
      })}
    </div>
  );
}

function Card({ o }: { o: Opportunity }) {
  const logo = logos[o.name];
  return (
    <li>
      <a href={o.url} className="opps-card">
        <span className={logo?.dark ? "opps-tile is-dark" : "opps-tile"}>
          {logo ? (
            <img src={logo.src} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className="opps-tile-text">University of Michigan</span>
          )}
        </span>
        <span className="opps-name">{o.name}</span>
        {o.when && <span className="opps-when">{o.when}</span>}
      </a>
    </li>
  );
}

function Shelf({ title, big = false, children }: { title: string; big?: boolean; children: React.ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const id = useId();
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };
  return (
    <section className={big ? "opps-row is-big" : "opps-row"} aria-labelledby={`${id}-h`}>
      <div className="opps-row-head">
        <h2 id={`${id}-h`}>{title}</h2>
        <div className="opps-arrows">
          <button type="button" onClick={() => scroll(-1)} aria-label={`Previous ${title}`}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={`Next ${title}`}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul ref={track} className="opps-track">
        {children}
      </ul>
    </section>
  );
}
