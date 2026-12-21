import { useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus, X } from "lucide-react";
import { MEMBERSHIP_FORM_URL } from "../../lib/forms";
import { board } from "./content";
import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";

export function Scene({ program = false }: { program?: boolean }) {
  const panels = program
    ? [
        [
          "Our program",
          "Access is an operating decision with a cost and a return.",
          "UBLDA Consulting advises companies and nonprofits on employees and customers with disabilities. Our student teams study the client’s operations, measure each option and recommend a course of action.",
        ],
      ]
    : [
        [
          "Our story",
          "A question from a guest speaker became our first consulting project.",
          "Lloyd Lewis, CEO of Arc Thrift Stores, asked whether an education program for his employees could reach people across the country. Seven UBLDA analysts studied what it would cost.",
        ],
        [
          "Our club",
          "What works for disabled people tends to work for everyone.",
          "Curb cuts were built for wheelchair users. They now serve anyone with a stroller, a cart or a suitcase. Captions and audiobooks took the same path. We apply that logic to hiring, products and workplaces.",
          "The curb-cut effect: Angela Glover Blackwell, Stanford Social Innovation Review, 2017",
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
                Disability and access
                <br />
                in business.
              </span>
            </h1>
          ) : (
            <>
              <h1 className="eq-sr-only">About UBLDA</h1>
              <p>
                UBLDA is where Michigan students study disability as a matter
                of strategy: who a company hires, who it serves and what it
                builds.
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
  ["/guests/panel_group.webp", "Panelists and students after the December panel"],
  ["/guests/lloyd_wide.webp", "UBLDA members after a fireside chat"],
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
          Open to every U-M student, with or without a disability. Membership
          is free.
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
                      : "Event invitations and club news by email. No application."}
                  </p>
                  <div>
                    <img src="/logo-64.png" width="27" height="27" alt="" />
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
      </div>
    </div>
  );
}
const ways = [
  [
    "Speak with students",
    "Walk students through a decision that changed how you hire or who you serve.",
    "ticket",
    "mailto:sdeyoun@umich.edu?subject=UBLDA%20speaker%20idea",
    "Suggest a speaker",
  ],
  [
    "Support an event",
    "Co-host a panel or workshop at Michigan Ross.",
    "card",
    "mailto:sdeyoun@umich.edu?subject=UBLDA%20event%20partnership",
    "Discuss a partnership",
  ],
  [
    "Work with students",
    "Bring a question to a UBLDA Consulting team.",
    "report",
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
            Research in Harvard Business Review finds that employing people
            with disabilities can be a source of competitive advantage. Show
            our students how that works in your organization.
          </p>
          <small className="scene-source">Alemany and Vermeulen, Harvard Business Review, 2023</small>
        </div>
        <div>
          {ways.map(([title, copy, , url, label]) => (
            <article key={title} data-reveal>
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
