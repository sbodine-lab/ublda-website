import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { SpeakerTiles } from "./SpeakerCollage";
import { AnimatedMark } from "./BrandMotion";
import { useMotionPaused } from "./motionPreference";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { BLDA_URL } from "./content";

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
  const { pathname } = useLocation();
  const here = (url: string) => (pathname === url ? ("page" as const) : undefined);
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
    const escape = (e: KeyboardEvent) => {
      // Escape also puts away a menu that opened under the pointer.
      if (e.key === "Escape") setHover(false);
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
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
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
        <Link className="club-wide" to="/about" aria-current={here("/about")}>
          About
        </Link>
        <Link to="/events" aria-current={here("/events")}>Events</Link>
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
            if (e.key === "Escape" && expanded) {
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
                aria-current={here(url)}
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
        <Link className="club-wide" to="/consulting" aria-current={here("/consulting")}>
          Consulting
        </Link>
        <Link to="/join" aria-current={here("/join")}>Join</Link>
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
    "Distinguished University Professor, U\u2060-\u2060M",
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
    "Parker joined by video to explain how he built a real estate business around housing for people with intellectual and developmental disabilities.",
  ],
];
function Conversations() {
  const [index, setIndex] = useState(0);
  const [moved, setMoved] = useState(false);
  const go = (to: number) => {
    setMoved(true);
    setIndex(Math.max(0, Math.min(guests.length - 1, to)));
  };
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
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = touch.current - e.changedTouches[0].clientX;
          if (Math.abs(d) > 45)
            go(index + Math.sign(d));
        }}
      >
        <div
          className="club-track"
          style={{ "--slide": index } as CSSProperties}
        >
          {guests.map((_, i) => {
            const [name, img, role, story] = guests[i];
            return (
              <article key={name} aria-hidden={i !== index} onClick={i !== index ? () => go(i) : undefined}>
                <div>
                  <div className="portrait-frame">
                    <img
                      loading="lazy"
                      src={"/guests/" + img + ".webp"}
                      alt=""
                    />
                  </div>
                  <h3>{i === index ? <Link className="card-link" to={"/speakers/" + img}>{name}</Link> : name}</h3>
                  <p>{role}</p>
                </div>
                <p>{story}</p>
              </article>
            );
          })}
        </div>
      </div>
      <p className="sr-only" role="status">
        {moved && `${guests[index][0]}, ${index + 1} of ${guests.length}`}
      </p>
      <div className="club-controls">
        <button
          aria-label="Previous speaker"
          aria-disabled={!index}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft />
        </button>
        <button
          aria-label="Next speaker"
          aria-disabled={index === guests.length - 1}
          onClick={() => go(index + 1)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
// Dates and facts follow the club's own records (areas/events, areas/consulting).
const yearImages = [
  ["/guests/parker-wide.webp", "Andrew Parker, co-founder and CEO of Nestidd"],
  ["/events/after-lewis-close.webp", "Students together after the April fireside chat with Lloyd Lewis"],
  ["/consulting/arc-ambassadors.webp", "Dozens of Arc Thrift Stores ambassadors gathered outdoors for a group photo"],
  ["/events/panel-four.webp", "Rashi Wathore, Richard Bernstein, Zach Damon and Aparna Joshi at the December panel"],
  ["/events/board-2026.webp", "Six UBLDA board members in a Ross classroom"],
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
  ["Mar 11", "A founder on building a company", "At our first fireside chat, Ross BBA alum Andrew Parker explained how he co-founded Nestidd to house people with intellectual and developmental disabilities.", "careers", "/events/nestidd", "Event details"],
  ["April", "A CEO on hiring people with disabilities", "Lloyd Lewis of Arc Thrift Stores talked about running stores that employ hundreds of people with intellectual and developmental disabilities.", "events", "/events/arc-thrift", "Event details"],
  ["October", "Our first client, Arc Thrift Stores", "Our consulting team took on whether Arc University, the classes Arc runs for employees, could reach learners nationwide and cover its costs.", "consulting", "/consulting", "About UBLDA Consulting"],
  ["Dec 3", "A Michigan Supreme Court justice at Ross", "Professor Scott Page opened the evening. Justice Richard Bernstein, Professor Aparna Joshi, Zach Damon and Rashi Wathore then talked about disability and careers, and students stayed for dinner.", "recent-events", "/events/december-panel", "Event details"],
  ["Jan 13", "Find us at Winterfest", "Meet us at the winter student fair and ask about membership or the consulting team.", "what-we-stand-for", "/join", "Join UBLDA"],
];
/* The hero plays a short silent film made in Blender (public/film/logo*). This
   switch is for a separate film with sound. To show its card and player, add
   trailer.mp4, trailer-clean.mp4 and their posters, then set it to true. */
const FILM_READY = false;

// The upright cut of the hero film. grain.css moves the glass at the same sizes.
const UPRIGHT = "(max-width:767px), (max-aspect-ratio:11/10)";
// Browsers that can play AV1 get the smaller file. The rest get H.264.
const AV1 = 'video/mp4; codecs="av01.0.08M.10"';
// By this second the logo has come together. The film then repeats from here,
// so the logo stays whole and keeps moving a little.
const LOGO_WHOLE = 9.5;

function HeroFilm() {
  const paused = useMotionPaused();
  // Pausing holds the film on its current frame. If motion was already off
  // when the page opened, the film is never loaded and a still of the finished
  // logo stands in for it.
  const [loaded, setLoaded] = useState(!paused);
  if (!paused && !loaded) setLoaded(true);
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el || paused) return;
    const upright = matchMedia(UPRIGHT);
    const changeFilm = () => {
      el.poster = upright.matches
        ? "/film/logo-portrait-start.jpg"
        : "/film/logo-start.jpg";
      el.load();
      if (el.getBoundingClientRect().bottom > 0) void el.play().catch(() => {});
    };
    upright.addEventListener("change", changeFilm);
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void el.play().catch(() => {});
      else el.pause();
    });
    observer.observe(el);
    return () => {
      upright.removeEventListener("change", changeFilm);
      observer.disconnect();
      el.pause();
    };
  }, [paused]);
  return (
    <div className="club-film" aria-hidden="true">
      {loaded ? (
        <video
          ref={film}
          poster={
            matchMedia(UPRIGHT).matches
              ? "/film/logo-portrait-start.jpg"
              : "/film/logo-start.jpg"
          }
          onEnded={(event) => {
            const el = event.currentTarget;
            el.currentTime = LOGO_WHOLE;
            void el.play().catch(() => {});
          }}
          muted
          playsInline
        >
          <source
            media={UPRIGHT}
            src="/film/logo-portrait.av1.mp4"
            type={AV1}
          />
          <source
            media={UPRIGHT}
            src="/film/logo-portrait.mp4"
            type="video/mp4"
          />
          <source src="/film/logo.av1.mp4" type={AV1} />
          <source src="/film/logo.mp4" type="video/mp4" />
        </video>
      ) : (
        <picture>
          <source
            media={UPRIGHT}
            srcSet="/film/logo-portrait-still.avif"
            type="image/avif"
          />
          <source media={UPRIGHT} srcSet="/film/logo-portrait-still.jpg" />
          <source srcSet="/film/logo-still.avif" type="image/avif" />
          <img src="/film/logo-still.jpg" alt="" />
        </picture>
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
          <h2 id="reel-title">Watch our film</h2>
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
const FILM_LINES = [
  "July 26, 1990. President George H. W. Bush, signing the Americans with Disabilities Act: \u201cLet the shameful wall of exclusion finally come tumbling down.\u201d",
  "A brick wall falls and light comes through.",
  "One in six people on earth lives with a significant disability.",
  "Companies that lead on disability inclusion earned 28% more revenue.",
  "Teams that think differently can outperform teams of the best individuals.",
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
      aria-label="UBLDA film"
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
          aria-label="A 36 second UBLDA film with sound and on-screen text"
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
const work: { title: string; text: string; link: string; to: string; image?: string; alt?: string }[] = [
  {
    title: "Speakers",
    text: "We invite people whose work touches disability and business to talk with students. Our seven speakers in 2026 included a Michigan Supreme Court justice, a retail CEO, a company co-founder and two professors.",
    link: "Meet the speakers",
    to: "/speakers",
  },
  {
    title: "Consulting",
    text: "A team of undergraduates researches a question for a company or nonprofit and recommends what to do.",
    link: "See UBLDA Consulting",
    to: "/consulting",
    image: "/consulting/ross-sky-1600.webp",
    alt: "The courtyard at the Ross School of Business",
  },
  {
    title: "Careers and support",
    text: "More than 100 internships, scholarships and conferences, plus a guide to disability resources at U-M.",
    link: "Browse opportunities",
    to: "/opportunities",
    image: "/events/students-listening.webp",
    alt: "Students listen from two rows of a Ross classroom",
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
              {image ? (
                <span className="work-photo">
                  <img src={image} alt={alt} loading="lazy" />
                </span>
              ) : (
                <SpeakerTiles />
              )}
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="work-link">{link}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="work-open">
        Open to every U-M student in any major. Students with
        disabilities and allies are welcome.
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
                student club at Michigan Ross. We build awareness and
                community around disability in business through speakers, careers
                and student consulting.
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
                People with disabilities bring their own perspectives and ways of
                solving problems. Future business leaders should hear them before
                they hire, sell or build.
              </p>
              <p className="story-blda">
                We are the undergraduate counterpart to{" "}
                <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>{" "}
                (BLDA), the MBA club at Ross.
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="club-book">
        <WhatWeDo />
        {FILM_READY && <FilmReel onWatch={watchFilm} />}
        <section className="club-evidence" aria-label="Evidence">
          {!FILM_READY && (
            <h2>Why disability matters in business</h2>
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
          <Link to="/contact?topic=speaker#write">Suggest a speaker</Link>
        </p>
        <div className="club-board">
          <AnimatedMark />
          <span>Executive board</span>
          <Link to="/team">Meet the team</Link>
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
          src="/consulting/ross-sky-1600.webp"
          srcSet="/consulting/ross-sky-1600.webp 1600w, /consulting/ross-sky-2478.webp 2478w"
          sizes="100vw"
          loading="lazy"
          alt=""
        />
      ) : (
        <FooterFilm />
      )}
      <div className="club-invite">
        <h2>Join UBLDA</h2>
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
          {pages.filter(([, url]) => url !== "/contact").map(([label, url]) => (
            <Link key={url} to={url}>
              {label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Contact">
          <Link to="/contact">Contact us</Link>
          <Link to="/accessibility">Accessibility</Link>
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
        Undergraduate Business Leaders for Diverse Abilities is a student
        organization at the University of Michigan.
      </p>
    </footer>
  );
}
