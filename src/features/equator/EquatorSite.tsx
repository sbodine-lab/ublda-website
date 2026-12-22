import { Accessibility } from "./Accessibility";
import {
  Contact,
  Membership,
  Partnerships,
  Roster,
  Scene,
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
import { Speakers, SpeakerPage } from "./Speakers";
import { speakers } from "./speakerProfiles";
import { ClubHome, Header, Footer } from "./Club";
import { BLDA_URL, OCCB_URL } from "./content";
import { Community } from "./Community";
import { Roadmap } from "./Roadmap";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { UpcomingEvents, PastEvents } from "./EventSections";
import { EventRecap } from "./EventRecap";
import { recaps } from "./recaps";
import { EventPromo } from "./EventPromo";
import { MotionPreference, useDeviceReducedMotion } from "./motionPreference";
import "./equator.css";
import "./refinement.css";
import "./events.css";
import { EventSwirl } from "./EventSwirl";
import "./accessibility.css";
import "./mobile.css";
import "./library.css";
import "./club.css";
import { scrollScenes } from "./scrollScenes";
import { DidYouKnow } from "./DidYouKnow";
import { Resources } from "./Resources";
import { Opportunities } from "./Opportunities";
import "./motion.css";
import "./editions.css";
import "./grain.css";
import "./access.css";

gsap.registerPlugin(ScrollTrigger);
function EventsPage() {
  return (
    <>
      <EventSwirl />
      <div className="journal swirl-after">
        <p>
          Two fireside chats and a panel in 2026. All U-M students are welcome.
          The Michigan Ross{" "}
          <a href={OCCB_URL}>Office of Community, Culture and Belonging</a> has
          sponsored most of them.
        </p>
        <nav aria-label="On this page">
          <Link to="#upcoming-events">Upcoming</Link>
          <Link to="#past-events">Past events</Link>
          <Link to="/speakers">Speakers</Link>
        </nav>
      </div>
      <UpcomingEvents />
      <PastEvents />
    </>
  );
}
function JoinPage() {
  return (
    <>
      <Membership />
      <section className="ledger">
        <div>
          <h2>Questions</h2>
        </div>
        <div>
          {[
            [
              "Can graduate students join?",
              <>
                Yes. Membership is open to every U-M student. The consulting
                program only takes undergraduates. Ross MBA students can also
                join{" "}
                <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>.
              </>,
            ],
            [
              "Do I need consulting experience?",
              <>
                No. We do expect motivation to learn and effort throughout
                recruiting. To practice case interviews, we most recommend{" "}
                <a href="https://www.youtube.com/@HackingtheCaseInterview">
                  Hacking the Case Interview on YouTube
                </a>
                .
              </>,
            ],
            [
              "How can I request accessibility support?",
              "Tell us on the contact page before the event or email snaber@umich.edu.",
            ],
          ].map(([q, a], i) => (
            <details key={i}>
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
      "/": "UBLDA | Disability and Business at Michigan Ross",
      "/about": "About UBLDA",
      "/events": "Events | UBLDA",
      "/speakers": "Guest speakers | UBLDA",
      "/team": "Our team | UBLDA",
      "/join": "Join UBLDA",
      "/partnerships": "Partner with us | UBLDA",
      "/contact": "Contact UBLDA",
      "/accessibility": "Accessibility | UBLDA",
      "/roadmap": "Our roadmap | UBLDA",
      "/community": "Community and clubs | UBLDA",
      "/resources": "Disability resources at U-M | UBLDA",
      "/resources/did-you-know": "Did you know? | UBLDA",
      "/opportunities": "Opportunities | UBLDA",
    };
    const guest = speakers.find((s) => pathname === "/speakers/" + s.id);
    if (!pathname.startsWith("/consulting"))
      document.title =
        pageTitles[pathname] ||
        (recaps[pathname] ? recaps[pathname].title + " | UBLDA"
          : guest ? guest.name + " | UBLDA" : "UBLDA");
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
  else if (pathname.startsWith("/speakers/")) content = <SpeakerPage key={pathname} id={pathname.slice(10)} />;
  else if (pathname === "/partnerships") content = <Partnerships />;
  else if (recaps[pathname]) content = <EventRecap key={pathname} path={pathname} />;
  else if (pathname === "/events") content = <EventsPage />;
  else if (pathname === "/join") content = <JoinPage />;
  else if (pathname === "/contact") content = <Contact />;
  else if (pathname === "/accessibility") content = <Accessibility />;
  else if (pathname === "/roadmap") content = <Roadmap />;
  else if (pathname === "/community") content = <Community />;
  else if (pathname === "/resources") content = <Resources />;
  else if (pathname === "/resources/did-you-know") content = <DidYouKnow />;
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
