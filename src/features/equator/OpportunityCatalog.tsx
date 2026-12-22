import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  applyBy,
  closingSoon,
  countdown,
  eventDates,
  inPerson,
  niches,
  opportunities,
  passed,
  shortDate,
  types,
  whoLabel,
  type Opportunity,
} from "./opportunityList";
import { Logo } from "./OpportunityLogo";

// The opening view of /opportunities. Each section is laid out for what it
// holds: a mosaic, an index of careers, dates, a course list, sums and logos.
// Picks share one theme, disability and accessibility in business. They are ids, and anything past its deadline drops out by itself.

const byId = new Map(opportunities.map((o) => [o.id, o]));
const pick = (ids: string[], most = ids.length) =>
  ids.map((id) => byId.get(id)).filter((o): o is Opportunity => Boolean(o) && !passed(o!)).slice(0, most);

type Show = (o: Opportunity) => void;

/** Every tile is open to students without a disability. Later ids stand in once earlier ones close. */
const mosaic: { look: string; big?: Record<string, [sum: string, text: string]>; ids: string[] }[] = [
  { look: "photo", ids: ["la28-games-time-volunteer-program"] },
  {
    look: "sum",
    big: {
      "disability-in-global-conference-expo": ["990", "companies at the largest disability business conference"],
      "disability-belongs-leadership-program": ["$20 an hour", "Remote fellowship at a national disability nonprofit"],
    },
    ids: ["disability-in-global-conference-expo", "disability-belongs-leadership-program"],
  },
  { look: "logo", ids: ["axe-con-2027", "john-slatin-accessu-2027", "accesscomputing-student-team"] },
  { look: "words", ids: ["easterseals-disability-film-challenge", "m-enabling-summit"] },
  { look: "tint", ids: ["remarkable-launcher-2027", "disability-tech-business-accelerator"] },
  { look: "wide", ids: ["teach-access-student-academy-2027", "global-accessibility-awareness-day-gaad", "accesscomputing-student-team"] },
  { look: "read", ids: ["disability-as-a-source-of-competitive-advantage-hbr"] },
];

const atMichigan = [
  "mdisability-summer-internship-program",
  "ublda-consulting",
  "um-accessibility-challenge",
  "u-m-council-for-disability-concerns",
  "disability-studies-minor",
  "u-m-adaptive-sports-and-fitness",
];

const sums: { title: string; who: "everyone" | "disability"; rows: [string, string][] }[] = [
  {
    title: "No disability required",
    who: "everyone",
    rows: [
      ["mdisability-summer-internship-program", "$4,000"],
      ["afb-digital-accessibility-bootcamp", "$3,000"],
      ["easterseals-disability-film-challenge", "2026 grant|$2,000"],
      ["disability-belongs-leadership-program", "Per hour|$20"],
    ],
  },
  {
    title: "For students with disabilities",
    who: "disability",
    rows: [
      ["afb-scholars-program", "$20,000"],
      ["nfb-scholarship-program", "$10,000"],
      ["tony-coelho-media-scholarship", "$5,625"],
      ["oar-postsecondary-scholarships", "$3,000"],
    ],
  },
];

const employers = [
  "goldman-sachs-neurodiversity-hiring-initiative",
  "microsoft-neurodiversity-hiring-program",
  "jpmorganchase-autism-at-work",
  "sap-autism-at-work",
  "lime-connect-fellowship-program",
  "disability-in-nextgen-leaders",
  "aapd-fall-internship-program",
  "wells-fargo-neurodiversity-program",
];

function due(o: Opportunity) {
  const by = applyBy(o);
  if (o.opens && o.opens > new Date().toISOString().slice(0, 10)) return `Opens ${shortDate(o.opens)}`;
  if (by) return `${o.type === "Events" ? "Register" : "Apply"} by ${shortDate(by)}`;
  if (o.starts) return [eventDates(o), o.place].filter(Boolean).join(", ");
  return "";
}

