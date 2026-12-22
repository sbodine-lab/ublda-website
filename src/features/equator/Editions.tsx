import { useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { SiteForm } from "./SiteForm";
import { useMotionPaused } from "./motionPreference";
import { BLDA_URL, board } from "./content";
import { TeamGrid } from "./TeamGrid";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { CONTACT_TOPICS } from "../../lib/siteForms";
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
          "If your organization is built around employing or serving people with disabilities, bring us any business question. Other companies can come to us about accessibility. Our first client is Arc Thrift Stores.",
        ],
      ]
    : [
        [
          "What we do",
          "We bring speakers to Ross and run a student consulting team.",
          "One led to the other. After Lloyd Lewis, CEO of Arc Thrift Stores, spoke with our members in April, he asked whether Arc University, the classes his employees take at work, could reach people across the country. Our analysts took up that question in fall 2026.",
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
              <p>{copy}</p>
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

const gallery = [
  ["/events/students-panel.webp", "Students listen from three rows of a Ross classroom at the December panel"],
  ["/events/before-panel.webp", "Two students talk before the December panel"],
  ["/guests/lloyd_wide.webp", "UBLDA members after a fireside chat"],
];
export function Membership() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const [program, setProgram] = useState(() => new URLSearchParams(location.search).get("program") === "consulting");
  return (
    <div className="membership">
      <div className="photo-grid">
        {gallery.map(([url, alt], i) => (
          <button
            key={url}
            aria-label={"Enlarge " + alt}
            onClick={() => {
              setPhoto(i);
              dialog.current?.showModal();
            }}
          >
            <img src={url} alt={alt} />
            <Plus />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Photo viewer"
        onClick={() => dialog.current?.close()}
      >
        <button aria-label="Close photo">
          <X />
        </button>
        <img src={gallery[photo][0]} alt={gallery[photo][1]} />
      </dialog>
      <div className="enroll" id="sign-up">
        <h1>
          Join UBLDA at
          <br />
          Michigan Ross
        </h1>
        <p>
          Any U-M student can join, in any major. Students with
          disabilities and allies are welcome.
        </p>
        <fieldset>
          <legend className="eq-sr-only">Ways to take part</legend>
          {programs.map(([title, blurb], i) => (
            <div key={i}>
              <label>
                <input
                  type="radio"
                  name="membership"
                  checked={program === !!i}
                  onChange={() => setProgram(!!i)}
                />
                <span>
                  {title}
                  <small>{blurb}</small>
                </span>
              </label>
            </div>
          ))}
        </fieldset>
        <div className="sform-card">
          <SiteForm key={String(program)} id={program ? "consulting" : "membership"} />
        </div>
      </div>
    </div>
  );
}
const programs = [
  ["General membership", "Meet peers at speaker events and club meetings. No application."],
  ["Consulting program", "Research a question for a client. Winter 2027 applications are not open yet."],
];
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
    document.querySelector<HTMLElement>("#write input[name=name]")?.focus({ preventScroll: true });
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
  join: CONTACT_TOPICS[0], access: CONTACT_TOPICS[1], speaker: CONTACT_TOPICS[2], opportunity: CONTACT_TOPICS[3], press: CONTACT_TOPICS[4],
};
export function Contact() {
  const { search } = useLocation();
  const topic = topicFor[new URLSearchParams(search).get("topic") ?? ""] ?? "";
  return (
    <div className="report">
      <PageHeading>Contact UBLDA</PageHeading>
      <section className="report-grid write" id="write" aria-label="Write to us">
        <div>
          <ul className="desk">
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
          </ul>
        </div>
        <div className="sform-card">
          <SiteForm key={topic} id="contact" preset={{ topic }} />
        </div>
      </section>
    </div>
  );
}
