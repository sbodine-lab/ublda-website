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
          "We study how businesses can better serve people with disabilities.",
          "For Arc Thrift Stores, our analysts compared the cost of teaching live classes with the cost of producing recorded lessons for a national audience.",
        ],
      ]
    : [
        [
          "What we do",
          "A talk at Ross led to our first project.",
          "In April 2026, Arc Thrift Stores CEO Lloyd Lewis spoke with us about employment for people with disabilities. By fall, seven UBLDA analysts were studying whether Arc could offer its employee classes nationwide.",
        ],
        [
          "Accessible design",
          "A ramp at the curb benefits more than wheelchair users.",
          "The same slope helps people pushing strollers or pulling suitcases. We want future product teams to involve people with disabilities from the first design decision.",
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
                src="/consulting/ross-sky-1600.webp"
                srcSet="/consulting/ross-sky-1600.webp 1600w, /consulting/ross-sky-2478.webp 2478w"
                sizes="100vw"
                alt=""
                fetchPriority="high"
              />
            </picture>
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
                Disability and business
                <br />
                at Michigan Ross.
              </span>
            </h1>
          ) : (
            <>
              <h1 className="eq-sr-only">About UBLDA</h1>
              <p>
                Undergraduate Business Leaders for Diverse Abilities (UBLDA) is a Michigan Ross club for students across U-M interested in disability and business.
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
  ["General membership", "Join for free and get event invitations by email. No application or interview."],
  ["Consulting program", "Analyst roles have a separate application for U-M undergraduates. Get an email when Winter 2027 applications open."],
];
const ways: [title: string, copy: string][] = [
  ["Speak with students", "Walk students through a decision that changed how you hire or who you serve."],
  ["Support an event", "Co-host a panel or workshop with UBLDA through your department, student group or company."],
  ["Propose a consulting project", "Ask our analysts to compare options for making a product, workplace or program more accessible."],
  ["Recruit our members", "Share internships and jobs, and tell students how to request accommodations during recruiting."],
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
