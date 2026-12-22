import { useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { SiteForm } from "./SiteForm";
import { board } from "./content";
import { TeamGrid } from "./TeamGrid";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { CONTACT_TOPICS } from "../../lib/siteForms";
import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";

export function Scene({ program = false }: { program?: boolean }) {
  const panels = program
    ? [
        [
          "Our program",
          "We research questions about disability for companies and nonprofits.",
          "Undergraduates study how you hire, serve and build, then recommend what to do. Our first project is for Arc Thrift Stores and came out of a talk its CEO gave to our members in April.",
        ],
      ]
    : [
        [
          "What we do",
          "We bring speakers to Ross and run a student consulting team.",
          "One led to the other. After Lloyd Lewis, CEO of Arc Thrift Stores, spoke with our members in April, he asked whether Arc University, the classes his employees take at work, could reach people across the country. Our analysts took up that question in fall 2026.",
        ],
        [
          "The idea",
          "What works for people with disabilities often works for everyone.",
          "Curb cuts were built for wheelchair users. People with strollers, carts and suitcases use them too. Hiring, products and workplaces can work the same way, so we think business students should study them.",
          "The curb-cut effect: Angela Glover Blackwell, Stanford Social Innovation Review, 2017",
        ],
        [
          "Michigan Ross",
          "We are the undergraduate counterpart to Business Leaders for Diverse Abilities, the MBA club at Ross.",
          "At our December panel, BLDA member Rashi Wathore joined a filmmaker, a professor and a Michigan Supreme Court justice to discuss hiring and disability at work.",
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
            <picture className="ross-photo">
              <source
                media="(max-width:767px)"
                srcSet="/consulting/ross-court-mobile.webp"
              />
              <img
                src="/consulting/ross-court-1600.webp"
                srcSet="/consulting/ross-court-1600.webp 1600w, /consulting/ross-court-2880.webp 2880w"
                sizes="100vw"
                alt=""
                fetchPriority="high"
              />
            </picture>
          ) : (
            <div>
              <img src="/consulting/diag-1440.webp" alt="" />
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
                Abilities. We are a student club at Michigan Ross for anyone
                interested in disability and business.
              </p>
            </>
          )}
        </div>
        {panels.map(([label, title, copy, source], i) => (
          <article className="scene-panel" key={label}>
            <span className="folio">{label}</span>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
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
            Who runs
            <br />
            UBLDA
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
            <TeamGrid people={board} />
          </div>
        </section>
      )}
      <section className="ledger" id="consulting-team">
        <div>
          <span className="folio">{program ? "01" : "02"}</span>
          <h2>Consulting</h2>
          <p>Fall 2026</p>
          <Link to="/consulting/work">Our Arc Thrift project</Link>
        </div>
        <div>
          <TeamGrid people={[...LEADERS, ...CONSULTANTS]} />
          <Link to="/consulting/apply">Winter 2027 recruitment</Link>
        </div>
      </section>
    </div>
  );
}

const gallery = [
  ["/guests/panel_room.webp", "An audience at the UBLDA panel"],
  ["/guests/panel_group.webp", "Panelists and students after the December panel"],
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
        <p>Undergraduate Business Leaders for Diverse Abilities</p>
        <p>
          Any U-M student can join, in any major, with or without a disability.
        </p>
        <fieldset>
          <legend className="eq-sr-only">Ways to take part</legend>
          {programs.map(([title, blurb], i) => (
            <div key={title}>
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
  ["General membership", "Open now. Event invitations and club news by email, with no application."],
  ["Consulting program", "Research a question for a client. Winter 2027 applications are not open yet."],
];
const ways: [title: string, copy: string][] = [
  ["Speak with students", "Walk students through a decision that changed how you hire or who you serve."],
  ["Support an event", "Co-host a panel or workshop at Michigan Ross."],
  ["Propose a consulting project", "Give our student consulting team a question to research."],
  ["Recruit our members", "Tell students who care about access where they can work with you."],
];
export function Partnerships() {
  const [way, setWay] = useState("");
  const pick = (title: string) => {
    setWay(title);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("write")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    document.querySelector<HTMLElement>("#write input[name=name]")?.focus({ preventScroll: true });
  };
  return (
    <div className="report">
      <PageHeading>Partner with UBLDA</PageHeading>
      <div className="report-grid partner-ways">
        <div>
          <span className="folio">01</span>
          <h2>Ways to get involved</h2>
          <p>
            Research in Harvard Business Review finds that employing people
            with disabilities can be a source of competitive advantage. Show
            our students how that works in your organization.
          </p>
          <small className="scene-source">Alemany and Vermeulen, Harvard Business Review, 2023</small>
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
          <p>
            A few lines are enough to start. We’ll write back to set up a
            conversation.
          </p>
        </div>
        <div className="sform-card">
          <SiteForm key={way} id="partner" preset={{ way }} />
        </div>
      </section>
    </div>
  );
}

const desk: [subject: string, name: string, role: string, email: string][] = [
  ["Membership, access needs and press", "Samantha Naber", "VP of Marketing & Communications", "snaber@umich.edu"],
  ["Speakers and partnerships", "Solomon DeYoung", "VP of Outreach & Partnerships", "sdeyoun@umich.edu"],
  ["Consulting projects and recruitment", "Alex Forstner", "VP of Education", "alexfors@umich.edu"],
];
const topicFor: Record<string, string> = {
  join: CONTACT_TOPICS[0], access: CONTACT_TOPICS[1], speaker: CONTACT_TOPICS[2], opportunity: CONTACT_TOPICS[3], press: CONTACT_TOPICS[4],
};
export function Contact() {
  const { search } = useLocation();
  const topic = topicFor[new URLSearchParams(search).get("topic") ?? ""] ?? "";
  return (
    <div className="report">
      <PageHeading aside="Write to us with a question, an access need or a speaker we should invite. A student on the board will write back.">
        Contact UBLDA
      </PageHeading>
      <section className="report-grid write" id="write" aria-label="Write to us">
        <div>
          <span className="folio">Who reads this</span>
          <ul className="desk">
            {desk.map(([subject, name, role, email]) => (
              <li key={email}>
                <strong>{subject}</strong>
                {name}, {role}
                <a href={`mailto:${email}`}>{email}</a>
              </li>
            ))}
          </ul>
          <p>
            To propose a project or an event, <Link to="/partnerships">partner with us</Link>.
          </p>
          <p>
            To leave the member list, <a href={REMOVAL_FORM_URL}>unsubscribe</a>.
          </p>
        </div>
        <div className="sform-card">
          <SiteForm key={topic} id="contact" preset={{ topic }} />
        </div>
      </section>
    </div>
  );
}
