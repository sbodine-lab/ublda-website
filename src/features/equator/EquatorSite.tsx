import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { NetworkLogos } from "./NetworkLogos";
import { RibbonJourney } from "./RibbonJourney";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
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
  StoryArtwork,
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
    title: <>Getting<br />{' '}hired</>,
    icon: "inclusion",
    a: "Can someone who uses a screen reader fill out a job application and schedule an interview?",
    b: "Even a single unlabeled button can keep a qualified applicant from getting an interview.",
  },
  {
    title: <>Finding<br />{' '}a home</>,
    icon: "shared",
    a: "What does it take to find a home near work, family and the services you use?",
    b: "Ross alum Andrew Parker spoke with us about building Nestidd, a housing company for people with intellectual and developmental disabilities.",
  },
  {
    title: <>Learning<br />{' '}at work</>,
    icon: "learning",
    a: "Arc Thrift Stores offers employees classes on everyday skills, from managing money to using a computer.",
    b: "That program, Arc University, is the subject of our first consulting project.",
  },
  {
    title: <>Planning<br />{' '}an event</>,
    icon: "listening",
    a: "Can everyone get into the room, follow the discussion and ask a question?",
    b: "Access starts with decisions student organizers make, like choosing a venue and arranging captions.",
  },
  {
    title: <>Life<br />{' '}at Ross</>,
    icon: "community",
    a: "Our MBA counterparts at Business Leaders for Diverse Abilities host the RossAbilities Conference.",
    b: "UBLDA members have attended the conference to hear how people across industries approach disability at work.",
  },
];
const programs = [
  [
    "Speaker events",
    "Ask a founder how they started their company or an employer how they support workers with disabilities.",
    "/events",
    "See past talks",
  ],
  [
    "Disability advocacy",
    "Bring up a barrier you’ve noticed on campus or at work. It could be the starting point for a club discussion.",
    "/about",
    "About UBLDA",
  ],
  [
    "Student consulting",
    "Undergraduates can apply to research a business question for a client. Our first team works with Arc Thrift Stores of Colorado.",
    "/consulting",
    "See the project",
  ],
  [
    "Career questions",
    "Talk to speakers about their first jobs and the paths that led them into fields like housing and retail.",
    "/events",
    "Browse events",
  ],
  [
    "Meet MBA students",
    "Get to know members of Business Leaders for Diverse Abilities, the MBA club at Ross.",
    "/about",
    "About the club",
  ],
  [
    "General membership",
    "Students from every U-M school are welcome, with or without a disability. There’s no application or interview.",
    "/join",
    "Membership details",
  ],
  [
    "Workshops",
    "We’re developing workshops on disability in business. We’ll email members when the first one is scheduled.",
    "/join",
    "Get updates",
  ],
  [
    "Student leadership",
    "Have a speaker in mind or want to help plan an event? Get in touch with our student board.",
    "/team",
    "Meet the board",
  ],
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
  const links = home
    ? [
        ["/#our-story", "Our Story"],
        ["/#what-we-stand-for", "Topics we explore"],
        ["/#capabilities", "What we do"],
        ["/#our-work", "Our Community"],
        ["/events", "Events"],
        ["/#team", "Team"],
        ["/consulting", "UBLDA Consulting"],
      ]
    : [
        ["/about", "Our Story"],
        ["/#what-we-stand-for", "Topics we explore"],
        ["/events", "Events"],
        ["/team", "Team"],
        [MEMBERSHIP_FORM_URL, "Join UBLDA"],
        ["/consulting", "UBLDA Consulting"],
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
          Undergraduate Business Leaders for Diverse Abilities (UBLDA) is a
          student organization affiliated
          with the Stephen M. Ross School of Business.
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
          In April 2026, students gathered at Ross to talk with Lloyd Lewis,
          CEO of Arc Thrift Stores.
        </Words>
        <Words>
          He joined us from Colorado to discuss how the stores employ people
          with intellectual and developmental disabilities.
        </Words>
        <Words indent>
          That fall, Arc Thrift became our first consulting client.
        </Words>
        <Words indent>
          Seven student analysts joined the project to study Arc University,
          a program where employees learn skills they can use outside work.
        </Words>
        {full && (
          <div className="eq-story-origin" data-reveal>
            <h2>
              The team
              <br />{' '}
              behind UBLDA
            </h2>
            <p>
              We started UBLDA so undergraduates could talk about disability
              in the business decisions we study at Ross and make in our own clubs.
            </p>
            <p>
              You can join from any school at U-M. Come to a talk, suggest a
              speaker or help us plan an event.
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
      aria-label="Topics we explore"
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
        Sign up for club emails to join UBLDA. If you’d like to work on a
        consulting project, there’s a separate application and interview.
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
const stories = [
  {
    title: "Our first consulting client",
    art: "arc",
    text: "Arc Thrift Stores of Colorado employs people with intellectual and developmental disabilities. Our student team is studying its Arc University classes.",
    link: "/consulting",
  },
  {
    title: "The MBA club at Ross",
    art: "blda",
    text: "Business Leaders for Diverse Abilities (BLDA) hosts the annual RossAbilities Conference. Members of our undergraduate club attended the second conference.",
    link: "/about",
  },
  {
    title: "Past speakers",
    art: "conversations",
    text: "Lloyd Lewis discussed employment at Arc Thrift Stores. Andrew Parker shared how he built Nestidd, a housing company for people with disabilities.",
    link: "/events",
  },
];
function Community() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const move = (direction: number) => {
    const card = track.current?.querySelector<HTMLElement>("article");
    if (track.current && card)
      track.current.scrollBy({
        left: direction * (card.offsetWidth + 20),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  };
  return (
    <section
      className="eq-community eq-section"
      id="our-work"
      data-tone="cream"
    >
      <h2 data-reveal>
        Our guests and collaborators
      </h2>
      <div className="eq-carousel-controls">
        <button
          aria-label="Previous story"
          onClick={() => move(-1)}
          disabled={slide === 0}
        >
          <ArrowLeft />
        </button>
        <button
          aria-label="Next story"
          onClick={() => move(1)}
          disabled={atEnd}
        >
          <ArrowRight />
        </button>
        <span>
          {slide + 1} / {stories.length}
        </span>
      </div>
      <div
        className="eq-carousel"
        ref={track}
        onScroll={() => {
          const el = track.current;
          if (el) {
            setSlide(
              Math.round(
                el.scrollLeft /
                  ((el.firstElementChild as HTMLElement).offsetWidth + 20),
              ),
            );
            setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 5);
          }
        }}
      >
        {stories.map((story, i) => (
          <article
            key={story.title}
            className={`eq-story-card ${active === i ? "is-open" : ""}`}
          >
            <StoryArtwork kind={story.art} />
            <button
              className="eq-card-toggle"
              onClick={() => setActive(active === i ? null : i)}
              aria-expanded={active === i}
              aria-controls={`story-${i}`}
            >
              <h3>{story.title}</h3>
              <span className="eq-pill" aria-hidden="true">
                {active === i ? "−" : "+"}
              </span>
            </button>
            <div
              className="eq-card-detail"
              id={`story-${i}`}
              inert={active !== i}
            >
              <p>{story.text}</p>
              <Link to={story.link} className="eq-text-link" aria-label={`Learn more: ${story.title}`}>
                Learn more
                <ArrowUpRight size={18} />
              </Link>
            </div>
          </article>
        ))}
      </div>
      <section className="eq-network" aria-labelledby="network-heading">
        <h3 id="network-heading">Our network</h3>
        <NetworkLogos />
      </section>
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
              Be part of
              <br />
              the community.
            </h3>
            <p>
              Join UBLDA for speaker events, club updates, and opportunities to
              connect with students who care about disability inclusion in
              business.
            </p>
            <p>
              General membership is free and open to all U-M students. It is separate
              from the consulting team application.
            </p>
            <Button to={MEMBERSHIP_FORM_URL}>Join UBLDA</Button>
          </article>
          <article>
            <h3>
              Put your learning
              <br />
              into practice.
            </h3>
            <p>
              UBLDA Consulting is our pro bono student consulting program. Work
              with a team on real business questions for a client. Analyst positions
              are open to U-M undergraduates across all majors and class years,
              through a separate application and interview process.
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
          ["/events", "Upcoming events"],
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
          description="We host talks with business leaders and run a pro bono consulting team. Membership is free and open to every U-M student."
        />
        <Story />
        <Values />
        <Programs />
        <Community />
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
              Business is better
              <br />
              when everyone
              <br />
              belongs.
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