export function Mosaic({ show }: { show: Show }) {
  return (
    <section className="cat-mosaic" aria-labelledby="cat-mosaic-h">
      <h2 id="cat-mosaic-h">Every student can work on disability in business</h2>
      <ul>
        {mosaic.map(({ look, ids, big }) => {
          const [o] = pick(ids, 1);
          if (!o) return null;
          return (
            <li key={look} className={`is-${look}`}>
              <button type="button" onClick={() => show(o)}>
                {look === "photo" && o.photo && (
                  <img src={o.photo.src} alt="" width={o.photo.width} height={o.photo.height} style={{ objectPosition: o.photo.focus }} />
                )}
                {(look === "logo" || look === "wide" || look === "tint") && o.logo && <Logo o={o} box={0} />}
                {big?.[o.id] && <span className="cat-big">{big[o.id][0]}</span>}
                <span className="cat-text">
                  <span className="cat-hook">{big?.[o.id]?.[1] ?? o.hook}</span>
                  <span className="cat-name">{o.name}</span>
                  {due(o) && <span className="cat-due">{due(o)}</span>}
                </span>
              </button>
            </li>
          );
        })}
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

export function AtMichigan({ show, all }: { show: Show; all: () => void }) {
  return (
    <section className="cat-um" aria-labelledby="cat-um-h">
      <div>
        <h2 id="cat-um-h">At Michigan</h2>
        <button type="button" className="opps-more" onClick={all}>
          See all {opportunities.filter((o) => o.michigan).length}<span className="sr-only"> at Michigan</span>
        </button>
      </div>
      <ul>
        {pick(atMichigan).map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => show(o)}>
              <span className="cat-name">{o.name}</span>
              <span className="cat-line">{o.summary}</span>
              <span className="cat-who">{o.when}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Sums({ show, all }: { show: Show; all: (who: "everyone" | "disability") => void }) {
  return (
    <section className="cat-sums" aria-labelledby="cat-sums-h">
      <h2 id="cat-sums-h">Pay, prizes and scholarships</h2>
      <div>
        {sums.map(({ title, who, rows }) => (
          <div key={who}>
            <h3>{title}</h3>
            <ul>
              {rows.map(([id, sum]) => {
                const [o] = pick([id]);
                return o ? (
                  <li key={id}>
                    <button type="button" onClick={() => show(o)}>
                      <span className="cat-sum">{sum.includes("|") && <small>{sum.split("|")[0]} </small>}{sum.split("|").pop()}</span>
                      <span className="cat-name">{o.name}</span>
                      <span className="cat-line">{o.only ? whoLabel(o) : due(o) || o.when}</span>
                    </button>
                  </li>
                ) : null;
              })}
            </ul>
            <button type="button" className="opps-more" onClick={() => all(who)}>
              {who === "everyone" ? "See all paid or funded" : "See all scholarships"}<span className="sr-only">, {title.toLowerCase()}</span>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Agenda({ show, all }: { show: Show; all: () => void }) {
  const events = useMemo(() => inPerson(), []);
  const lead = events.find((o) => o.id === "disability-policy-seminar-2027") ?? events.find((o) => o.photo && o.id !== "la28-games-time-volunteer-program");
  const rest = events.filter((o) => o !== lead).slice(0, 7);
  if (!events.length) return null;
  return (
    <section className="cat-agenda" aria-labelledby="cat-agenda-h">
      {lead?.photo && (
        <button type="button" className="cat-lead" onClick={() => show(lead)}>
          <img src={lead.photo.src} alt="" width={lead.photo.width} height={lead.photo.height} loading="lazy" style={{ objectPosition: lead.photo.focus }} />
          <span className="cat-hook">{lead.hook}</span>
          <span className="cat-name">{lead.name}</span>
          <span className="cat-due">{eventDates(lead)}, {lead.place}</span>
        </button>
      )}
      <div>
        <h2 id="cat-agenda-h">Go in person</h2>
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

export function Employers({ show, all }: { show: Show; all: () => void }) {
  return (
    <section className="cat-logos" aria-labelledby="cat-logos-h">
      <h2 id="cat-logos-h">For students with disabilities</h2>
      <ul>
        {pick(employers).map((o) => (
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
export function PhotoCredits() {
  const used = pick(["la28-games-time-volunteer-program", "disability-policy-seminar-2027"]);
  return (
    <span>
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
