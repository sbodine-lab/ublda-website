import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { PageHeading } from "./Editions";
import { closingSoon, shortDate } from "./opportunityList";
import { events, isPastEvent } from "../../lib/events";
import { BLDA_URL, FILM_URL, OCCB_URL } from "./content";
import "./linksPage.css";

type Row = [label: string, to: string, about?: string, tag?: string];

/** The page our Instagram bio and table signs point to. Events and deadlines
    come from the same lists as the rest of the site, so it stays current. */
function groups(): [string, Row[]][] {
  const next = events.find((e) => !isPastEvent(e, Date.now()));
  const due = closingSoon().slice(0, 3);
  return [
    ["Take part", [
      ...(next ? [[next.shortTitle ?? next.title, `/events#${next.id}`, `${next.date}, ${next.shortLocation ?? next.location}`, "Next event"] as Row] : []),
      ["Consulting interest form", "/join?program=consulting#sign-up", "Winter 2027 applications are not open yet"],
      ["Events", "/events"],
      ["Contact us", "/contact"],
    ]],
    ["Closing soon", [
      ...due.map((o) => [o.name, `/opportunities#${o.id}`, undefined, `Due ${shortDate(o.deadline!)}`] as Row),
      ["All opportunities", "/opportunities"],
    ]],
    ["Community", [
      ["Networking and campus clubs", "/community"],
      ["Resilience Revealed", FILM_URL, "Zach Damon’s film on disability rights in Ann Arbor"],
    ]],
    ["Support", [["Disability resources at U-M", "/resources"]]],
    ["Club", [
      ["Guest speakers", "/speakers"],
      ["UBLDA Consulting", "/consulting"],
      ["Executive board", "/team"],
      ["Partner with us", "/partnerships"],
      ["Business Leaders for Diverse Abilities", BLDA_URL, "The disability affinity club for Ross MBA students"],
      ["Office of Community, Culture and Belonging", OCCB_URL, "The Michigan Ross office that has sponsored most of our events"],
    ]],
    ["Follow", [
      ["Instagram", "https://www.instagram.com/michiganublda/"],
      ["LinkedIn", "https://www.linkedin.com/company/ublda/"],
    ]],
  ];
}

export function LinksPage() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="hub">
      <PageHeading>Club links</PageHeading>
      <div className="hub-grid">
        <div className="hub-join">
          <div>
            <h2>Join UBLDA</h2>
            <p>Open to every U-M student.</p>
            <Link to="/join#sign-up">Sign up</Link>
            <button type="button" onClick={() => navigator.clipboard?.writeText(`${location.origin}/links`).then(() => setCopied(true))}>
              {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
              <span aria-live="polite">{copied ? "Link copied" : "Copy this page’s link"}</span>
            </button>
          </div>
        </div>
        <div>
          {groups().map(([title, rows]) => (
            <section key={title} aria-label={title}>
              <h2>{title}</h2>
              <ul>
                {rows.map(([label, to, about, tag]) => {
                  const inside = (
                    <>
                      <span>
                        <strong>{label}</strong>
                        {about && <small>{about}</small>}
                      </span>
                      {tag && <em>{tag}</em>}
                      <ArrowUpRight aria-hidden="true" />
                    </>
                  );
                  return <li key={to}>{to.startsWith("/") ? <Link to={to}>{inside}</Link> : <a href={to}>{inside}</a>}</li>;
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
