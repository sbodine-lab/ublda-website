import { useEffect, useMemo, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight } from "lucide-react";
import {
  beyondFrame,
  closingSoon,
  countdown,
  eventDates,
  inPerson,
  nextDate,
  niches,
  opportunities,
  shortDate,
  types,
  whenLabel,
  whoLabel,
  type Opportunity,
} from "./opportunityList";
import { Logo } from "./OpportunityLogo";
import { OpportunityPhoto } from "./OpportunityPhoto";
import { atMichigan, programs, sums, weekDates, type Featured } from "./opportunityPicks";

// The opening view of /opportunities. Each section is laid out for what it
// holds: a mosaic, an index of careers, dates, a course list, sums and logos.
// What it features is in opportunityPicks.json, so the page can be refreshed
// without editing it. Every mosaic pick is open to students without a disability.

type Show = (o: Opportunity) => void;
type Photo = NonNullable<Opportunity["photo"]>;
const sumTitles = { everyone: "No disability required", disability: "For students with disabilities" };

/** The sizes for a photo that drifts (.cat-frame img). On a phone its frame is as
    wide as the page, and 2% less keeps the many just over 390 px on the smallest file. */
const sizes = (photo: Photo, wide: (beyond: number) => string) => {
  const beyond = beyondFrame(photo, 1.14);
  return `(max-width: 900px) calc((100vw - 40px) * ${(0.98 * beyond).toFixed(3)}), ${wide(beyond)}`;
};

const due = (o: Opportunity) => nextDate(o) || (o.starts ? [eventDates(o), o.place].filter(Boolean).join(", ") : "");

export function Mosaic({ show, tiles, onTurn }: { show: Show; tiles: Featured["tiles"]; onTurn: () => void }) {
  const [asked, setAsked] = useState(false);
  const another = () => {
    setAsked(true);
    onTurn();
  };
  return (
    <section className="cat-mosaic" aria-labelledby="cat-mosaic-h">
      <div className="cat-top">
        <h2 id="cat-mosaic-h">Featured this week <span>{weekDates()}</span></h2>
        <button type="button" className="opps-more" onClick={another}>Show different picks</button>
      </div>
      <p className="sr-only" role="status">{asked && `Now showing ${tiles.map(({ o }) => o.name).join(", ")}`}</p>
      <ul className={asked ? "is-turned" : undefined}>
        {tiles.map(({ look, o, big }) => (
            <li key={look} className={`is-${look}`}>
              <button type="button" key={o.id} onClick={() => show(o)}>
                {look === "photo" && o.photo && (
                  <span className="cat-frame"><OpportunityPhoto photo={o.photo} sizes={sizes(o.photo, (beyond) => `max(57vw, ${Math.round(710 * beyond)}px)`)} /></span>
                )}
                {(look === "logo" || look === "wide" || look === "tint") && <Logo o={o} box={0} />}
                {big && <span className="cat-big">{big[0]}</span>}
                <span className="cat-text">
                  <span className="cat-hook">{big?.[1] ?? o.hook}</span>
                  <span className="cat-name">{o.name}</span>
                  {due(o) && <span className="cat-due">{due(o)}</span>}
                </span>
              </button>
            </li>
        ))}
      </ul>
    </section>
  );
}

