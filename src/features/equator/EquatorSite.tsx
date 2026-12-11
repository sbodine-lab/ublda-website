import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Speakers, SpeakerGallery } from "./Speakers";
import { NetworkLogos } from "./NetworkLogos";
import { RibbonJourney } from "./RibbonJourney";
import {
  ArrowDown,
  ArrowUpRight,
  Mail,
  Menu,
  Pause,
  Play,
  X,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  AnimatedMark,
  BrandParticles,
  Glyph,
  LogoStage,
} from "./BrandMotion";
import {
  MEMBERSHIP_FORM_URL,
  CONSULTING_FORM_URL,
  REMOVAL_FORM_URL,
} from "../../lib/forms";
import {
  applyWindow,
  APPLY_OPENS_AT_MS,
  APPLY_DEADLINE_AT_MS,
  APPLY_WINDOW_PROSE,
} from "../../lib/applyForm";
import { useClock } from "../../lib/useClock";
import { board } from "./content";
import { UpcomingEvents, PastEvents } from "./EventSections";
import { EventPromo } from "./EventPromo";
import {
  MotionPreference,
  useCompactMotion,
  useMotionPaused,
  useDeviceReducedMotion,
} from "./motionPreference";
import "./equator.css";
import "./refinement.css";
import "./events.css";
import "./accessibility.css";
import "./mobile.css";

gsap.registerPlugin(ScrollTrigger);
const values = [
  {
    title: "Community",
    icon: "community",
    a: "People with disabilities work in every field. Whatever career you’re considering, you’re welcome here.",
    b: "You don’t need a disability, a business major or a career plan to join. Come to a talk and meet students from across U-M.",
  },
  {
    title: "Advocacy",
    icon: "listening",
    a: "Who can get into the room, follow a discussion or apply for a job? Those are questions we can raise in our clubs and internships today.",
    b: "At our December panel, Justice Richard Bernstein told us what it took to challenge barriers right here at Michigan Stadium.",
  },
  {
    title: "Awareness",
    icon: "inclusion",
    a: "When a manager says someone isn’t a good fit, what are they measuring?",
    b: "Professor Aparna Joshi helped us unpack how unwritten expectations at work can shape whose talent gets recognized.",
  },
  {
    title: "Networking",
    icon: "shared",
    a: "A fireside chat gives you time to ask a founder how they got started. Dinner after a panel gives you a chance to keep talking.",
    b: "Our connection with Business Leaders for Diverse Abilities (BLDA), the MBA club at Ross, also brings undergraduates and MBA students together.",
  },
  {
    title: <>Career<br /> growth</>,
    icon: "learning",
    a: "A founder can tell you what it took to start a company. A student project can give you a first chance to help one make a decision.",
    b: "For students who want client experience, UBLDA Consulting offers a chance to research a business question and present a recommendation as a team.",
  },
];
const programs = [
  ["Attend an event", "Come to a panel or fireside chat. Bring a question for the speaker or just listen.", "/events", "See events"],
  ["Meet our speakers", "Get to know the people who’ve joined us at Ross, from a Michigan Supreme Court justice to the founder of a housing company.", "/speakers", "Browse speaker profiles"],
  ["Help plan a program", "Tell the board about a topic you’d like us to cover, suggest a guest or help organize an event.", "/team", "Meet the board"],
  ["Join the club", "Sign up for event invitations and club updates. General membership is free and open to students in every U-M school.", "/join", "Membership details"],
  ["Propose a project", "Have a decision coming up at your company or nonprofit? Tell us what you’re weighing and how a student team could help.", "/consulting/contact", "Contact the team"],
  ["Work with a client", "Undergraduates in any major can apply to UBLDA Consulting. Analysts work in small teams with student project managers.", "/consulting", "Explore consulting"],
];

