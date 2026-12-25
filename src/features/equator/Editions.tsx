import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { MEMBERSHIP_FORM_URL } from "../../lib/forms";
import { FlutedGlass } from "@paper-design/shaders-react";
import { useMotionPaused } from "./motionPreference";
import { AnimatedMark } from "./BrandMotion";
import { board } from "./content";
import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";

export function Scene({ program = false }: { program?: boolean }) {
  const paused = useMotionPaused();
  const panels = program
    ? [
        [
          "Our program",
          "Student analysts help companies and nonprofits plan more accessible programs.",
          "Research a client’s question, compare options and present a recommendation. Analyst roles have a separate application.",
        ],
      ]
    : [
        [
          "Our story",
          "A talk at Ross led to our first project.",
          "After speaking at Ross, Arc Thrift Stores CEO Lloyd Lewis asked whether Arc could offer its employee classes nationwide. Seven UBLDA analysts compared the costs of live and recorded classes.",
        ],
        [
          "Our club",
          "Talking about disability at work",
          "After our December panel, students stayed for dinner to talk about internships and the choice of whether to share a disability with an employer.",
        ],
        [
          "Michigan Ross",
          "We work alongside Business Leaders for Diverse Abilities, the MBA club at Ross.",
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
          <img
            src={
              program
                ? "/consulting/ross-courtyard.webp"
                : "/consulting/diag-1440.webp"
            }
            alt=""
          />
          {program && !paused && (
            <FlutedGlass
              className="ross-glass"
              image="/consulting/ross-courtyard.webp"
              fit="cover"
              size={0.59}
              distortionShape="lens"
              distortion={0.32}
              shadows={0.14}
              highlights={0.12}
              colorShadow="#06263c"
              grainOverlay={0.15}
              maxPixelCount={2200000}
              speed={0}
            />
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
        {panels.map(([label, title, copy], i) => (
          <article className="scene-panel" key={label}>
            <span className="folio">{label}</span>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
              {!program && i === 0 && (
                <div className="scene-numbers">
                  <span>
                    7<small>Student analysts</small>
                  </span>
                  <span>
                    1<small>Project with Arc Thrift Stores</small>
                  </span>
                </div>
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
            Meet the people
            <br />
            behind UBLDA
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
            {board.map((person) => (
              <details key={person.name}>
                <summary>
                  <Plus />
                  {person.name}
                  <small>{person.role}</small>
                </summary>
                <p>
                  <a href={person.linkedin} target="_blank" rel="noreferrer">
                    Connect with {person.name} on LinkedIn <ArrowUpRight />
                  </a>
                </p>
              </details>
            ))}
          </div>
        </section>
      )}
      <section className="ledger" id="consulting-team">
        <div>
          <span className="folio">{program ? "01" : "02"}</span>
          <h2>Consulting</h2>
          <p>Fall 2026</p>
          <Link to="/consulting/work">Arc Thrift Stores</Link>
        </div>
        <div>
          {[...LEADERS, ...CONSULTANTS].map((person) => (
            <div className="person-row" key={person.name}>
              {person.name}
              <small>
                {person.role} · {person.program}
              </small>
            </div>
          ))}
          <Link to="/consulting/apply">Winter 2027 recruitment</Link>
        </div>
      </section>
    </div>
  );
}

const gallery = [
  ["/guests/panel_room.webp", "An audience at the UBLDA panel"],
  ["/prints/community.svg", "UBLDA community print"],
  ["/prints/education.svg", "UBLDA education print"],
];
export function Membership() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const [program, setProgram] = useState(false);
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
      <div className="enroll">
        <h1>
          Join UBLDA at
          <br />
          Michigan Ross
        </h1>
        <p>Undergraduate Business Leaders for Diverse Abilities</p>
        <p>
          All U-M students are welcome, with or without a disability. You can come to your first event before joining.
        </p>
        <fieldset>
          <legend className="eq-sr-only">Ways to take part</legend>
          {["General membership", "Consulting program"].map((title, i) => (
            <div key={title}>
              <label>
                <input
                  type="radio"
                  name="membership"
                  checked={program === !!i}
                  onChange={() => setProgram(!!i)}
                />
                {title}
              </label>
              {program === !!i && (
                <div className="enroll-option">
                  <p>
                    {program
                      ? "Undergraduates from every major can apply separately to work with a company or nonprofit."
                      : "Join for free and get event invitations by email. No application or interview."}
                  </p>
                  <div>
                    <AnimatedMark />
                    {program
                      ? "Winter 2027 recruitment"
                      : "Open to all U-M students"}
                  </div>
                  {program ? (
                    <Link to="/consulting/apply">Consulting recruitment</Link>
                  ) : (
                    <a href={MEMBERSHIP_FORM_URL}>Join UBLDA</a>
                  )}
                </div>
              )}
            </div>
          ))}
        </fieldset>
        <details>
          <summary>
            Accessibility support <Plus />
          </summary>
          <a href="mailto:snaber@umich.edu">Email Samantha Naber</a>
        </details>
        <details>
          <summary>
            Before you join <Plus />
          </summary>
          <Link to="/events">Explore our events</Link>
        </details>
      </div>
    </div>
  );
}
const ways = [
  [
    "Speak with students",
    "Tell students how you made a hiring process, product or workplace more accessible. Join us at Ross or online.",
    "/prints/voice.svg",
    "mailto:sdeyoun@umich.edu?subject=UBLDA%20speaker%20idea",
    "Suggest a speaker",
  ],
  [
    "Support an event",
    "Partner with us on a panel or workshop. Tell us about your organization and what you have in mind.",
    "/prints/partner.svg",
    "mailto:sdeyoun@umich.edu?subject=UBLDA%20event%20partnership",
    "Discuss a partnership",
  ],
  [
    "Work with students",
    "Our analysts can compare options and estimate costs for a program serving employees or customers with disabilities.",
    "/prints/work.svg",
    "/consulting/contact",
    "Propose a project",
  ],
];
export function Partnerships() {
  return (
    <div className="report">
      <PageHeading>Partner with UBLDA</PageHeading>
      <div className="report-grid">
        <div>
          <span className="folio">UBLDA</span>
          <h2>Ways to get involved</h2>
          <p>
            Work with U-M students on disability inclusion in your organization.
          </p>
        </div>
        <div>
          {ways.map(([title, copy, img, url, label]) => (
            <article key={title} data-reveal>
              <img src={img} alt="" />
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
                <Link to={url}>{label}</Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
