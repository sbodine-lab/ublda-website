import { BoardPhotos } from "./BoardPhotos";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { CareerBoard } from "./CareerBoard";
import { NetworkTiles } from "./NetworkTiles";
import { SpeakerTiles } from "./SpeakerCollage";
import { Brand } from "./Brand";
import { FooterLinks } from "./FooterLinks";
import { EndScene } from "./footer/EndScene";
import { menuPages } from "./menuPages";
import { HeroScene } from "./HeroScene";
import { SCENES, useScene } from "./heroScenes";
import { under } from "./sky/overhead";
import { useSky } from "./sky/useSky";
import { useMotionPaused } from "./motionPreference";
import { useClock } from "../../lib/useClock";
import { MEET_THE_CLUBS } from "../../lib/recruiting";
import { BLDA_URL } from "./content";
import { Growing } from "./HomeCommunity";
import { CoffeeChats } from "./CoffeeChats";
import { WhyJoin } from "./WhyJoin";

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
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const scroll = () => setMoved(window.scrollY > 50);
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
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <header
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
            {menuPages.map(([label, url]) => (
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
/** The speaker on top, for readers who open a profile and come Back. */
let onTop = 0;
function Conversations() {
  const back = useNavigationType() === "POP";
  const [index, setIndex] = useState(() => (back ? onTop : 0));
  const [moved, setMoved] = useState(false);
  useEffect(() => { onTop = index; }, [index]);
  const go = (to: number) => {
    setMoved(true);
    setIndex(Math.max(0, Math.min(guests.length - 1, to)));
  };
  const touch = useRef({ x: 0, y: 0 });
  return (
    <section
      className="club-talks"
      id="our-work"
      aria-labelledby="talks-title"
      aria-roledescription="carousel"
    >
      <div className="club-row">
        <div>
          <h2 id="talks-title">
            Who we heard from{" "}
            <br />
            <em>in 2026</em>
          </h2>
        </div>
        <Link to="/speakers">Meet our speakers</Link>
      </div>
      <div
        className="club-deck"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const across = touch.current.x - e.changedTouches[0].clientX;
          const down = touch.current.y - e.changedTouches[0].clientY;
          // A scroll that drifts sideways is not a swipe.
          if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(down) * 1.5)
            go(index + Math.sign(across));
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
                      src={"/guests/" + img + "-900.webp"}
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
  ["/consulting/arc-ambassadors-1400.webp", "Dozens of Arc Thrift Stores ambassadors gathered outdoors for a group photo"],
  ["/events/panel-four.webp", "Rashi Wathore, Richard Bernstein, Zach Damon and Aparna Joshi at the December panel"],
  ["/events/board-2026.webp", "Six UBLDA board members in a Ross classroom"],
];
// Traced's "how it works": a sticky photo on the left that changes as each
// dated step on the right reaches the middle of the screen.
function YearSteps() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const over = useClock(MEET_THE_CLUBS.over) >= MEET_THE_CLUBS.over;
  const steps = over ? year.filter(([date]) => date !== MEET_THE_CLUBS.dates) : year;
  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    // The last step to have reached the middle, so arriving below the list by
    // Back or Reload shows its last photo.
    const io = new IntersectionObserver(
      () => setActive(Math.max(0, items.filter((el) => el.getBoundingClientRect().top < innerHeight * 0.55).length - 1)),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [steps.length]);
  return (
    <div className="year-steps">
      <div className="year-media">
        {yearImages.slice(0, steps.length).map(([src, alt], i) => (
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
        {steps.map(([date, title, body, id, url, label, speakers], i) => (
          <li key={title} id={id} className={i === active ? "on" : ""}>
            <img src={yearImages[i][0]} alt={yearImages[i][1]} loading="lazy" decoding="async" />
            <time>{date}</time>
            <h3>{url ? <Link to={url}>{title}</Link> : title}</h3>
            <p>{body}</p>
            {speakers && (
              <dl>
                {speakers.map(([name, , role]) => (
                  <div key={name}><dt>{name}</dt><dd>{role}</dd></div>
                ))}
              </dl>
            )}
            {label === "Join UBLDA" && (
              <Link className="club-btn" to={url!}>
                {label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
// Everyone who spoke on December 3, by last name so nobody leads.
const panel = ["bernstein", "damon", "joshi", "page", "wathore"].map((id) => guests.find((guest) => guest[1] === id)!);
const year: [string, string, string, string?, string?, string?, (typeof guests)?][] = [
  ["March 11", "A founder on building a company", "At our first fireside chat, Ross BBA alum Andrew Parker explained how he co-founded Nestidd to house people with intellectual and developmental disabilities.", "careers", "/events/nestidd", "Event details"],
  ["April 16", "A CEO on hiring people with disabilities", "Lloyd Lewis of Arc Thrift Stores talked about running stores that employ hundreds of people with intellectual and developmental disabilities.", "events", "/events/arc-thrift", "Event details"],
  ["October", "Our first client, Arc Thrift Stores", "Our consulting team took on whether Arc University, the classes Arc runs for employees, could reach learners nationwide and cover its costs.", "consulting", "/consulting", "About UBLDA Consulting"],
  ["December 3", "Five speakers on disability and careers", "They talked about getting hired, telling an employer about a disability and the unwritten rules at work. Students kept the questions going over dinner.", "recent-events", "/events/december-panel", "Event details", panel],
  [MEET_THE_CLUBS.dates, `Find us at BBA ${MEET_THE_CLUBS.name}`, `Ask us about membership or consulting. ${MEET_THE_CLUBS.ourDay}.`, "what-we-stand-for", "/join", "Join UBLDA"],
];
/* This switch is for a film with sound. To show its card and player, add
   trailer.mp4, trailer-clean.mp4 and their posters, then set it to true. */
const FILM_READY = false;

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
      onClose={() => video.current?.pause()}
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
const work: { title: string; text: string; link: string; to: string; image?: string; alt?: string; art?: ReactNode }[] = [
  {
    title: "Speakers",
    text: "The seven people who spoke with us in 2026 work in business, law, film and research.",
    art: <SpeakerTiles />,
    link: "Meet the speakers",
    to: "/speakers",
  },
  {
    title: "Consulting",
    text: "Undergraduates advise disability-forward organizations and companies that want to be more accessible.",
    link: "See UBLDA Consulting",
    to: "/consulting",
    image: "/consulting/ross-sky-1000.webp",
    alt: "The courtyard at the Ross School of Business",
  },
  {
    title: "Networking",
    text: "Meet Ross MBA students through BLDA, the MBA club. We can introduce you.",
    link: "Meet MBA students",
    to: "/community",
    art: <NetworkTiles />,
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
        {work.map(({ title, text, link, to, image, alt, art }) => (
          <li key={title}>
            <Link to={to}>
              {art ?? (
                <span className="work-photo">
                  <img src={image} alt={alt} loading="lazy" />
                </span>
              )}
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="work-link">{link}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
/* A resource on the site rather than something the club does, so it sits apart. */
function CareersAndSupport() {
  return (
    <section className="club-careers" aria-labelledby="careers-title">
      <CareerBoard />
      <div>
        <h2 id="careers-title">Careers and support</h2>
        <p>
          Our website lists over 100 opportunities, from internships and
          scholarships to conferences, plus a guide to U&#8288;-&#8288;M
          disability resources.
        </p>
        <Link to="/opportunities">Browse opportunities</Link>
        <Link to="/resources">Find disability resources</Link>
      </div>
    </section>
  );
}
export function ClubHome() {
  const dialog = useRef<HTMLDialogElement>(null);
  const scene = useScene();
  const sky = useSky(SCENES[scene].outdoors);
  // In daylight the glass is light and the words are navy.
  const light = scene === "day" ? " is-day" : under(sky);
  function watchFilm() {
    const player = dialog.current;
    const film = player?.querySelector("video");
    if (!player || !film) return;
    player.showModal();
    film.currentTime = 0;
    void film.play().catch(() => {});
  }
  return (
    <>
      {FILM_READY && <FilmPlayer dialog={dialog} />}
      <div className={"club-opening" + light}>
        <HeroScene key={scene} scene={scene} />
        <div className="club-first">
          <section className="club-hero">
            <div>
              <h1>
                Making business{" "}
                <br />
                work for everyone.
              </h1>
              <p className="hero-what">
                We are Undergraduate Business Leaders for Diverse Abilities,
                Michigan Ross&rsquo;s undergraduate club for disability in business.{" "}
                <span className="hero-wide">
                  We build awareness and community through speakers, consulting
                  and networking.
                </span>
              </p>
              <div className="film-actions">
                <Link className="club-btn" to="/join">
                  Join UBLDA
                </Link>
                <Link className="hero-second" to="/consulting">
                  <span className="hero-wide">Work with our consulting team</span>
                  <span className="hero-narrow">Our consulting team</span>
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
        <WhyJoin />
        {FILM_READY && <FilmReel onWatch={watchFilm} />}
        <section className="club-evidence" aria-labelledby="proof-title">
          <h2 id="proof-title" className={FILM_READY ? "sr-only" : undefined}>Why disability matters in business</h2>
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
        <BoardPhotos />
        <Conversations />
        <section id="capabilities" className="club-year">
          <div className="club-row">
            <h2>
              Our first year{" "}
              <br />
              <em>in review</em>
            </h2>
            <Link to="/events">View events</Link>
          </div>
          <YearSteps />
        </section>
        <CareersAndSupport />
      </div>
      <Growing />
      <CoffeeChats />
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
/* The page ends where it began: the same view of Ross under the same sky, with
   the words on the same pane of glass. */
export function Footer() {
  const { pathname } = useLocation();
  const sky = useSky(true);
  // The join page has just asked, and companies aren't here to join.
  const asked = pathname === "/join" || pathname === "/partnerships";
  return (
    <footer className={"club-end end-room" + under(sky)}>
      <EndScene />
      <div className="end-invite">
        <div className="club-invite">
          {asked ? (
            <p>
              Disability changes <br />
              how we do business.
            </p>
          ) : (
            <>
              <h2>Join UBLDA</h2>
              <Link to="/join" className="club-btn">
                Join the club
              </Link>
            </>
          )}
        </div>
      </div>
      <FooterLinks />
    </footer>
  );
}