function Words({
  children,
  indent = false,
}: {
  children: string;
  indent?: boolean;
}) {
  return (
    <p className={`eq-words ${indent ? "eq-indent" : ""}`}>
      <span className="eq-sr-only">{children}</span>
      {children.split(" ").map((word, i) => (
        <span key={i} aria-hidden="true">
          {word}{" "}
        </span>
      ))}
    </p>
  );
}
function Button({ to, children }: { to: string; children: ReactNode }) {
  const contents = (
    <>
      {children}
      <ArrowUpRight size={18} aria-hidden="true" />
    </>
  );
  return to.startsWith("/") ? (
    <Link className="eq-button" to={to}>
      {contents}
    </Link>
  ) : (
    <a className="eq-button" href={to}>
      {contents}
    </a>
  );
}
function Header({ home, paused, systemMotion, onToggleMotion }: { home: boolean; paused: boolean; systemMotion: boolean; onToggleMotion: () => void }) {
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const desktop = matchMedia("(min-width: 1025px), (min-width: 769px) and (pointer: fine)");
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const background = [...document.querySelectorAll<HTMLElement>(".eq-site > main, .eq-site > footer")];
    background.forEach(element => { element.inert = true; });
    const first = nav.current?.querySelector<HTMLElement>("a");
    first?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
      if (event.key === "Tab") {
        const links = [
          ...(nav.current?.querySelectorAll<HTMLElement>("a") || []),
        ];
        const last = links.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          toggle.current?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          toggle.current?.focus();
        } else if (document.activeElement === toggle.current) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = previous;
      background.forEach(element => { element.inert = false; });
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const links = [
    [home ? "/#our-story" : "/about", "About"],
    ["/#careers", "Careers"],
    ["/#capabilities", "Get involved"],
    ["/events", "Events"],
    ["/speakers", "Speakers"],
    [home ? "/#team" : "/team", "Team"],
    ["/consulting", "Consulting"],
    ["/join", "Join UBLDA"],
  ];
  return (
    <header
      className={`eq-header ${home ? "eq-header--home" : ""} ${open ? "eq-header--open" : ""}`}
    >
      <Link
        className="eq-wordmark"
        to="/"
        aria-label="UBLDA home"
        onClick={() => setOpen(false)}
      >
        UBLDA<span>Michigan Ross</span>
      </Link>
      <button
        className="eq-menu"
        ref={toggle}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="eq-navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav ref={nav} id="eq-navigation" aria-label="Main navigation">
        {links.map(([href, text]) => (
          <Link
            key={href}
            to={href}
            aria-current={pathname === href ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            {text}
          </Link>
        ))}
        <a href="mailto:snaber@umich.edu" aria-label="Email UBLDA">
          <Mail size={22} />
          <span className="eq-mobile-label">Email us</span>
        </a>
        <a
          href="https://www.linkedin.com/company/ublda/"
          aria-label="UBLDA on LinkedIn"
          target="_blank"
          rel="noreferrer"
        >
          <span className="eq-linkedin-icon" aria-hidden="true">
            in
          </span>
          <span className="eq-mobile-label">LinkedIn</span>
        </a>
      </nav>
      <button
        type="button"
        className="eq-motion-toggle"
        aria-label={systemMotion ? "Animations paused by device preference" : paused ? "Resume animations" : "Pause animations"}
        title={systemMotion ? "Animations paused by device preference" : paused ? "Resume animations" : "Pause animations"}
        aria-pressed={paused}
        disabled={systemMotion}
        onClick={onToggleMotion}
      >
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </header>
  );
}
function Splash() {
  return (
    <section
      className="eq-splash"
      data-tone="cream"
      aria-label="Welcome to UBLDA"
    >
      <div className="eq-splash-brand">
        <LogoStage />
        <p className="eq-affiliation">
          Undergraduate Business Leaders for Diverse Abilities (UBLDA) brings
          U-M students together to explore disability in business and advocate
          for access. We’re a student organization affiliated with the Stephen
          M. Ross School of Business.
        </p>
      </div>
      <a
        className="eq-explore"
        href="#intro"
        aria-label="Scroll to introduction"
      >
        <ArrowDown size={16} aria-hidden="true" />
      </a>
    </section>
  );
}
function Hero({
  title,
  description,
  label,
  artwork = true,
}: {
  title: ReactNode;
  description: string;
  label?: string;
  artwork?: boolean;
}) {
  return (
    <section className={`eq-hero${artwork ? "" : " eq-hero--text"}`} id="intro" data-tone="teal" aria-label={label}>
      {artwork && <BrandParticles />}
      <h1>{title}</h1>
      <p className="eq-hero-sub">
        {description}
      </p>
    </section>
  );
}
function Story({ full = false }: { full?: boolean }) {
  return (
    <section className="eq-story" id="our-story" data-tone="cream">
      <div className="eq-story-inner">
        <Words>
          People with disabilities work in every profession. Our club is
          open to students with and without disabilities, whatever your major.
        </Words>
        <Words indent>
          You might come to ask a founder how they got started, or to talk
          with other students about disclosing a disability during an internship.
        </Words>
        <Words>
          We also look at decisions we can make now, like how to run a student
          event that everyone can take part in.
        </Words>
        {full && (
          <div className="eq-story-origin" data-reveal>
            <h2>
              Our connection to BLDA
            </h2>
            <p>
              UBLDA is the undergraduate counterpart to Business Leaders for
              Diverse Abilities, the MBA club at Michigan Ross. We share a focus on
              community, disability awareness, advocacy and career development.
            </p>
            <p>
              At our December panel, BLDA member Rashi Wathore shared an MBA
              student’s perspective on disability at work. Afterward, students
              stayed for dinner and continued the discussion.
            </p>
          </div>
        )}
        <Link className="eq-text-link" to={full ? "/join" : "/about"}>
          {full ? "Join UBLDA" : "More about UBLDA"}
          <ArrowUpRight size={22} />
        </Link>
      </div>
    </section>
  );
}
function Values() {
  const ref = useRef<HTMLElement>(null);
  const compact = useCompactMotion();
  const paused = useMotionPaused();
  const [oversized, setOversized] = useState(false);
  const staticLayout = compact || paused || oversized;
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    if (staticLayout) {
      ScrollTrigger.refresh();
      return;
    }
    const panels = [...section.querySelectorAll<HTMLElement>(".eq-value-zone")];
    // Enlarged or widely spaced text must never be trapped in a sticky panel.
    let disposed = false;
    let fontsReady = false;
    const reflow = new ResizeObserver(() => {
      if (disposed || !fontsReady || section.dataset.static === "true") return;
      const tooTall = panels.some(panel => (panel.firstElementChild as HTMLElement).offsetHeight > innerHeight - 68);
      if (tooTall) {
        setOversized(true);
      }
    });
    document.fonts.ready.then(() => {
      if (disposed) return;
      fontsReady = true;
      panels.forEach(panel => reflow.observe(panel.firstElementChild!));
    });
    let frame = 0;
    let visible = false;
    const update = () => {
      frame = 0;
      if (!visible) return;
      // Measure the entire stack before changing opacity: interleaving the two
      // forces a fresh layout for each sticky panel on every scroll frame.
      const tops = panels.map(panel => panel.getBoundingClientRect().top);
      panels.forEach((panel, i) => {
        const content = panel.firstElementChild as HTMLElement;
        const fade = tops[i + 1] !== undefined
          ? Math.max(0, Math.min(1, (tops[i + 1] - 170) / (innerHeight * 0.55)))
          : 1;
        const opacity = String(Math.round(fade * 1000) / 1000);
        if (content.style.opacity !== opacity) content.style.opacity = opacity;
      });
    };
    const scroll = () => {
      if (visible && !frame) frame = requestAnimationFrame(update);
    };
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) scroll();
    });
    visibility.observe(section);
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", scroll);
    update();
    return () => {
      disposed = true;
      reflow.disconnect();
      visibility.disconnect();
      removeEventListener("scroll", scroll);
      removeEventListener("resize", scroll);
      cancelAnimationFrame(frame);
    };
  }, [staticLayout]);
  return (
    <section
      ref={ref}
      id="what-we-stand-for"
      className="eq-values"
      data-static={staticLayout || undefined}
      data-animated={!paused || undefined}
      data-tone="gold"
      aria-label="What we do"
    >
      <div className="eq-value-counter" aria-hidden="true">
        <div>
          <span>1</span>/5
        </div>
      </div>
      <RibbonJourney />
      {values.map((v, i) => (
        <div
          className="eq-value-zone"
          key={v.icon}
          style={{ "--index": i } as React.CSSProperties}
        >
          <article className="eq-value">
            <Glyph name={v.icon} />
            <h2>{v.title}</h2>
            <div className="eq-value-copy">
              <p>{v.a}</p>
              <p>{v.b}</p>
            </div>
          </article>
        </div>
      ))}
    </section>
  );
}
function Careers() {
  return (
    <section className="eq-careers" id="careers" data-tone="cream" aria-labelledby="careers-title">
      <h2 id="careers-title" data-reveal>Careers in disability and business</h2>
      <p>
        Imagine a behavioral health provider opening a new clinic.
        Who decides where it goes, how to pay for it and how patients book a visit?
      </p>
      <dl>
        <div>
          <dt>Founders and operators</dt>
          <dd>A founder might start a practice offering applied behavior analysis (ABA).
            An operations team figures out where families need services and how to staff each location.</dd>
        </div>
        <div>
          <dt>Banking and investing</dt>
          <dd>An investment banker specializing in behavioral health might help the practice raise money.
            A healthcare private equity team considering an investment would look at demand, staffing costs and quality of care.</dd>
        </div>
        <div>
          <dt>Design and accessibility</dt>
          <dd>A product designer might test the booking system with people who use screen readers.
            A head of accessibility could set standards for every clinic, from online forms to reception desks.</dd>
        </div>
      </dl>
      <p>
        Healthcare is one example. At our events, we’ve also heard from a housing entrepreneur,
        a retail CEO and a disability rights advocate.
      </p>
      <Link className="eq-text-link" to="/speakers">Meet our speakers <ArrowUpRight size={22} /></Link>
    </section>
  );
}

