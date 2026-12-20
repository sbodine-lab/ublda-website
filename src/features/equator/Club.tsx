import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronRight, Pause, Play } from "lucide-react";
import { AnimatedMark } from "./BrandMotion";
import { useMotionPaused } from "./motionPreference";
import { PrintIcon, type PrintName } from "./PrintIcon";
import { MEMBERSHIP_FORM_URL, REMOVAL_FORM_URL } from "../../lib/forms";
import { MeshGradient } from "@paper-design/shaders-react";

const pages = [
  ["About UBLDA", "/about", "/prints/community.webp"],
  ["Guest speakers", "/speakers", "/prints/voice.webp"],
  ["Our team", "/team", "/prints/team.webp"],
  ["Consulting", "/consulting", "/prints/work.webp"],
  ["Partner with us", "/partnerships", "/prints/partner.webp"],
  ["Club links", "/links", "/prints/links.webp"],
];
function Brand() {
  return (
    <Link to="/" className="club-brand" aria-label="UBLDA home">
      <AnimatedMark />
      UBLDA
    </Link>
  );
}

export function Header({
  home,
  systemMotion,
  onToggleMotion,
}: {
  home: boolean;
  systemMotion: boolean;
  onToggleMotion: () => void;
}) {
  const paused = useMotionPaused();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const expanded = open || hover;
  const [moved, setMoved] = useState(false);
  const head = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const consulting = pathname.startsWith("/consulting");
  const showCard =
    pathname !== "/join" && (!consulting || pathname === "/consulting");

  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const scroll = () => {
      setMoved(window.scrollY > 50);
      head.current?.style.setProperty(
        "--card-y",
        Math.max(0, innerHeight - 118 - scrollY) + "px",
      );
    };
    const close = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) {
        setOpen(false);
        setHover(false);
      }
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    document.addEventListener("pointerdown", close);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      document.removeEventListener("pointerdown", close);
    };
  }, []);
  return (
    <header
      ref={head}
      className={
        "club-head" + (!moved ? " at-top" : "") + (home ? " on-home" : "")
      }
    >
      <nav aria-label="Main">
        <Brand />
        <Link to="/events">Events</Link>
        <div
          className="club-explore"
          ref={menu}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") setHover(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHover(false);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setHover(false);
              trigger.current?.focus();
            }
          }}
        >
          <button
            ref={trigger}
            aria-expanded={expanded}
            aria-controls="club-menu"
            onClick={() => {
              setHover(false);
              setOpen(!open);
            }}
          >
            Explore
          </button>
          <div hidden={!expanded} id="club-menu">
            {pages.map(([label, url, img]) => (
              <Link
                key={url}
                to={url}
                onClick={() => {
                  setOpen(false);
                  setHover(false);
                }}
              >
                <img src={img.replace(".webp", "-sm.webp")} alt="" />
                {label}
                <ChevronRight size={16} />
              </Link>
            ))}
          </div>
        </div>
        <Link className="club-consult" to="/consulting">
          Consulting
        </Link>
        <Link to="/join">Join</Link>
        {!systemMotion && (
          <button
            className="club-pause"
            onClick={onToggleMotion}
            aria-label={paused ? "Resume animations" : "Pause animations"}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
        )}
      </nav>
      {showCard && (
        <Link
          className="club-float"
          to={home ? "/consulting" : consulting ? "/consulting/apply" : "/join"}
        >
          <img
            src={
              home || consulting ? "/prints/work-sm.webp" : "/prints/community-sm.webp"
            }
            alt=""
          />
          <span>
            {home
              ? "UBLDA Consulting"
              : consulting
                ? "Winter 2027 recruitment"
                : "Join UBLDA"}
            <small>
              {home
                ? "Explore the program"
                : consulting
                  ? "Analyst opportunities"
                  : "Open to all U-M students"}
            </small>
          </span>
          <i>
            <ChevronRight size={18} />
          </i>
        </Link>
      )}
    </header>
  );
}
function Thread({ children }: { children: string }) {
  return (
    <div className="club-thread" aria-hidden="true">
      <i />
      <span>{children}</span>
      <i />
    </div>
  );
}
const guests = [
  [
    "Richard H. Bernstein",
    "bernstein",
    "Michigan Supreme Court Justice",
    "How do you get a stadium to change who can sit where? Justice Bernstein told us about his fight for accessible seating at Michigan Stadium.",
  ],
  [
    "Aparna Joshi",
    "joshi",
    "Professor at Michigan Ross",
    "When does a manager mistake familiarity for talent? Professor Joshi examined the unwritten rules that shape how employers see candidates.",
  ],
  [
    "Scott E. Page",
    "page",
    "University of Michigan professor",
    "Professor Page showed how people who approach a problem differently can catch what everyone else on a team missed.",
  ],
  [
    "Zach Damon",
    "damon",
    "Filmmaker and disability rights advocate",
    "Damon brought the history of disability rights in Ann Arbor into the room through his work as a documentary filmmaker.",
  ],
  [
    "Lloyd Lewis",
    "lewis",
    "CEO of Arc Thrift Stores",
    "Our conversation about employment at Arc led to a student consulting project on education for store employees.",
  ],
  [
    "Rashi Wathore",
    "wathore",
    "MBA student, Michigan Ross",
    "After working in audit and technology consulting, Wathore joined us to discuss internships and disability at work from an MBA student’s perspective.",
  ],
  [
    "Andrew Parker",
    "parker",
    "Ross alum and founder of Nestidd",
    "Parker came back to campus to talk about starting a housing company for people with disabilities.",
  ],
];
function Conversations() {
  const [index, setIndex] = useState(0);
  const touch = useRef(0);
  return (
    <section
      className="club-talks"
      id="our-work"
      aria-label="Guest speakers"
      aria-roledescription="carousel"
    >
      <div className="club-row">
        <span>Our speakers</span>
        <div>
          <h2>
            Who gets a chance at work?
            <br />
            Ask the people changing that.
          </h2>
          <p>
            We invite founders, advocates and researchers to Michigan Ross. Here
            are a few questions we’ve explored together.
          </p>
        </div>
        <Link to="/speakers">Meet our speakers</Link>
      </div>
      <div
        className="club-deck"
        aria-live="polite"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = touch.current - e.changedTouches[0].clientX;
          if (Math.abs(d) > 45)
            setIndex(
              Math.max(0, Math.min(guests.length - 1, index + Math.sign(d))),
            );
        }}
      >
        <div
          className="club-track"
          style={{ "--slide": index } as CSSProperties}
        >
          {guests.map((_, i) => {
            const [name, img, role, story] = guests[i];
            return (
              <article key={name} aria-hidden={i !== index}>
                <div>
                  <div className="portrait-frame">
                    <img
                      loading="lazy"
                      src={"/guests/" + img + ".webp"}
                      alt=""
                    />
                  </div>
                  <h3>{name}</h3>
                  <p>{role}</p>
                </div>
                <p>{story}</p>
              </article>
            );
          })}
        </div>
      </div>
      <div className="club-controls">
        <button
          aria-label="Previous speaker"
          disabled={!index}
          onClick={() => setIndex(index - 1)}
        >
          <ArrowLeft />
        </button>
        <button
          aria-label="Next speaker"
          disabled={index === guests.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
const chapters = [
  [
    "Community",
    "Meet students from across Michigan who care about disability and business.",
    "Every U-M student can join, with or without a disability.",
    "community",
    "Join UBLDA",
    "/join",
    "what-we-stand-for",
  ],
  [
    "Events",
    "Bring a question you wouldn’t ask in a job interview.",
    "At our December panel, students stayed over dinner to discuss whether to tell an employer about a disability.",
    "voice",
    "Read the recap",
    "/events/december-panel",
    "events",
  ],
  [
    "Careers",
    "Find out how a Ross alum turned a housing problem into a company.",
    "Andrew Parker founded Nestidd to help people with disabilities find homes. We asked how he got started.",
    "home",
    "Explore the conversation",
    "/events/nestidd",
    "careers",
  ],
  [
    "Consulting",
    "Work with a company or nonprofit on a decision it faces.",
    "Our consulting program has a separate application. Analysts research a question, compare options and present a recommendation to the client.",
    "work",
    "Explore consulting",
    "/consulting",
    "consulting",
  ],
  [
    "Client work",
    "Could Arc take classes online and keep the sense of community employees found in stores?",
    "Seven UBLDA analysts studied enrollment, funding and the costs of live and recorded classes for Arc Thrift Stores.",
    "education",
    "Read the project story",
    "/consulting/work",
    "recent-events",
  ],
];
function MarkFilm() {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el || paused) return;
    const mobile = matchMedia("(max-width:767px)");
    const changeFilm = () => {
      el.poster = mobile.matches ? "/prints/portrait.jpg" : "/prints/mark.jpg";
      el.load();
      if (el.getBoundingClientRect().bottom > 0) void el.play().catch(() => {});
    };
    mobile.addEventListener("change", changeFilm);
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(el);
    return () => {
      mobile.removeEventListener("change", changeFilm);
      observer.disconnect();
      el.pause();
    };
  }, [paused]);
  return (
    <div className="club-film" aria-hidden="true">
      {!paused && (
        <video
          ref={film}
          poster={
            matchMedia("(max-width:767px)").matches
              ? "/prints/portrait.jpg"
              : "/prints/mark.jpg"
          }
          muted
          loop
          playsInline
        >
          <source
            media="(max-width:767px)"
            src="/prints/portrait.mp4"
            type="video/mp4"
          />
          <source src="/prints/mark.mp4" type="video/mp4" />
        </video>
      )}
      <div />
      <span />
    </div>
  );
}
export function ClubHome() {
  return (
    <>
      <div className="club-opening">
        <MarkFilm />
        <div className="club-first">
          <section className="club-hero">
            <Thread>Michigan Ross</Thread>
            <div>
              <h1>
                Disability and business.
                <br />A club for every major.
              </h1>
              <Link className="club-btn" to="/join">
                Join UBLDA
              </Link>
            </div>
            <div className="club-facts">
              <span>
                Open to all <br />
                U-M students
              </span>
              <span>
                No application
                <br />
                to join
              </span>
              <span>
                Speakers and
                <br />
                career events
              </span>
              <span>
                Michigan Ross
                <br />
                Ann Arbor
              </span>
            </div>
          </section>
        </div>
        <section className="club-why" id="our-story">
          <div id="intro">
            <h2>Why UBLDA?</h2>
            <div className="club-story-copy">
              <p>
                When should you tell a recruiter about a disability? What if you
                can do the job, but the interview itself gets in the way?
              </p>
              <p>
                At Undergraduate Business Leaders for Diverse Abilities, we
                bring those questions to employers and advocates. We meet other
                students navigating the same decisions and work together to make
                hiring more accessible.
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="club-book">
        <Conversations />
        <section id="capabilities">
          <div className="club-row">
            <span>Club life</span>
            <h2>
              What you can do
              <br />
              at UBLDA
            </h2>
            <Link to="/events">View events</Link>
          </div>
          <div className="club-chapters">
            <div className="club-stage" aria-hidden="true">
              <div>
                {chapters.map(([tag, , , print], i) => (
                  <figure key={tag} className={i === 0 ? "current" : ""}>
                    <PrintIcon
                      name={print as PrintName}
                      landOn="current"
                      breathe
                    />
                    <figcaption>
                      <AnimatedMark />
                      {tag}
                      <small>0{i + 1} / 05</small>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
            <div>
              {chapters.map(([tag, title, body, print, label, url, id], i) => (
                <article className="club-step" key={tag} id={id}>
                  <PrintIcon name={print as PrintName} />
                  <div>
                    <span>0{i + 1}</span>
                    <span>{tag}</span>
                  </div>
                  <div>
                    <div>
                      <h3>{title}</h3>
                    </div>
                    <p>
                      {body}
                      <Link to={url}>{label}</Link>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>
      <section className="club-team" id="team">
        <span>Our team</span>
        <h2>Who would you like to hear from on campus?</h2>
        <img loading="lazy" src="/prints/team.webp" alt="" />
        <p>
          Our student board plans events and invites guest speakers. Tell us
          whose work you’re curious about or what you’d like to help organize.
        </p>
        <div className="club-board">
          <AnimatedMark />
          <span>Undergraduate Business Leaders for Diverse Abilities</span>
          <Link to="/team">Meet the board</Link>
        </div>
      </section>
    </>
  );
}
export function Footer() {
  const { pathname } = useLocation();
  const paused = useMotionPaused();
  const footer = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(footer.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <footer className="club-end" ref={footer}>
      {visible && !paused && (
        <MeshGradient
          className="club-mesh"
          colors={["#0a3658", "#347579", "#0a3658", "#886528"]}
          speed={0.35}
          grainMixer={0.3}
          grainOverlay={0.08}
        />
      )}
      <div className="club-invite">
        <Thread>Michigan Ross</Thread>
        <h2>Join UBLDA</h2>
        <p>
          Open to every U-M student, with or without a disability. Sign up for
          event invitations and club news.
        </p>
        {pathname === "/join" ? (
          <a href={MEMBERSHIP_FORM_URL} className="club-btn">
            Open membership form
          </a>
        ) : (
          <Link to="/join" className="club-btn">
            Join the club
          </Link>
        )}
      </div>
      <div className="club-directory">
        <div>
          <Brand />
          <p>Undergraduate Business Leaders for Diverse Abilities</p>
        </div>
        <nav aria-label="Membership">
          <Link to="/">Home</Link>
          <Link to="/join">Join UBLDA</Link>
          <Link to="/events">Events</Link>
        </nav>
        <nav aria-label="Explore">
          {pages.map(([label, url]) => (
            <Link key={url} to={url}>
              {label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Contact">
          <a href="mailto:snaber@umich.edu">Contact us</a>
          <a href="mailto:snaber@umich.edu?subject=Accessibility%20support">
            Accessibility support
          </a>
          <a href={REMOVAL_FORM_URL}>Unsubscribe</a>
        </nav>
        <nav aria-label="Social">
          <a href="https://www.linkedin.com/company/ublda/">LinkedIn</a>
          <a href="https://www.instagram.com/michiganublda/">Instagram</a>
        </nav>
        <small>
          © {new Date().getFullYear()} UBLDA · Michigan Ross · 701 Tappan
          Avenue, Ann Arbor
        </small>
      </div>
    </footer>
  );
}
