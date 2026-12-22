import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Link2 } from "lucide-react";
import { PageHeading } from "./Editions";
import { closingSoon, opportunities, shortDate } from "./opportunityList";
import { events, isPastEvent } from "../../lib/events";
import "./linksPage.css";

type Row = [label: string, about: string, to: string, tag?: string];

/** The page our Instagram bio and table signs point to. Events and deadlines
    come from the same lists as the rest of the site, so it stays current. */
function groups(): [string, Row[]][] {
  const next = events.find((e) => !isPastEvent(e, Date.now()));
  const due = closingSoon().slice(0, 3);
  return [
    ["Take part", [
      ...(next ? [[next.shortTitle ?? next.title, `${next.date}, ${next.shortLocation ?? next.location}`, `/events#${next.id}`, "Next event"] as Row] : []),
      ["Consulting program", "Hear when Winter 2027 applications open", "/join?program=consulting#sign-up"],
      ["Events", "What we’ve hosted and what comes next", "/events"],
      ["Contact us", "Questions, access needs and ideas for speakers", "/contact"],
    ]],
    ["Closing soon", [
      ...due.map((o) => [o.name, o.hook ?? o.summary, `/opportunities#${o.id}`, `Due ${shortDate(o.deadline!)}`] as Row),
      ["All opportunities", `${opportunities.length} internships, scholarships, conferences and more`, "/opportunities"],
    ]],
    ["Get support", [["Disability resources at U-M", "Accommodations, exams, mental health and money", "/resources"]]],
    ["Know the club", [
      ["Guest speakers", "Our seven speakers from 2026 and their work", "/speakers"],
      ["UBLDA Consulting", "Our first project, with Arc Thrift Stores", "/consulting"],
      ["The board", "Our executive board and consulting team", "/team"],
      ["Partner with us", "Speak, co-host or propose a project", "/partnerships"],
    ]],
    ["Follow", [
      ["Instagram", "@michiganublda", "https://www.instagram.com/michiganublda/"],
      ["LinkedIn", "UBLDA", "https://www.linkedin.com/company/ublda/"],
    ]],
  ];
}

export function LinksPage() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="hub">
      <PageHeading aside="Where to start, what closes soon and how to reach us.">Club links</PageHeading>
      <div className="hub-grid">
        <div className="hub-join">
          <img src="/guests/panel_room.webp" alt="Students at the December panel at Ross" width="1800" height="1013" />
          <div>
            <h2>Join UBLDA</h2>
            <p>Four questions, about a minute. Open to every U-M student.</p>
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
                {rows.map(([label, about, to, tag]) => {
                  const inside = (
                    <>
                      <span>
                        <strong>{label}</strong>
                        <small>{about}</small>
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
