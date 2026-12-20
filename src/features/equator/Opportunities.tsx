import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { opportunities, rows } from "./opportunityList";
import "./opportunities.css";

// A browsable catalog of disability and business opportunities: a category bar
// up top, then one horizontally scrolling row of photo cards per category.
// Every entry links to the organization's own page.
export function Opportunities() {
  const [filter, setFilter] = useState<string>("All");
  const shown = filter === "All" ? rows : rows.filter((r) => r.title === filter);
  return (
    <div className="opps">
      <header className="opps-hero">
        <h1>
          Change your life. <em>Change the lives of others.</em>
        </h1>
        <p>Fellowships, paid internships, pitch competitions and conferences in disability and business.</p>
      </header>
      <nav className="opps-bar" aria-label="Filter by category">
        {["All", ...rows.map((r) => r.title)].map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={filter === t}
            onClick={() => setFilter(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      {shown.map((row) => (
        <Row key={row.title} title={row.title} image={row.image}
          items={opportunities.filter((o) => o.category === row.title)} />
      ))}
      <p className="opps-note">
        Know something that belongs here?{" "}
        <a href="/resources#feedback">Tell us</a>.
      </p>
    </div>
  );
}

function Row({
  title,
  items,
  image,
}: {
  title: string;
  items: typeof opportunities;
  image: (i: number) => string;
}) {
  const track = useRef<HTMLUListElement>(null);
  const id = useId();
  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };
  if (!items.length) return null;
  return (
    <section className="opps-row" aria-labelledby={`${id}-h`}>
      <div className="opps-row-head">
        <h2 id={`${id}-h`}>{title}</h2>
        <div className="opps-arrows">
          <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} back`}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} forward`}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul ref={track} className="opps-track">
        {items.map((o, i) => (
          <li key={o.url + o.name}>
            <a href={o.url} className="opps-card">
              <span className="opps-img">
                <img src={image(i)} alt="" loading="lazy" decoding="async" />
                {o.when && <span className="opps-when">{o.when}</span>}
              </span>
              {o.hook && <span className="opps-hook">{o.hook}</span>}
              <span className="opps-name">
                {o.name}
                <ArrowUpRight aria-hidden="true" />
              </span>
              <span className="opps-sum">{o.summary}</span>
              <span className="opps-host">{new URL(o.url).hostname.replace(/^www\./, "")}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