function Programs() {
  const [opened, setOpened] = useState<number | null>(null);
  return (
    <section
      className="eq-programs eq-section"
      id="capabilities"
      data-tone="cream"
    >
      <h2 data-reveal>
        Ways to get involved
      </h2>
      <p className="eq-intro" data-reveal>
        You can come to an event before you join. Membership is free,
        and you don’t need to be a Ross student.
      </p>
      <div className="eq-program-grid">
        {programs.map(([title, text, url, label], i) => (
          <article
            className={`eq-program ${opened === i ? "is-open" : ""}`}
            key={title}
          >
            <button
              aria-expanded={opened === i}
              aria-controls={`program-${i}`}
              onClick={() => setOpened(opened === i ? null : i)}
            >
              <h3>{title}</h3>
              <span className="eq-pill" aria-hidden="true">
                {opened === i ? "−" : "+"}
              </span>
            </button>
            <div
              className="eq-program-body"
              id={`program-${i}`}
              inert={opened !== i}
            >
              <div>
                <p>{text}</p>
                <Link to={url} className="eq-text-link">
                  {label}
                  <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
function TeamSection({ page = false }: { page?: boolean }) {
  const [active, setActive] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const person = selected === null ? null : board[selected];
  useEffect(() => {
    if (selected === null || !dialog.current) return;
    const panel = dialog.current;
    panel.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      panel.close();
      document.body.style.overflow = previous;
    };
  }, [selected]);
  return (
    <section
      className={`eq-team eq-section ${page ? "eq-team-page" : ""}`}
      id="team"
      data-tone="teal"
    >
      <div className="eq-team-intro">
        {page ? (
          <h1>
            Meet the people
            <br />
            behind UBLDA.
          </h1>
        ) : (
          <h2 data-reveal>
            Meet UBLDA’s
            <br />{' '}
            student leaders
          </h2>
        )}
        <p className="eq-intro">
          Have an idea for an event or a question about consulting? Here’s who to contact.
        </p>
      </div>
      <div
        className="eq-team-interactive"
        onKeyDown={(event) => {
          if (event.key === "Escape") setActive(null);
        }}
      >
        <div
          className={`eq-person-preview ${active !== null ? "is-visible" : ""}`}
          aria-hidden="true"
          inert
        >
          {active !== null && (
            <>
              <div className="eq-person-art">
                <AnimatedMark />
                <span>{board[active].initials}</span>
              </div>
              <h3>{board[active].name}</h3>
              <div className="eq-person-meta">
                <span>{board[active].role}</span>
              </div>
            </>
          )}
        </div>
        <div className="eq-team-list">
          {board.map((person, i) => (
            <button
              key={person.name}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => { setActive(i); setSelected(i); }}
              className={active === i ? "is-active" : ""}
              aria-expanded={selected === i}
              aria-haspopup="dialog"
              aria-controls="eq-profile-dialog"
            >
              <span>{person.name}</span>
              <small>{person.role}</small>
            </button>
          ))}
        </div>
      </div>
      <dialog ref={dialog} id="eq-profile-dialog" className="eq-profile-dialog" aria-labelledby="eq-profile-title" onClose={() => setSelected(null)}>
        {person && <>
          <button type="button" className="eq-person-close" aria-label="Close team profile" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
          <div className="eq-person-art" aria-hidden="true"><AnimatedMark /><span>{person.initials}</span></div>
          <h2 id="eq-profile-title">{person.name}</h2>
          <div className="eq-person-meta">
            <span>{person.role}</span>
            <a href={person.linkedin} target="_blank" rel="noreferrer" aria-label={`${person.name} on LinkedIn`}>LinkedIn<ArrowUpRight size={18} aria-hidden="true" /></a>
          </div>
        </>}
      </dialog>
      {!page && (
        <Link to="/team" className="eq-text-link eq-team-link">
          Meet the executive board
          <ArrowUpRight size={20} />
        </Link>
      )}
    </section>
  );
}
function CTA() {
  return (
    <section className="eq-cta" data-tone="cream">
      <BrandParticles closing />
      <h2 data-reveal>Get invitations to UBLDA events.</h2>
      <div className="eq-cta-buttons">
        <Button to={MEMBERSHIP_FORM_URL}>Join UBLDA</Button>
        <Button to="/events">View events</Button>
      </div>
    </section>
  );
}
function Footer() {
  return (
    <footer className="eq-footer" data-tone="navy">
      <div className="eq-footer-art">
        <AnimatedMark />
      </div>
      <div className="eq-footer-info">
        <p>
          UBLDA is a student organization at Michigan Ross focused on disability
          inclusion in business.
        </p>
        <a href="https://maps.google.com/?q=701+Tappan+Avenue+Ann+Arbor">
          Michigan Ross · University of Michigan
          <br />
          701 Tappan Avenue, Ann Arbor
        </a>
        <a href="mailto:snaber@umich.edu">
          <Mail size={20} />
          Questions? Email Samantha Naber
        </a>
        <div className="eq-footer-social">
          <a href="https://www.linkedin.com/company/ublda/">
            LinkedIn
            <ArrowUpRight size={16} />
          </a>
          <a href="https://www.instagram.com/michiganublda/">
            Instagram
            <ArrowUpRight size={16} />
          </a>
        </div>
        <p className="eq-copyright">© {new Date().getFullYear()} UBLDA</p>
      </div>
      <Link className="eq-footer-wordmark" to="/">
        UBLDA
      </Link>
      <nav className="eq-footer-nav" aria-label="Footer navigation">
        {[
          ["/about", "Our Story"],
          ["/events", "Events"],
          ["/speakers", "Speakers"],
          ["/team", "Team"],
          ["/consulting", "Consulting"],
          [MEMBERSHIP_FORM_URL, "Join"],
          ["/brand", "Brand"],
          ["/links", "Links"],
          [REMOVAL_FORM_URL, "Unsubscribe"],
          ["/workspace", "Leadership login"],
        ].map(([url, label]) => (
          <Link key={url} to={url}>
            {label}
          </Link>
        ))}
        <a href="mailto:snaber@umich.edu?subject=Accessibility%20support">
          Accessibility support
        </a>
      </nav>
    </footer>
  );
}
function EventsPage() {
  return (
    <>
      <Hero
        label="Events at UBLDA"
        title={
          <>
            Events at
            <br />{' '}
            UBLDA
          </>
        }
        description="Hear from business leaders working on disability and meet students who want to learn more."
      />
      <UpcomingEvents />
      <PastEvents />
      <SpeakerGallery preview />
      <CTA />
    </>
  );
}
function JoinPage() {
  const state = applyWindow(
    useClock(APPLY_OPENS_AT_MS, APPLY_DEADLINE_AT_MS),
    APPLY_DEADLINE_AT_MS,
  );
  return (
    <>
      <Hero
        label="Join UBLDA"
        title={
          <>
            Join
            <br />{' '}
            UBLDA
          </>
        }
        description="Membership is open to all U-M students. You do not need to study business or have prior experience in disability advocacy."
      />
      <section className="eq-section eq-join" data-tone="cream">
        <h2 data-reveal>Ways to take part</h2>
        <div className="eq-join-grid">
          <article>
            <h3>
              General membership
            </h3>
            <p>
              Meet students from across U-M and ask professionals about their
              work in fields like finance, housing and healthcare.
            </p>
            <p>
              General membership is free and open to all U-M students. It is separate
              from the consulting team application.
            </p>
            <Button to={MEMBERSHIP_FORM_URL}>Join UBLDA</Button>
          </article>
          <article>
            <h3>
              Student consulting
            </h3>
            <p>
              Work with a team to research a client’s business question and
              recommend a course of action. U-M undergraduates in any major
              or class year can apply and interview for an analyst role.
            </p>
            <p>
              {state === "closed"
                ? "Fall 2026 consulting applications are closed."
                : `Fall 2026 applications run ${APPLY_WINDOW_PROSE}. No consulting experience is required.`}
            </p>
            <Button to="/consulting">Explore UBLDA Consulting</Button>
            {state === "open" && (
              <a className="eq-text-link" href={CONSULTING_FORM_URL}>
                Open the application
                <ArrowUpRight size={18} />
              </a>
            )}
          </article>
        </div>
      </section>
      <section className="eq-section eq-questions" data-tone="gold">
        <h2>Membership questions</h2>
        {[
          [
            "Do I need to be a Ross student?",
            "No. UBLDA welcomes students from every school and major at the University of Michigan.",
          ],
          [
            "Do I need to have a disability?",
            "No. Disabled and non-disabled students are welcome. A shared interest in disability inclusion is what brings us together.",
          ],
          [
            "Is general membership the consulting application?",
            "No. General membership connects you with the club and its events. UBLDA Consulting has a separate application and interview process.",
          ],
          [
            "How can I request accessibility support?",
            "Email Samantha Naber at snaber@umich.edu with questions or access needs for an event.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <span aria-hidden="true">+</span>
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
function BrandPage() {
  return (
    <>
      <Hero
        label="UBLDA Brand"
        title={
          <>
            The UBLDA
            <br />{' '}
            brand
          </>
        }
        description="Use these colors and logo files when creating materials for the club."
      />
      <section className="eq-section" data-tone="cream">
        <h2>Our colors.</h2>
        <div className="eq-swatches">
          {[
            ["Navy", "#0A3658"],
            ["Teal", "#67B8B3"],
            ["Gold", "#D2A54B"],
            ["Cream", "#FAF9F6"],
          ].map(([name, hex]) => (
            <article key={hex}>
              <div style={{ background: hex }} />
              <h3>{name}</h3>
              <span>{hex}</span>
            </article>
          ))}
        </div>
        <div className="eq-brand-assets">
          <AnimatedMark />
          <div>
            <h2>Our mark.</h2>
            <p>
              Use the official UBLDA logo with its proportions and colors
              intact. Leave clear space around it.
            </p>
            <a className="eq-button" href="/logo-mark.svg" download>
              Download SVG
              <ArrowDown size={18} />
            </a>
            <a className="eq-button" href="/logo-1000.png" download>
              Download PNG
              <ArrowDown size={18} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
function LinksPage() {
  return (
    <>
      <Hero
        label="UBLDA · Michigan Ross"
        title={
          <>
            UBLDA
            <br />{' '}
            links
          </>
        }
        description="Find club events, the membership form and information about UBLDA Consulting."
      />
      <section className="eq-section eq-quick-links" data-tone="cream">
        {[
          [MEMBERSHIP_FORM_URL, "Join UBLDA"],
          ["/events", "Events"],
          ["/speakers", "Guest speakers"],
          ["/consulting", "UBLDA Consulting"],
          ["/team", "Meet the team"],
          ["https://www.instagram.com/michiganublda/", "Instagram"],
          ["https://www.linkedin.com/company/ublda/", "LinkedIn"],
          ["mailto:snaber@umich.edu", "Get in touch"],
        ].map(([url, label]) => (
          <Button key={url} to={url}>
            {label}
          </Button>
        ))}
      </section>
    </>
  );
}
export default function EquatorSite() {
  const { pathname, hash, key: locationKey } = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const previousLocation = useRef(locationKey);
  const previousPathname = useRef(pathname);
  const systemMotion = useDeviceReducedMotion();
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem("ublda-motion-paused") === "true"; }
    catch { return false; }
  });
  const motionPaused = paused || systemMotion;
  const samePageScrollBehavior = useEffectEvent(() => motionPaused ? "instant" as const : "smooth" as const);
  const toggleMotion = () => {
    const next = !paused;
    setPaused(next);
    try { localStorage.setItem("ublda-motion-paused", String(next)); }
    catch { /* The control still works when browser storage is unavailable. */ }
  };
  const home = pathname === "/";
  useEffect(() => {
    if (motionPaused) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".eq-words").forEach((p) =>
          gsap.fromTo(
            p.querySelectorAll("span[aria-hidden]"),
            { opacity: 0.6 },
            {
              opacity: 1,
              stagger: 0.07,
              ease: "none",
              scrollTrigger: {
                trigger: p,
                start: "top 90%",
                end: "bottom 60%",
                scrub: 0.25,
              },
            },
          ),
        );
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) =>
          gsap.from(el, {
            y: 24,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          }),
        );
      });
      return () => media.revert();
    }, root);
    return () => context.revert();
  }, [motionPaused, pathname]);
  useEffect(() => {
    const pageTitles: Record<string, string> = {
      "/": "UBLDA | Disability Inclusion at Michigan Ross",
      "/about": "Our story | UBLDA",
      "/events": "Events | UBLDA",
      "/speakers": "Guest speakers | UBLDA",
      "/team": "Our team | UBLDA",
      "/join": "Join UBLDA",
      "/brand": "Brand resources | UBLDA",
      "/links": "Club links | UBLDA",
    };
    document.title = pageTitles[pathname] || "UBLDA";
    let disposed = false;
    let frame = 0;
    const el = root.current;
    if (!el) return;
    const wordmark = el.querySelector<HTMLElement>(".eq-wordmark");
    const sections = [...el.querySelectorAll<HTMLElement>("[data-tone]")];
    const navLinks = [...el.querySelectorAll<HTMLAnchorElement>(".eq-header nav a")];
    let activeSection: HTMLElement | undefined;
    const update = () => {
      frame = 0;
      // Read geometry first. Keep frequently changing transform values on the
      // wordmark itself so they don't invalidate styles for the entire site.
      const section = sections.find(section => {
        const r = section.getBoundingClientRect();
        return r.top <= 80 && r.bottom > 80;
      });
      const mobileHeader = innerWidth <= 768 || (innerWidth <= 1024 && matchMedia("(pointer: coarse)").matches);
      const start = mobileHeader ? 0 : innerHeight / 2 - 34;
      const y = home ? Math.max(0, start - scrollY) : 0;
      const scale = home && !mobileHeader ? 1 + Math.max(0, 1 - scrollY / (innerHeight * 0.65)) * 0.5 : 1;
      const yValue = `${y}px`, scaleValue = String(scale);
      if (wordmark && wordmark.style.getPropertyValue("--brand-y") !== yValue)
        wordmark.style.setProperty("--brand-y", yValue);
      if (wordmark && wordmark.style.getPropertyValue("--brand-scale") !== scaleValue)
        wordmark.style.setProperty("--brand-scale", scaleValue);
      const visible = String(mobileHeader || !home || scrollY > innerHeight * 0.35);
      if (el.dataset.navVisible !== visible) el.dataset.navVisible = visible;
      const tone = section?.dataset.tone || "teal";
      if (el.dataset.headerTone !== tone) el.dataset.headerTone = tone;
      if (home && section !== activeSection) {
        navLinks.forEach(link => {
          if (link.hash && link.hash.slice(1) === section?.id) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
        activeSection = section;
      }
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", scroll);
    update();
    const refresh = () => { if (!disposed) ScrollTrigger.refresh(); };
    document.fonts.ready.then(refresh);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      removeEventListener("scroll", scroll);
      removeEventListener("resize", scroll);
    };
  }, [home, pathname]);
  useEffect(() => {
    let disposed = false;
    let frame = 0;
    // Wait for page typography and its scroll measurements before following a
    // destination. A new history key also covers repeated clicks on the same URL.
    document.fonts.ready.then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        if (disposed) return;
        let id = hash.slice(1);
        try { id = decodeURIComponent(id); } catch { /* Keep malformed fragments harmless. */ }
        const target = id ? document.getElementById(id) : root.current?.querySelector<HTMLElement>("main");
        if (!target) return;
        // Animate intentional same-page navigation with the browser's own
        // interruptible scroll. New pages and reduced motion arrive immediately.
        const samePage = previousPathname.current === pathname && previousLocation.current !== locationKey;
        const behavior = samePage ? samePageScrollBehavior() : "instant";
        if (hash) target.scrollIntoView({ behavior, block: "start" });
        else window.scrollTo({ top: 0, left: 0, behavior });
        if (hash || previousLocation.current !== locationKey) {
          const heading = id && id !== "main-content" ? target.querySelector<HTMLElement>("h1, h2, h3") || target : target;
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
        previousLocation.current = locationKey;
        previousPathname.current = pathname;
      });
    });
    return () => { disposed = true; cancelAnimationFrame(frame); };
  }, [hash, pathname, locationKey]);
  let content: ReactNode;
  if (home)
    content = (
      <>
        <Splash />
        <Hero
          artwork={false}
          title={
            <>
              Disability in
              <br />
              business at
              <br />
              Michigan.
            </>
          }
          description="Meet students and professionals across the U-M community. Explore careers in disability and business, learn from advocates and find ways to get involved."
        />
        <Story />
        <SpeakerGallery preview />
        <Careers />
        <Values />
        <Programs />
        <section className="eq-network" data-tone="cream" aria-label="Our network">
          <NetworkLogos />
        </section>
        <UpcomingEvents preview />
        <PastEvents preview />
        <TeamSection />
        <CTA />
      </>
    );
  else if (pathname === "/about")
    content = (
      <>
        <Hero
          artwork={false}
          label="Our Story"
          title={
            <>
              Our club at
              <br />
              Michigan Ross
            </>
          }
          description="We are Undergraduate Business Leaders for Diverse Abilities (UBLDA), a student organization at Michigan Ross, open to every U-M student."
        />
        <Story full />
        <Values />
        <CTA />
      </>
    );
  else if (pathname === "/team")
    content = (
      <>
        <TeamSection page />
        <CTA />
      </>
    );
  else if (pathname === "/speakers") content = <><Speakers /><CTA /></>;
  else if (pathname === "/events") content = <EventsPage />;
  else if (pathname === "/join") content = <JoinPage />;
  else if (pathname === "/brand") content = <BrandPage />;
  else if (pathname === "/links") content = <LinksPage />;
  else content = null;
  return (
    <MotionPreference value={motionPaused}>
    <div
      ref={root}
      className="eq-site"
      data-header-tone="teal"
      data-nav-visible={!home}
      data-motion-paused={motionPaused}
    >
      <a className="eq-skip" href="#main-content">
        Skip to content
      </a>
      <Header key={pathname} home={home} paused={motionPaused} systemMotion={systemMotion} onToggleMotion={toggleMotion} />
      <main id="main-content" tabIndex={-1}>{content}</main>
      <Footer />
      <EventPromo />
    </div>
    </MotionPreference>
  );
}