export function FieldIndex({ href, open }: { href: (f: string) => string; open: (e: React.MouseEvent, f: string) => void }) {
  return (
    <section className="cat-fields" aria-labelledby="cat-fields-h">
      <h2 id="cat-fields-h">What do you want to go into?</h2>
      <ul>
        {niches.map(({ field, work }) => (
          <li key={field}>
            <a href={href(field)} onClick={(e) => open(e, field)}>
              <span className="cat-field">{field}</span>
              <span className="cat-work">{work.join(", ")}</span>
              <span className="cat-count">
                {opportunities.filter((o) => o.fields.includes(field)).length}
                <span className="sr-only"> opportunities</span>
              </span>
              <ArrowRight aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Deadlines({ show }: { show: Show }) {
  const soon = useMemo(() => closingSoon().filter((o) => !o.general), []);
  const [all, setAll] = useState(false);
  // The list grows, so sections below need measuring again.
  useEffect(() => ScrollTrigger.refresh(), [all]);
  if (!soon.length) return null;
  return (
    <section className="cat-soon" aria-labelledby="cat-soon-h">
      <h2 id="cat-soon-h">Closing soon</h2>
      <ol id="cat-soon-list">
        {(all ? soon : soon.slice(0, 6)).map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => show(o)}>
              <span className="cat-date">
                <time dateTime={o.deadline}>{shortDate(o.deadline!)}</time>
                <span>{countdown(o.deadline!)}</span>
              </span>
              <span className="cat-name">{o.name}</span>
              <span className="cat-line">{o.hook}</span>
              <span className="cat-who">{whoLabel(o)}</span>
            </button>
          </li>
        ))}
      </ol>
      {soon.length > 6 && (
        <button type="button" className="opps-more" aria-expanded={all} aria-controls="cat-soon-list" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${soon.length}`}
        </button>
      )}
    </section>
  );
}

export function AtMichigan({ show, turn, all }: { show: Show; turn: number; all: () => void }) {
  return (
    <section className="cat-um" aria-labelledby="cat-um-h">
      <div>
        <h2 id="cat-um-h">At Michigan</h2>
        <button type="button" className="opps-more" onClick={all}>
          See all {opportunities.filter((o) => o.michigan).length}<span className="sr-only"> at Michigan</span>
        </button>
      </div>
      <ul>
        {atMichigan(undefined, turn).map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => show(o)}>
              <span className="cat-name">{o.name}</span>
              <span className="cat-line">{o.summary}</span>
              <span className="cat-who">{whenLabel(o)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Sums({ show, turn, all }: { show: Show; turn: number; all: (who: "everyone" | "disability") => void }) {
  return (
    <section className="cat-sums" aria-labelledby="cat-sums-h">
      <h2 id="cat-sums-h">Pay, prizes and scholarships</h2>
      <div>
        {(["everyone", "disability"] as const).map((who) => (
          <div key={who}>
            <h3>{sumTitles[who]}</h3>
            <ul>
              {sums(who, undefined, turn).map(({ o, sum }) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => show(o)}>
                      <span className="cat-sum">{sum.includes("|") && <small>{sum.split("|")[0]} </small>}{sum.split("|").pop()}</span>
                      <span className="cat-name">{o.name}</span>
                      <span className="cat-line">{o.only ? whoLabel(o) : due(o) || whenLabel(o)}</span>
                    </button>
                  </li>
              ))}
            </ul>
            <button type="button" className="opps-more" onClick={() => all(who)}>
              {who === "everyone" ? "See all paid or funded" : "See all scholarships"}<span className="sr-only">, {sumTitles[who].toLowerCase()}</span>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Agenda({ show, lead, all }: { show: Show; lead: Featured["lead"]; all: () => void }) {
  const events = useMemo(() => inPerson(), []);
  const rest = events.filter((o) => o !== lead).slice(0, 7);
  if (!events.length) return null;
  return (
    <section className={lead ? "cat-agenda" : "cat-agenda is-plain"} aria-labelledby="cat-agenda-h">
      <h2 id="cat-agenda-h">Go in person</h2>
      {lead?.photo && (
        <button type="button" className="cat-lead" onClick={() => show(lead)}>
          <span className="cat-frame"><OpportunityPhoto photo={lead.photo} sizes={sizes(lead.photo, (beyond) => `${Math.round(55 * beyond)}vw`)} lazy /></span>
          <span className="cat-hook">{lead.hook}</span>
          <span className="cat-name">{lead.name}</span>
          <span className="cat-due">{eventDates(lead)}, {lead.place}</span>
        </button>
      )}
      <div>
        <ol>
          {rest.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => show(o)}>
                <time dateTime={o.starts}>{o.dates ?? shortDate(o.starts!)}</time>
                <span className="cat-name">{o.name}</span>
                <span className="cat-line">{o.place}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="opps-more" onClick={all}>See all events</button>
      </div>
    </section>
  );
}

export function Employers({ show, turn, all }: { show: Show; turn: number; all: () => void }) {
  return (
    <section className="cat-logos" aria-labelledby="cat-logos-h">
      <h2 id="cat-logos-h">For people with disabilities</h2>
      <ul>
        {programs(undefined, turn).map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => show(o)}>
              <Logo o={o} box={2.1} />
              <span className="cat-name">{o.name}</span>
              <span className="cat-line">{o.hook}</span>
              <span className="cat-who">{whoLabel(o)}</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="opps-more" onClick={all}>
        See all {opportunities.filter((o) => o.open === "Disabled students" || o.open === "Specific disability").length}
        <span className="sr-only"> for people with disabilities</span>
      </button>
    </section>
  );
}

export function FullIndex({ order, show, all }: { order: (a: Opportunity, b: Opportunity) => number; show: Show; all: (type: string) => void }) {
  return (
    <section className="cat-index" aria-labelledby="cat-index-h">
      <h2 id="cat-index-h">Browse all {opportunities.length}</h2>
      <div>
        {types.map((type) => {
          const items = opportunities.filter((o) => o.type === type).sort((a, b) => Number(a.general ?? 0) - Number(b.general ?? 0) || order(a, b));
          if (!items.length) return null;
          return (
            <section key={type} aria-label={type}>
              <h3>{type}</h3>
              <ul>
                {items.slice(0, 5).map((o) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => show(o)}>{o.name}</button>
                  </li>
                ))}
              </ul>
              {items.length > 5 && (
                <button type="button" className="opps-all" onClick={() => all(type)}>
                  See all {items.length}<span className="sr-only"> in {type}</span>
                </button>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}

/** Photos on the opening view carry their credit here and in the write-up. */
export function PhotoCredits({ tiles, lead }: Featured) {
  const shown = [tiles.find((t) => t.look === "photo")?.o, lead].filter((o) => o !== undefined);
  // Two photos from one source share a line. Each write-up credits its own.
  const used = shown.filter(({ photo }, i) => shown.findIndex((o) => o.photo!.credit === photo!.credit && o.photo!.license === photo!.license) === i);
  if (!used.length) return null;
  return (
    <span className="cat-credits">
      Photos:{" "}
      {used.map((o, i) => (
        <span key={o.id}>
          {i > 0 && "; "}
          <a href={o.photo!.url}>{o.photo!.credit}</a>, <a href={o.photo!.licenseUrl}>{o.photo!.license}</a>
        </span>
      ))}
    </span>
  );
}
