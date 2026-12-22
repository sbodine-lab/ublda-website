import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { SiteForm } from "./SiteForm";
import { GuidedForm } from "./GuidedForm";
import { MeetTheClubs, RecruitingTimeline } from "./Recruiting";
import "./join.css";
import { useMotionPaused } from "./motionPreference";
import { board } from "./content";
import { TeamGrid } from "./TeamGrid";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { CONTACT_PROMPTS, CONTACT_TOPICS, type Values } from "../../lib/siteForms";
import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";

// The courtyard photograph in two layers, so the camera can rise past the
// building into the sky. Made by scripts/images/split-ross-sky.py.
function RossLayer({ name }: { name: "sky" | "building" }) {
  const file = `/consulting/ross-split-${name}-`;
  return (
    <picture className={`ross-layer ross-${name}`}>
      <source media="(max-width:767px)" srcSet={`${file}mobile.webp`} />
      <img
        src={`${file}1600.webp`}
        srcSet={`${file}1600.webp 1600w, ${file}2478.webp 2478w`}
        sizes="100vw"
        alt=""
        fetchPriority="high"
      />
    </picture>
  );
}

/** The opening of the consulting site. */
export function Scene() {
  return (
    <section className="scene scene-program" id="our-story">
      <div className="scene-screen">
        <div className="scene-cover">
          <RossLayer name="sky" />
          <div className="ross-calm" />
          <RossLayer name="building" />
          <div className="ross-haze" />
        </div>
        <div className="scene-opening">
          <h1>
            <span>
              UBLDA
              <br />
              Consulting
            </span>
            <span>
              A student consulting team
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
              employees and customers.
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
      <PageHeading>
        {program ? (
          <>
            Consulting
            <br />
            team
          </>
        ) : (
          <>
            Our team
          </>
        )}
      </PageHeading>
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
          <h2>Consulting</h2>
          <p>Fall 2026</p>
        </div>
        <div>
          <TeamGrid people={program ? [...LEADERS, ...CONSULTANTS] : CONSULTANTS} />
        </div>
      </section>
    </div>
  );
}

const programs = [
  ["Membership", "Speaker events and club meetings. No application."],
  ["Consulting", "Work on a client’s question. Applications are not open yet."],
];
export function Membership() {
  const [program, setProgram] = useState(() => new URLSearchParams(location.search).get("program") === "consulting");
  // Answers carry over when someone switches between the two.
  const [answers, setAnswers] = useState<Values>({});
  return (
    <div className="joinup">
      <div className="edition-title">
        <div>
          <h1>Join UBLDA</h1>
          <p>U-M undergraduates in any major can join, with or without a disability. <Link to="/#why-join">Why join?</Link></p>
        </div>
        <MeetTheClubs />
      </div>
      <div className="joinup-form" id="sign-up">
        <fieldset className="joinup-ways">
          <legend className="eq-sr-only">What would you like to join?</legend>
          {programs.map(([title, blurb], i) => (
            <label key={title}>
              <input type="radio" name="program" checked={program === !!i} onChange={() => setProgram(!!i)} />
              <span>
                <strong>{title}</strong>
                {blurb}
              </span>
            </label>
          ))}
        </fieldset>
        {program && <h2 className="joinup-title">Consulting interest form</h2>}
        <GuidedForm key={String(program)} id={program ? "consulting" : "membership"} start={answers} onChange={setAnswers} />
      </div>
      {program && <RecruitingTimeline />}
      <div className="joinup-more">
        <figure>
          <img src="/guests/lloyd_wide.webp" alt="UBLDA members after a fireside chat" loading="lazy" />
        </figure>
        <Link to="/events">
          <h2>Come to our events</h2>
          <ArrowUpRight aria-hidden="true" />
        </Link>
        <Link to="/opportunities">
          <h2>Find an opportunity</h2>
          <ArrowUpRight aria-hidden="true" />
        </Link>
        <Link to="/consulting/work">
          <h2>See our consulting work</h2>
          <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
const ways: [title: string, copy: string][] = [
  ["Recruit our members", "Tell students who care about disability inclusion where they can work with you."],
  ["Speak with students", "Walk students through a decision that changed how you hire or who you serve."],
  ["Sponsor or co-host an event", "Help us put on a panel or workshop at Michigan Ross."],
  ["Propose a consulting project", "Give our student consulting team a question to research."],
];
export function Partnerships() {
  const paused = useMotionPaused();
  const [way, setWay] = useState("");
  // Changing the choice keeps what is typed. A sent form starts again.
  const [round, setRound] = useState(0);
  const sent = useRef(false);
  const pick = (title: string) => {
    const again = sent.current;
    sent.current = false;
    flushSync(() => {
      setWay(title);
      if (again) setRound(round + 1);
    });
    document.getElementById("write")?.scrollIntoView({ behavior: paused ? "instant" : "smooth" });
    document.querySelector<HTMLElement>("#write textarea")?.focus({ preventScroll: true });
  };
  return (
    <div className="report">
      <PageHeading aside="For companies and nonprofits.">Corporate relations</PageHeading>
      <div className="report-grid partner-ways">
        <div>
          <span className="folio">01</span>
          <h2>Ways to work with us</h2>
        </div>
        <div>
          {ways.map(([title, copy]) => (
            <button key={title} type="button" onClick={() => pick(title)}>
              <span>
                <strong>{title}</strong>
                {copy}
              </span>
              <ArrowUpRight aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <section className="report-grid write" id="write" aria-labelledby="write-h">
        <div>
          <span className="folio">02</span>
          <h2 id="write-h">Tell us what you have in mind</h2>
        </div>
        <div className="sform-card">
          <SiteForm key={round} id="partner" preset={{ way }} onDone={() => (sent.current = true)} />
        </div>
      </section>
    </div>
  );
}

const topicFor: Record<string, string> = {
  join: CONTACT_TOPICS[0], access: CONTACT_TOPICS[1], speaker: CONTACT_TOPICS[2], opportunity: CONTACT_TOPICS[3], privacy: "Privacy request",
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
              <strong>Leave the member list</strong>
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
