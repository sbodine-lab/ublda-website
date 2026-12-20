import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { AnimatedMark } from "./BrandMotion";
import { useMotionPaused } from "./motionPreference";
import { PrintIcon, type PrintName } from "./PrintIcon";
import { MEMBERSHIP_FORM_URL, REMOVAL_FORM_URL } from "../../lib/forms";
import { MeshGradient } from "@paper-design/shaders-react";

const pages = [
  ["About UBLDA", "/about", "/prints/menu/about.jpg"],
  ["Guest speakers", "/speakers", "/prints/menu/speakers.jpg"],
  ["Our team", "/team", "/prints/menu/team.jpg"],
  ["Consulting", "/consulting", "/prints/menu/consulting.jpg"],
  ["Partner with us", "/partnerships", "/prints/menu/partner.jpg"],
  ["Club links", "/links", "/prints/menu/links.jpg"],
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
                <img src={img} alt="" />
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
              home || consulting
                ? "/prints/menu/consulting.jpg"
                : "/prints/menu/about.jpg"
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
    "Justice Bernstein described his fight for accessible seating at Michigan Stadium and the role of the courts in disability rights.",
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
    "Damon’s documentary Resilience Revealed tells the story of Ann Arbor’s disability rights movement through the people who led it.",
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
    "Ross alum and co-founder of Nestidd",
    "Parker returned to Ross to explain how he built a real estate business around the housing needs of people with disabilities.",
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
            What did you notice
            <br />
            that your team missed?
          </h2>
          <p>
            A founder spotted a gap in housing. An advocate challenged a
            stadium’s seating plan. Meet the people who saw a barrier and
            decided to change it.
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
    "Find peers who understand what it’s like to navigate Ross with a disability.",
    "Share what works for you, ask for advice and advocate for changes on campus. Students from every major are welcome, with or without a disability.",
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
    "Andrew Parker went from law and affordable housing to co-founding Nestidd. We asked how he made the transition.",
    "home",
    "Explore the conversation",
    "/events/nestidd",
    "careers",
  ],
  [
    "Consulting",
    "Advise a company or nonprofit on a business decision.",
    "Our consulting program has a separate application. Analysts research a question, compare options and present a recommendation to the client.",
    "work",
    "Explore consulting",
    "/consulting",
    "consulting",
  ],
  [
    "Client work",
    "Could Arc University reach learners nationwide and cover its costs?",
    "Seven UBLDA analysts studied enrollment, funding and the costs of live and recorded classes for Arc Thrift Stores.",
    "education",
    "Read the project story",
    "/consulting/work",
    "recent-events",
  ],
];
function CampusFilm() {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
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
      setInView(e.isIntersecting);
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
      <div className="film-glass" />
      <div className="film-color">
        {inView && !paused && (
          <MeshGradient
            colors={["#082d4c", "#21716f", "#0a3658", "#ac8048"]}
            speed={0.26}
            maxPixelCount={550000}
            grainOverlay={0.09}
          />
        )}
      </div>
    </div>
  );
}
function FilmPlayer({
  dialog,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
}) {
  const video = useRef<HTMLVideoElement>(null);
  return (
    <dialog
      ref={dialog}
      className="club-player"
      aria-label="Build for access, a UBLDA film"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      onClose={() => {
        video.current?.pause();
        const background =
          document.querySelector<HTMLVideoElement>(".club-film video");
        if (background && background.getBoundingClientRect().bottom > 0)
          void background.play().catch(() => {});
      }}
    >
      <div>
        <button aria-label="Close film" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <video
          ref={video}
          controls
          playsInline
          preload="none"
          aria-label="Build for access, 38 seconds, instrumental music with on-screen text"
          src="/prints/access.mp4"
        />
        <details>
          <summary>Film transcript</summary>
          <p>
            Instrumental music. The UBLDA mark opens onto the University of
            Michigan campus.
          </p>
          <p>Who gets a say in what you build?</p>
          <p>
            On your team. Caption the pitch. A deaf teammate can follow the
            video and weigh in.
          </p>
          <p>
            In your business. Make checkout work with a keyboard. A customer can
            finish the order.
          </p>
          <p>
            At Michigan Ross, students with and without disabilities find
            community and advocate for access together.
          </p>
          <p>
            UBLDA Consulting. Arc Thrift Stores asked us whether its employee
            classes could reach learners nationwide and cover their costs. Seven
            student analysts studied enrollment, funding and the cost of live
            vs. recorded classes.
          </p>
          <p>
            Build for access. Join UBLDA, Undergraduate Business Leaders for
            Diverse Abilities. <Link to="/join">ublda.org/join</Link>
          </p>
        </details>
      </div>
    </dialog>
  );
}
export function ClubHome() {
  const dialog = useRef<HTMLDialogElement>(null);
  function watchFilm() {
    const player = dialog.current;
    const trailer = player?.querySelector("video");
    if (!player || !trailer) return;
    document.querySelector<HTMLVideoElement>(".club-film video")?.pause();
    player.showModal();
    trailer.currentTime = 0;
    void trailer.play().catch(() => {});
  }
  return (
    <>
      <FilmPlayer dialog={dialog} />
      <div className="club-opening">
        <CampusFilm />
        <div className="club-first">
          <section className="club-hero">
            <Thread>Michigan Ross</Thread>
            <div>
              <h1>
                Disability and business.
                <br />
                Change how we work.
              </h1>
              <div className="film-actions">
                <Link className="club-btn" to="/join">
                  Join UBLDA
                </Link>
                <button
                  className="watch-film"
                  aria-haspopup="dialog"
                  onClick={watchFilm}
                >
                  <Play size={16} fill="currentColor" /> Watch the film
                </button>
              </div>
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
                A teammate who uses a screen reader can spot a problem in your
                checkout before it costs you a customer. Who do you involve when
                you build a business?
              </p>
              <p>
                At UBLDA, students with and without disabilities find community,
                advocate for access at Michigan and learn to lead teams where
                different perspectives shape decisions.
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
        <h2>Who should speak at Ross next?</h2>
        <img loading="lazy" src="/prints/team.webp" alt="" />
        <p>
          Our student board selects speakers and plans events. Tell us who you’d
          invite and what you’d ask them.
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
          <a href="/prints/credits.txt">Film credits</a>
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
