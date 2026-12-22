import {
  Membership,
  Partnerships,
  Roster,
  Scene,
  PageHeading,
} from "./Editions";
import Consulting from "../../pages/Consulting";
import {
  useEffect,
  useLayoutEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { Speakers, SpeakerGallery } from "./Speakers";
import { ClubHome, Header, Footer } from "./Club";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { UpcomingEvents, PastEvents } from "./EventSections";
import { EventPromo } from "./EventPromo";
import { MotionPreference, useDeviceReducedMotion } from "./motionPreference";
import "./equator.css";
import "./refinement.css";
import "./events.css";
import "./accessibility.css";
import "./mobile.css";
import "./library.css";
import "./club.css";
import { scrollScenes } from "./scrollScenes";
import { Resources } from "./Resources";
import { Opportunities } from "./Opportunities";
import "./motion.css";
import "./editions.css";
import "./grain.css";

gsap.registerPlugin(ScrollTrigger);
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
function EventsPage() {
  return (
    <>
      <div className="journal">
        <PageHeading>Events at Michigan Ross</PageHeading>
        <p>
          Ask a founder how they built a company or a professor how managers
          judge talent. All U-M students are welcome.
        </p>
        <nav>
          <Link to="#upcoming-events">Upcoming</Link>
          <Link to="#past-events">Past events</Link>
          <Link to="/speakers">Speakers</Link>
        </nav>
        <h2>Conversations at UBLDA</h2>
        <div className="journal-cards">
          {Object.entries(stories).map(([path, story]) => (
            <Link key={path} to={path}>
              <h3>{story.title}</h3>
              <span>{story.date}</span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </div>
      <UpcomingEvents />
      <PastEvents />
      <SpeakerGallery preview />
    </>
  );
}
function JoinPage() {
  return (
    <>
      <Membership />
      <section className="ledger">
        <div>
          <span className="folio">01</span>
          <h2>Membership questions</h2>
        </div>
        <div>
          {[
            [
              "Do I need to be a Ross student?",
              "No. UBLDA welcomes students from every school and major at the University of Michigan.",
            ],
            [
              "Do I need to have a disability?",
              "No. Students with and without disabilities are welcome.",
            ],
            [
              "Do I have to apply for consulting to join the club?",
              "No. Only students seeking an analyst role need to apply and interview.",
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
        </div>
      </section>
    </>
  );
}
const stories: Record<
  string,
  {
    title: string;
    date: string;
    intro: string;
    body: string;
    photo?: string;
    alt?: string;
  }
> = {
  "/events/december-panel": {
    title: "Who gets noticed?",
    date: "December 3, 2026",
    intro:
      "How much of a hiring decision comes down to unwritten rules? At our December panel, Michigan Ross professor Aparna Joshi asked students to think about how managers recognize talent.",
    body: "After opening remarks from Professor Scott E. Page, Justice Richard Bernstein shared his experience advocating for access at Michigan Stadium. Filmmaker Zach Damon and Ross MBA student Rashi Wathore joined the discussion. Over dinner, students kept talking about internships and whether to disclose a disability at work. The Michigan Ross Office of Community, Culture and Belonging co-sponsored the evening.",
    photo: "panel_room",
    alt: "Students listening to the December panel in a Michigan Ross classroom",
  },
  "/events/arc-thrift": {
    title: "Learning at work",
    date: "April 16, 2026",
    intro:
      "Students gathered at Ross to hear Lloyd Lewis, CEO of Arc Thrift Stores, talk about employing people with intellectual and developmental disabilities in retail.",
    body: "Lewis joined us by video from Colorado. That fall, seven UBLDA analysts studied what it would cost to offer Arc’s employee classes to a national audience.",
    photo: "lewis",
    alt: "Lloyd Lewis, CEO of Arc Thrift Stores",
  },
  "/events/nestidd": {
    title: "Building Nestidd",
    photo: "parker",
    alt: "Andrew Parker",
    date: "March 11, 2026",
    intro:
      "What can a real estate company do about barriers to housing? Ross alum Andrew Parker returned to campus for UBLDA’s first fireside chat.",
    body: "Parker worked in law and affordable housing before co-founding Nestidd in 2017. He spoke with students about building a company around the housing needs of people with intellectual and developmental disabilities.",
  },
};

function Recap({ path }: { path: string }) {
  const story = stories[path];
  return (
    <>
      <PageHeading aside={story.intro}>{story.title}</PageHeading>
      <article className="eq-feature" data-tone="cream">
        {story.photo && (
          <img src={`/guests/${story.photo}.webp`} alt={story.alt} />
        )}
        <div>
          <small>{story.date}</small>
          <p>{story.body}</p>
          <Button
            to={
              path === "/events/arc-thrift" ? "/consulting/work" : "/speakers"
            }
          >
            {path === "/events/arc-thrift"
              ? "Read the Arc Thrift project story"
              : "Meet the speakers"}
          </Button>
          <Button to="/events">All events</Button>
        </div>
      </article>
    </>
  );
}

function LinksPage() {
  return (
    <>
      <PageHeading>Club links</PageHeading>
      <section className="eq-section eq-quick-links" data-tone="cream">
        {[
          ["/join", "Join UBLDA"],
          ["/consulting/apply", "Consulting recruitment"],
          ["/events", "Events"],
          ["/speakers", "Guest speakers"],
          ["/consulting", "UBLDA Consulting"],
          ["/team", "Meet the team"],
          ["/partnerships", "Partner with us"],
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
    try {
      return localStorage.getItem("ublda-motion-paused") === "true";
    } catch {
      return false;
    }
  });
  const motionPaused = paused || systemMotion;
  const samePageScrollBehavior = useEffectEvent(() =>
    motionPaused ? ("instant" as const) : ("smooth" as const),
  );
  const toggleMotion = () => {
    const next = !paused;
    setPaused(next);
    try {
      localStorage.setItem("ublda-motion-paused", String(next));
    } catch {
      /* The control still works when browser storage is unavailable. */
    }
  };
  const home = pathname === "/";
  useLayoutEffect(() => {
    if (motionPaused) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const clean = scrollScenes(root.current!);
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) =>
          gsap.from(el, {
            y: 24,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          }),
        );
        return clean;
      });
      return () => media.revert();
    }, root);
    return () => context.revert();
  }, [motionPaused, pathname]);
  useEffect(() => {
    const pageTitles: Record<string, string> = {
      "/": "UBLDA | Disability Inclusion at Michigan Ross",
      "/about": "About UBLDA",
      "/events": "Events | UBLDA",
      "/speakers": "Guest speakers | UBLDA",
      "/team": "Our team | UBLDA",
      "/join": "Join UBLDA",
      "/partnerships": "Partner with us | UBLDA",
      "/links": "Club links | UBLDA",
      "/resources": "Disability resources at U-M | UBLDA",
      "/opportunities": "Opportunities | UBLDA",
    };
    if (!pathname.startsWith("/consulting"))
      document.title =
        pageTitles[pathname] ||
        (stories[pathname] ? stories[pathname].title + " | UBLDA" : "UBLDA");
    let disposed = false;
    const refresh = () => {
      if (!disposed) ScrollTrigger.refresh();
    };
    document.fonts.ready.then(refresh);
    return () => {
      disposed = true;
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
        try {
          id = decodeURIComponent(id);
        } catch {
          /* Keep malformed fragments harmless. */
        }
        const target = id
          ? document.getElementById(id)
          : root.current?.querySelector<HTMLElement>("main");
        if (!target) return;
        // Animate intentional same-page navigation with the browser's own
        // interruptible scroll. New pages and reduced motion arrive immediately.
        const samePage =
          previousPathname.current === pathname &&
          previousLocation.current !== locationKey;
        const behavior = samePage ? samePageScrollBehavior() : "instant";
        if (hash) target.scrollIntoView({ behavior, block: "start" });
        else window.scrollTo({ top: 0, left: 0, behavior });
        if (hash || previousLocation.current !== locationKey) {
          const heading =
            id && id !== "main-content"
              ? target.querySelector<HTMLElement>("h1, h2, h3") || target
              : target;
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
        previousLocation.current = locationKey;
        previousPathname.current = pathname;
      });
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
  }, [hash, pathname, locationKey]);
  let content: ReactNode;
  if (home) content = <ClubHome />;
  else if (pathname === "/about")
    content = (
      <>
        <Scene />
        <div className="scene-links">
          <Link to="/speakers">Meet our speakers</Link>
          <Link to="/join">Join UBLDA</Link>
        </div>
      </>
    );
  else if (pathname === "/team") content = <Roster />;
  else if (pathname.startsWith("/consulting")) content = <Consulting />;
  else if (pathname === "/speakers") content = <Speakers />;
  else if (pathname === "/partnerships") content = <Partnerships />;
  else if (stories[pathname]) content = <Recap path={pathname} />;
  else if (pathname === "/events") content = <EventsPage />;
  else if (pathname === "/join") content = <JoinPage />;
  else if (pathname === "/links") content = <LinksPage />;
  else if (pathname === "/resources") content = <Resources />;
  else if (pathname === "/opportunities") content = <Opportunities />;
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
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          style={{ position: "absolute" }}
        >
          <defs>
          </defs>
        </svg>
        <a className="eq-skip" href="#main-content">
          Skip to content
        </a>
        <Header
          key={pathname}
          home={home}
          systemMotion={systemMotion}
          onToggleMotion={toggleMotion}
        />
        <main className={home ? "" : "edition"} id="main-content" tabIndex={-1}>
          {content}
        </main>
        <Footer />
        {!pathname.startsWith("/consulting") && <EventPromo />}
      </div>
    </MotionPreference>
  );
}
