import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { SiteForm } from "./SiteForm";
import { board } from "./content";
import { TeamGrid } from "./TeamGrid";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { CONTACT_PROMPTS, CONTACT_TOPICS } from "../../lib/siteForms";
import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";
import { useFlightStatus } from "../../pages/consulting/flight/status";

// The courtyard photograph in two layers, so the camera can rise past the
// building into the sky. Made by scripts/images/split-ross-sky.py.
function RossLayer({ name }: { name: "sky" | "building" }) {
  const file = `/consulting/ross-split-${name}-`;
  const wide = (type: string) =>
    name === "sky" ? `${file}1600.${type}` : `${file}1600.${type} 1600w, ${file}2200.${type} 2200w`;
  return (
    <picture className={`ross-layer ross-${name}`}>
      <source media="(max-width:767px)" type="image/avif" srcSet={`${file}mobile.avif`} />
      <source media="(max-width:767px)" srcSet={`${file}mobile.webp`} />
      <source type="image/avif" srcSet={wide("avif")} sizes="100vw" />
      <img src={`${file}1600.webp`} srcSet={wide("webp")} sizes="100vw" alt="" fetchPriority="high" />
    </picture>
  );
}
export function Scene() {
  // The flight draws all of this again behind the page. These pictures are the
  // first view, and stay where it can't be drawn.
  const status = useFlightStatus();
  return (
    <section className="scene scene-program" id="our-story">
      <div className="scene-screen">
        <div className="scene-cover" data-sky={status}>
          <RossLayer name="sky" />
          <div className="ross-calm" />
          <div className="ross-haze" />
          <RossLayer name="building" />
        </div>
        <div className="scene-opening">
          <h1>
            <span>
              UBLDA{" "}
              <br />
              Consulting
            </span>{" "}
            <span>
              A student consulting team{" "}
              <br />
              at Michigan Ross.
            </span>
          </h1>
        </div>
        <article className="scene-panel">
          <div>
            <h2>
              We work with <span className="keep">disability-forward</span>{" "}
              organizations and with companies that want to be more accessible to
              employees and&nbsp;customers.
            </h2>
            <p className="scene-next">
              In Winter 2027 our client is a large consumer brands company.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}

export function PageHeading({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="edition-title">
      <h1>{children}</h1>
      {aside && <p>{aside}</p>}
    </div>
  );
}

// On the club's team page the project managers appear once, on the board.
const boardWithProjects = board.map((person) =>
  LEADERS.some(({ name }) => name === person.name)
    ? { ...person, program: "Consulting project manager" }
    : person,
);

export function Roster({ program = false }: { program?: boolean }) {
  return (
    <div className="roster">
      {!program && <PageHeading>Our team</PageHeading>}
      {!program && (
        <section id="team" className="ledger">
          <div>
            <h2>Executive board</h2>
          </div>
          <div>
            <TeamGrid people={boardWithProjects} />
          </div>
        </section>
      )}
      <section className="ledger" id="consulting-team">
        <div>
          <h2>{program ? "Fall 2026" : "Consulting"}</h2>
          {!program && <p>Fall 2026</p>}
        </div>
        <div>
          <TeamGrid people={program ? [...LEADERS, ...CONSULTANTS] : CONSULTANTS} />
        </div>
      </section>
    </div>
  );
}

const topicFor: Record<string, string> = {
  join: CONTACT_TOPICS[0], access: CONTACT_TOPICS[1], speaker: CONTACT_TOPICS[2], opportunity: CONTACT_TOPICS[3], barrier: "Report a barrier", privacy: "Privacy request",
};
export function Contact() {
  const { search } = useLocation();
  const topic = topicFor[new URLSearchParams(search).get("topic") ?? ""] ?? "";
  return (
    <div className="report">
      <PageHeading>{CONTACT_PROMPTS[topic]?.title ?? "Contact UBLDA"}</PageHeading>
      <section className="report-grid write contact" id="write" aria-label="Write to us">
        <div className="sform-card">
          <SiteForm key={topic} id="contact" fixed={topic ? { topic } : undefined} />
        </div>
        <div>
          <ul className="desk">
            {topic && (
              <li>
                <strong>Something else?</strong>
                <Link to="/contact#write">Send a message</Link>
              </li>
            )}
            {!topic && <>
            <li>
              <strong>Bring us a project or an event</strong>
              <Link to="/partnerships">Corporate relations</Link>
            </li>
            <li>
              <strong>Hear about our next event</strong>
              <Link to="/join">Join UBLDA</Link>
            </li>
            <li>
              <strong>Leave the email list</strong>
              <a href={REMOVAL_FORM_URL}>Unsubscribe</a>
            </li>
            <li>
              <strong>Visit</strong>
              Ross School of Business
              <br />
              701 Tappan Avenue, Ann Arbor
            </li>
            </>}
          </ul>
        </div>
      </section>
    </div>
  );
}
