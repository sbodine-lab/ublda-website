import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { SiteForm } from "./SiteForm";
import { EmailList } from "./EmailList";
import { GuidedForm } from "./GuidedForm";
import { MeetTheClubs, RecruitingTimeline } from "./Recruiting";
import "./join.css";
import { useMotionPaused } from "./motionPreference";
import { BLDA_URL, board } from "./content";
import { TeamPhotos } from "./BoardPhotos";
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

export function Scene({ program = false }: { program?: boolean }) {
  const panels = program
    ? [
        [
          "",
          <>
            We work with <span className="keep">disability-forward</span>{" "}
            organizations and with companies that have questions about
            accessibility.
          </>,
        ],
      ]
    : [
        [
          "What we do",
          "We bring in speakers, run a student consulting team and connect students with Ross MBAs.",
          "Our consulting team grew out of a talk. After Lloyd Lewis, CEO of Arc Thrift Stores, spoke with our members in April, he asked whether Arc University, the classes his employees take at work, could reach people across the country. Our analysts took up that question in fall 2026.",
        ],
        [
          "Idea",
          "What works for people with disabilities often works for everyone.",
          "Curb cuts were built for wheelchair users. People with strollers, carts and suitcases use them too. Hiring, products and workplaces can work the same way when access is planned early.",
          "The curb-cut effect: Angela Glover Blackwell, Stanford Social Innovation Review, 2017",
        ],
        [
          "Michigan Ross",
          "We are the undergraduate counterpart to Business Leaders for Diverse Abilities, the MBA club at Ross.",
          "BLDA is the disability affinity club for Ross MBA students and runs RossAbilities, a yearly conference on accessibility and business. At our December panel, Rashi Wathore, BLDA’s VP of Finance, joined a filmmaker, a professor and a Michigan Supreme Court justice to discuss hiring and disability at work.",
        ],
      ];
  return (
    <section
      className={"scene " + (program ? "scene-program" : "scene-about")}
      id="our-story"
    >
      <div className="scene-screen">
        <div className="scene-cover">
          {program ? (
            <>
              <RossLayer name="sky" />
              <div className="ross-calm" />
              <RossLayer name="building" />
              <div className="ross-haze" />
            </>
          ) : (
            <div>
              <img src="/consulting/diag-2400.webp" alt="" />
            </div>
          )}
        </div>
        <div className="scene-opening">
          {program ? (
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
          ) : (
            <>
              <h1 className="eq-sr-only">About UBLDA</h1>
              <p>
                UBLDA stands for Undergraduate Business Leaders for Diverse
                Abilities. We are a student club at Michigan Ross building
                community, awareness and advocacy around disability in business.
              </p>
            </>
          )}
        </div>
        {panels.map(([label, title, copy, source], i) => (
          <article className="scene-panel" key={i}>
            {label && <span className="folio">{label}</span>}
            <div>
              <h2>{title}</h2>
              {copy && <p>{copy}</p>}
              {program && (
                <p className="scene-next">
                  In Winter 2027 our client is a large consumer brands company.
                </p>
              )}
              {!program && i === 2 && (
                <p>
                  <a href={BLDA_URL}>Visit BLDA</a>
                </p>
              )}
              {source && <small className="scene-source">{source}</small>}
              {!program && i === 0 && (
                <img src="/guests/lewis.webp" alt="Lloyd Lewis" />
              )}
              {!program && i === 2 && (
                <img src="/guests/wathore.webp" alt="Rashi Wathore" />
              )}
            </div>
          </article>
        ))}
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
            <span className="folio">01</span>
            <h2>Executive board</h2>
          </div>
          <div>
            <TeamGrid people={boardWithProjects} />
            <TeamPhotos />
          </div>
        </section>
      )}
      <section className="ledger" id="consulting-team">
        <div>
          {!program && <span className="folio">02</span>}
          <h2>Consulting</h2>
          <p>Fall 2026</p>
          <Link to="/consulting/work">Our Arc Thrift project</Link>
        </div>
        <div>
          <TeamGrid people={program ? [...LEADERS, ...CONSULTANTS] : CONSULTANTS} />
          <Link to="/consulting/apply">Winter 2027 recruitment</Link>
        </div>
      </section>
    </div>
  );
}

const programs = [
  ["Membership", "Speaker events and club meetings. No application."],
  ["Consulting", "Undergraduates only. Work on a client’s question. Applications are not open yet."],
];
export function Membership() {
  const [program, setProgram] = useState(() => new URLSearchParams(location.search).get("program") === "consulting");
  // Answers carry over when someone switches between the two.
  const [answers, setAnswers] = useState<Values>({});
  const start = program && answers.year === "Graduate" ? { ...answers, year: "" } : answers;
  return (
    <div className="joinup">
      <div className="edition-title">
        <div>
          <h1>Join UBLDA</h1>
          <p>Every U-M student can join, in any major, with or without a disability. <Link to="/#why-join">See why people join</Link></p>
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
        <GuidedForm key={String(program)} id={program ? "consulting" : "membership"} start={start} onChange={setAnswers} />
      </div>
      {!program && (
        <div className="joinup-emails">
          <EmailList title="Just want our emails?" />
        </div>
      )}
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
  ["Speak with students", "Walk students through a decision that changed how you hire or who you serve."],
  ["Support an event", "Co-host a panel or workshop at Michigan Ross."],
  ["Propose a consulting project", "Give our student consulting team a question to research."],
  ["Recruit our members", "Tell students who care about disability inclusion where they can work with you."],
];
export function Partnerships() {
  const paused = useMotionPaused();
  const [way, setWay] = useState("");
  const pick = (title: string) => {
    setWay(title);
    document.getElementById("write")?.scrollIntoView({ behavior: paused ? "instant" : "smooth" });
    document.querySelector<HTMLElement>("#write textarea")?.focus({ preventScroll: true });
  };
  return (
    <div className="report">
      <PageHeading>Partner with UBLDA</PageHeading>
      <div className="report-grid partner-ways">
        <div>
          <span className="folio">01</span>
          <h2>Ways to get involved</h2>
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
          <SiteForm key={way} id="partner" preset={{ way }} />
        </div>
      </section>
    </div>
  );
}

const topicFor: Record<string, string> = {
  join: CONTACT_TOPICS[0], access: CONTACT_TOPICS[1], speaker: CONTACT_TOPICS[2], opportunity: CONTACT_TOPICS[3],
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
              <Link to="/partnerships">Partner with us</Link>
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
