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
import { REMOVAL_FORM_URL } from "../../lib/forms";

// Menu thumbnails are Blender still lifes of club objects (studio-src/stills.py).
const pages = [
  ["About UBLDA", "/about"],
  ["Guest speakers", "/speakers"],
  ["Our team", "/team"],
  ["Consulting", "/consulting"],
  ["Partner with us", "/partnerships"],
  ["Opportunities", "/opportunities"],
  ["Disability resources", "/resources"],
  ["Club links", "/links"],
  ["Contact us", "/contact"],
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
        <Link className="club-wide" to="/about">
          About
        </Link>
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
                className={url === "/about" || url === "/consulting" ? "club-narrow" : undefined}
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
        <Link className="club-wide" to="/consulting">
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
    "Professor Joshi examined the unwritten rules that shape how employers see job candidates.",
  ],
  [
    "Scott E. Page",
    "page",
    "Distinguished University Professor, U-M",
    "Professor Page opened our December panel on how someone who approaches a problem differently can catch what the rest of a team missed.",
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
    "Lewis’s April talk on employment at Arc led to our first consulting project, about the classes Arc runs for its employees.",
  ],
  [
    "Rashi Wathore",
    "wathore",
    "MBA student, Michigan Ross",
    "Wathore came to Ross from audit and technology consulting and spoke on our panel about internships and disability at work.",
  ],
  [
    "Andrew Parker",
    "parker",
    "Ross alum, co-founder and CEO of Nestidd",
    "Parker came back to Ross to explain how he built a real estate business around housing for people with intellectual and developmental disabilities.",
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
        <div>
          <h2>
            Who we heard from
            <br />
            <em>this year</em>
          </h2>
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
const yearImages = [
  ["/guests/parker.webp", "Andrew Parker"],
  ["/guests/lloyd_wide.webp", "UBLDA members after a fireside chat"],
  ["/consulting/arc-juan.webp", "An Arc Thrift Stores employee on the sales floor"],
  ["/guests/panel_group.webp", "Panelists and students after the December panel"],
  ["/guests/panel_room.webp", "Students at the December panel at Ross"],
];
// Traced's "how it works": a sticky photo on the left that changes as each
// dated step on the right reaches the middle of the screen.
function YearSteps() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach(
          (e) => e.isIntersecting && setActive(items.indexOf(e.target)),
        ),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className="year-steps">
      <div className="year-media">
        {yearImages.map(([src, alt], i) => (
          <img
            key={src}
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            className={i === active ? "on" : ""}
          />
        ))}
      </div>
      <ol ref={list}>
        {year.map(([date, title, body, id, url, label], i) => (
          <li key={title} id={id} className={i === active ? "on" : ""}>
            <div className="year-pills">
              <span>0{i + 1}</span>
              <time>{date}</time>
            </div>
            <div>
              <h3>{url ? <Link to={url}>{title}</Link> : title}</h3>
              <p>{body}</p>
              {label === "Join UBLDA" && (
                <Link className="club-btn" to={url!}>
                  {label}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
const year: [string, string, string, string?, string?, string?][] = [
  ["Mar 11", "A founder on building a company", "At our first fireside chat, Ross BBA alum Andrew Parker explained how he co-founded Nestidd to house people with intellectual and developmental disabilities.", "careers", "/events#andrew-parker-nestidd", "Event details"],
  ["April", "A CEO on hiring people with disabilities", "Lloyd Lewis of Arc Thrift Stores talked about running stores that employ hundreds of people with intellectual and developmental disabilities.", "events"],
  ["October", "The question Arc Thrift brought us", "Our consulting team took on whether Arc University, the classes Arc runs for employees, could reach learners nationwide and cover its costs.", "consulting", "/consulting", "About UBLDA Consulting"],
  ["Dec 3", "A Michigan Supreme Court justice at Ross", "Professor Scott Page opened the evening. Justice Richard Bernstein, Professor Aparna Joshi, Zach Damon and Rashi Wathore then talked about disability and careers, and students stayed for dinner.", "recent-events", "/speakers", "Meet the speakers"],
  ["Jan 13", "Find us at Winterfest", "Meet us at the winter student fair and ask about membership or the consulting team.", "what-we-stand-for", "/join", "Join UBLDA"],
];
/* The film is being remade. Until it is ready the opening plays a short
   stand-in loop of licensed footage (public/film/hero*.mp4) and the film card
   and player stay out of the page. When the new film is done, replace the
   hero files, add trailer.mp4, trailer-clean.mp4 and their posters, and set
   this to true. */
const FILM_READY = false;

function HeroFilm() {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el || paused) return;
    const mobile = matchMedia("(max-width:767px)");
    const changeFilm = () => {
      el.poster = mobile.matches ? "/film/hero-portrait.jpg" : "/film/hero.jpg";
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
              ? "/film/hero-portrait.jpg"
              : "/film/hero.jpg"
          }
          muted
          loop
          playsInline
        >
          <source
            media="(max-width:767px)"
            src="/film/hero-portrait.mp4"
            type="video/mp4"
          />
          <source src="/film/hero.mp4" type="video/mp4" />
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
        <div>
          <h2 id="reel-title">
            The business case and
            <br />
            the moral case are the same case.
          </h2>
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
          <span>Watch with sound · 0:36</span>
        </button>
      </div>
    </section>
  );
}
export const FILM_LINES = [
  "July 26, 1990. President George H. W. Bush, signing the Americans with Disabilities Act: \u201cLet the shameful wall of exclusion finally come tumbling down.\u201d",
  "A brick wall falls and light comes through.",
  "One in six people on earth lives with a significant disability.",
  "Companies that lead on disability inclusion earned 28% more revenue.",
  "Teams that think differently can outperform teams of the best individuals.",
  "The business case. The moral case. Same case.",
  "Join UBLDA.",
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
          aria-label="Same case, a 36 second UBLDA film with sound and on-screen text"
          src="/film/trailer.mp4"
        />
        <details>
          <summary>Film transcript</summary>
          <p>
            Real footage: the 1990 signing of the Americans with Disabilities
            Act (White House film, National Archives, public domain), licensed
            other U.S. government footage in the public domain, licensed stock
            clips from Pexels, and animation made by UBLDA in Blender. Music
            from Pixabay; sound effects are CC0.
          </p>
          {FILM_LINES.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>
            Sources: National Archives transcript of the ADA signing remarks; World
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
const work: { title: string; text: string; link: string; to: string; image: string; alt: string }[] = [
  {
    title: "Speakers",
    text: "We invite people whose work touches disability and business to talk with students. Our seven speakers in 2026 included a Michigan Supreme Court justice, a retail CEO, a company co-founder and two professors.",
    link: "Meet the speakers",
    to: "/speakers",
    image: "/guests/panel_room.webp",
    alt: "Students at the December panel in a Michigan Ross classroom",
  },
  {
    title: "Consulting",
    text: "A team of undergraduates researches a question for a company or nonprofit and recommends what to do. The first one came out of our talk with Lloyd Lewis of Arc Thrift Stores.",
    link: "See UBLDA Consulting",
    to: "/consulting",
    image: "/consulting/arc-adam.webp",
    alt: "An Arc Thrift Stores employee at work",
  },
  {
    title: "Careers and support",
    text: "We check and list internships, scholarships and conferences. We also keep a guide to disability resources at U-M.",
    link: "Browse opportunities",
    to: "/opportunities",
    image: "/guests/lloyd_wide.webp",
    alt: "UBLDA members after a fireside chat",
  },
];
function WhatWeDo() {
  return (
    <section className="club-work" id="what-we-do" aria-labelledby="work-title">
      <div className="club-row">
        <h2 id="work-title">What we do</h2>
        <Link to="/about">About the club</Link>
      </div>
      <ul>
        {work.map(({ title, text, link, to, image, alt }) => (
          <li key={title}>
            <Link to={to}>
              <span className="work-photo">
                <img src={image} alt={alt} loading="lazy" />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="work-link">{link}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="work-open">
        Open to every U-M student in any major, with or without a disability.
      </p>
    </section>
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
      {FILM_READY && <FilmPlayer dialog={dialog} />}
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
              <p className="hero-what">
                We are Undergraduate Business Leaders for Diverse Abilities, a
                student club at Michigan Ross. We bring speakers to campus and
                run a student consulting team.
              </p>
              <div className="film-actions">
                <Link className="club-btn" to="/join">
                  Join UBLDA
                </Link>
                <Link className="hero-second" to="/consulting">
                  Work with our consulting team
                </Link>
                {FILM_READY && (
                <button
                  className="watch-film"
                  aria-haspopup="dialog"
                  onClick={watchFilm}
                >
                  <Play size={16} fill="currentColor" /> Watch the film
                </button>
                )}
              </div>
            </div>
          </section>
        </div>
        <section className="club-why" id="our-story">
          <div id="intro">
            <h2 className="sr-only">Why UBLDA?</h2>
            <div className="club-story-copy">
              <p className="story-ask">Disability is a business question.</p>
              <p>
                Disability is part of how a business hires, sells and builds.
                Business students will soon be making those decisions, so they
                should understand it.
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="club-book">
        <WhatWeDo />
        {FILM_READY && <FilmReel onWatch={watchFilm} />}
        <section className="club-evidence" aria-label="The evidence">
          {!FILM_READY && (
            <h2>
              The business case and
              <br />
              the moral case are the same case.
            </h2>
          )}
          <div className="club-proof">
            {PROOF.map(([figure, claim, source]) => (
              <div key={figure}>
                <strong>{figure}</strong>
                <p>{claim}</p>
                <small>{source}</small>
              </div>
            ))}
          </div>
        </section>
        <Conversations />
        <section id="capabilities" className="club-year">
          <div className="club-row">
            <h2>
              This year
              <br />
              <em>at UBLDA</em>
            </h2>
            <Link to="/events">View events</Link>
          </div>
          <YearSteps />
        </section>
      </div>
      <section className="club-team" id="team">
        <h2>Who should speak <em>at Ross next?</em></h2>
        <img loading="lazy" src="/guests/panel_group.webp" alt="Speakers and UBLDA members after the December panel at Ross" />
        <p>
          <Link to="/contact?topic=speaker#write">Tell the board who you’d invite.</Link>
        </p>
        <div className="club-board">
          <AnimatedMark />
          <span>The students who run UBLDA.</span>
          <Link to="/team">Meet the board</Link>
        </div>
      </section>
    </>
  );
}
/* Each figure is from the named source. Accenture reports an association
   across Disability Equality Index companies, not a cause. */
const PROOF = [
  ["1.3B", "people live with a significant disability. That is one in six of us.", "World Health Organization, 2022"],
  ["1.6×", "the revenue of peers, reported by companies that lead on disability inclusion.", "Accenture and Disability:IN, 2023"],
  ["2×", "the unemployment rate for Americans with a disability compared with those without.", "U.S. Bureau of Labor Statistics, 2025"],
];
function FooterFilm() {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) =>
      e.isIntersecting ? void el.play().catch(() => {}) : el.pause(),
    );
    io.observe(el);
    return () => io.disconnect();
  }, [paused]);
  return paused ? (
    <img className="end-film" src="/film/footer-blur.jpg" alt="" loading="lazy" />
  ) : (
    <video
      ref={film}
      className="end-film"
      src="/film/footer-blur.mp4"
      poster="/film/footer-blur.jpg"
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}
const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1v5.45h-4v-4.83c0-1.15-.02-2.64-1.61-2.64-1.61 0-1.86 1.26-1.86 2.56v4.91h-4v-11Z" />
  </svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
  </svg>
);
export function Footer() {
  const { pathname } = useLocation();
  // Consulting pages open on the Ross courtyard photo, so they close on it too.
  const consulting = pathname.startsWith("/consulting");
  return (
    <footer className={consulting ? "club-end is-photo" : "club-end"}>
      {consulting ? (
        <img
          className="end-film"
          src="/consulting/ross-court-1600.webp"
          srcSet="/consulting/ross-court-1600.webp 1600w, /consulting/ross-court-2880.webp 2880w"
          sizes="100vw"
          loading="lazy"
          alt=""
        />
      ) : (
        <FooterFilm />
      )}
      <div className="club-invite">
        <h2>Join UBLDA</h2>
        <p>Sign up to get the next event invitation by email.</p>
        {pathname === "/join" ? (
          <Link to="/join#sign-up" className="club-btn">
            Go to the sign-up
          </Link>
        ) : (
          <Link to="/join" className="club-btn">
            Join the club
          </Link>
        )}
      </div>
      <div className="club-directory">
        <div className="end-brand">
          <Brand />
          <p>
            Disability changes
            <br />
            how we do business.
          </p>
        </div>
        <nav aria-label="Club">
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
          <Link to="/contact">Contact us</Link>
          <a href={REMOVAL_FORM_URL}>Unsubscribe</a>
        </nav>
        <div className="end-social">
          <a href="https://www.instagram.com/michiganublda/" aria-label="UBLDA on Instagram">
            <InstagramIcon />
          </a>
          <a href="https://www.linkedin.com/company/ublda/" aria-label="UBLDA on LinkedIn">
            <LinkedInIcon />
          </a>
        </div>
        <div className="end-base">
          <small>© {new Date().getFullYear()} UBLDA. All rights reserved.</small>
          <small>701 Tappan Avenue, Ann Arbor</small>
          <span>
            <a href="/prints/credits.txt">Media credits</a>
          </span>
        </div>
      </div>
      <p className="end-legal">
        UBLDA (Undergraduate Business Leaders for Diverse Abilities) is a
        student organization at the University of Michigan. Speaker views are
        their own. Opening footage: Pexels license. Photos by UBLDA members unless credited.
      </p>
    </footer>
  );
}
