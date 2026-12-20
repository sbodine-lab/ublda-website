import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { AnimatedMark } from "./BrandMotion";
import { useMotionPaused } from "./motionPreference";
import { MEMBERSHIP_FORM_URL, REMOVAL_FORM_URL } from "../../lib/forms";

// Menu thumbnails are Blender still lifes of club objects (studio-src/stills.py).
const pages = [
  ["About UBLDA", "/about"],
  ["Guest speakers", "/speakers"],
  ["Our team", "/team"],
  ["Consulting", "/consulting"],
  ["Partner with us", "/partnerships"],
  ["Club links", "/links"],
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

  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let last = -1;
    const scroll = () => {
      setMoved(window.scrollY > 50);
      const y = Math.max(0, innerHeight - 118 - scrollY);
      if (y === last) return;
      last = y;
      head.current?.style.setProperty("--card-y", y + "px");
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
            {pages.map(([label, url]) => (
              <Link
                key={url}
                to={url}
                onClick={() => {
                  setOpen(false);
                  setHover(false);
                }}
              >
                {label}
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
    </header>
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
              <article key={name} aria-hidden={i !== index} onClick={i !== index ? () => setIndex(i) : undefined}>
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
// Dates and facts follow the club's own records (areas/events, areas/consulting).
const year: [string, string, string, string?, string?, string?][] = [
  ["Mar 11", "A founder on building a company", "Andrew Parker, a Ross BBA alum, told us how he co-founded Nestidd to house people with intellectual and developmental disabilities.", "careers", "/events#andrew-parker-nestidd", "Event details"],
  ["April", "A CEO on hiring people with disabilities", "Lloyd Lewis of Arc Thrift Stores joined our second fireside chat to talk about the hundreds of people with disabilities his stores employ.", "events"],
  ["October", "Seven analysts, one real client", "Our consulting team studied whether Arc University could reach learners nationwide and cover its costs.", "consulting", "/consulting", "About UBLDA Consulting"],
  ["Dec 3", "A Michigan Supreme Court justice at Ross", "Justice Richard Bernstein, Professor Aparna Joshi and Zach Damon talked about disability and careers after opening remarks from Professor Scott Page. Students stayed for dinner.", "recent-events", "/speakers", "Meet the speakers"],
  ["Jan 13", "Find us at Winterfest", "Membership is free and open to every U-M student, with or without a disability.", "what-we-stand-for", "/join", "Join UBLDA"],
];
function HeroFilm() {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el || paused) return;
    const mobile = matchMedia("(max-width:767px)");
    const changeFilm = () => {
      el.poster = mobile.matches ? "/film/trailer-portrait.jpg" : "/film/trailer-clean.jpg";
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
              ? "/film/trailer-portrait.jpg"
              : "/film/trailer-clean.jpg"
          }
          muted
          loop
          playsInline
        >
          <source
            media="(max-width:767px)"
            src="/film/trailer-portrait.mp4"
            type="video/mp4"
          />
          <source src="/film/trailer-clean.mp4" type="video/mp4" />
        </video>
      )}
      <div className="film-glass" />
      <div className="film-color" />
    </div>
  );
}
function FilmReel({ onWatch }: { onWatch: () => void }) {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el || paused) return;
    const observer = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? void el.play().catch(() => {}) : el.pause()),
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      el.pause();
    };
  }, [paused]);
  return (
    <section className="club-reel" aria-labelledby="reel-title">
      <div className="club-row">
        <span>The film</span>
        <div>
          <h2 id="reel-title">
            The business case and
            <br />
            the moral case are the same case.
          </h2>
          <p>
            Thirty seconds, from the day the Americans with Disabilities Act was
            signed to the research our speakers bring to Ross. Real footage, no
            renders.
          </p>
        </div>
        <button className="reel-link" onClick={onWatch}>
          Watch with sound
        </button>
      </div>
      <div className="reel-frame">
        {paused ? (
          <img src="/film/trailer-clean.jpg" alt="" />
        ) : (
          <video
            ref={film}
            poster="/film/trailer-clean.jpg"
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            src="/film/trailer-clean.mp4"
          />
        )}
        <button className="reel-pill" onClick={onWatch}>
          <i>
            <Play size={14} fill="currentColor" />
          </i>
          <span>
            The same case
            <small>A UBLDA film · 0:30</small>
          </span>
        </button>
      </div>
    </section>
  );
}
export const FILM_LINES = [
  "July 26, 1990. President George H. W. Bush, signing the Americans with Disabilities Act: \u201cLet the shameful wall of exclusion finally come tumbling down.\u201d",
  "The Americans with Disabilities Act becomes law.",
  "Headlines: \u201cFor Disabled Workers, a Tight Labor Market Opens New Doors\u201d (The New York Times, October 25, 2022). \u201cRemote work boosts opportunities for workers with disabilities\u201d (Axios, October 13, 2022).",
  "One in six people on earth lives with a significant disability.",
  "Companies that lead on disability inclusion earned 28% more revenue.",
  "Teams that think differently can outperform teams of the best individuals.",
  "The business case and the moral case are the same case.",
  "Build for everyone. Join UBLDA.",
];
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
      aria-label="The same case, a UBLDA film"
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
          poster="/film/trailer.jpg"
          aria-label="The same case, a 30 second UBLDA film with sound and on-screen text"
          src="/film/trailer.mp4"
        />
        <details>
          <summary>Film transcript</summary>
          <p>
            Real footage: the 1990 signing of the Americans with Disabilities
            Act (White House film, National Archives, public domain), licensed
            stock clips from Pexels, and UBLDA's own photo from our December
            panel. Music and sound effects from Pixabay.
          </p>
          {FILM_LINES.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>
            Sources: National Archives transcript of the ADA signing remarks;
            The New York Times (Oct. 25, 2022); Axios (Oct. 13, 2022); World
            Health Organization, Global report on health equity for persons
            with disabilities (2022); Accenture, Getting to Equal (2018); Lu
            Hong and Scott E. Page, PNAS (2004).{" "}
            <Link to="/join">Join UBLDA</Link>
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
    const film = player?.querySelector("video");
    if (!player || !film) return;
    document.querySelector<HTMLVideoElement>(".club-film video")?.pause();
    player.showModal();
    film.currentTime = 0;
    void film.play().catch(() => {});
  }
  return (
    <>
      <FilmPlayer dialog={dialog} />
      <div className="club-opening">
        <HeroFilm />
        <div className="club-first">
          <section className="club-hero">
            <div>
              <h1>
                Disability changes
                <br />
                how we do business.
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
            </div>
          </section>
        </div>
        <section className="club-why" id="our-story">
          <div id="intro">
            <h2>Why UBLDA?</h2>
            <div className="club-story-copy">
              <p>
                Who gets to shape a business? A founder who tests checkout with
                a screen reader user can catch a problem before it costs a sale.
                A team that captions a pitch can hear from more of its members.
              </p>
              <p>
                At Michigan Ross, students with and without disabilities join
                UBLDA to learn from each other, advocate for access on campus
                and build businesses that serve more people.
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="club-book">
        <FilmReel onWatch={watchFilm} />
        <Conversations />
        <section id="capabilities" className="club-year">
          <div className="club-row">
            <span>This year</span>
            <h2>
              What members
              <br />
              did this year
            </h2>
            <Link to="/events">View events</Link>
          </div>
          <ol className="year-list">
            {year.map(([date, title, body, id, url, label]) => (
              <li key={title} id={id}>
                <time>{date}</time>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                  {url && <Link to={url}>{label}</Link>}
                </div>
                {date === "Dec 3" && (
                  <img src="/guests/panel_group.webp" alt="Panelists and students after the December panel" loading="lazy" decoding="async" />
                )}
                {date === "October" && <strong aria-hidden="true">7</strong>}
              </li>
            ))}
          </ol>
        </section>
      </div>
      <section className="club-team" id="team">
        <span>Our team</span>
        <h2>Who should speak at Ross next?</h2>
        <img loading="lazy" src="/guests/panel_room.webp" alt="Students at UBLDA’s December panel at Ross" />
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
  return (
    <footer className="club-end">
      <div className="club-invite">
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
          <a href="/prints/credits.txt">Media credits</a>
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
