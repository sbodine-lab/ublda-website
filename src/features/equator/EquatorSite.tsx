import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles";
import { ClubHome, Header, Footer } from "./Club";
import { EventPromo } from "./EventPromo";
import { MotionPreference, useDeviceReducedMotion } from "./motionPreference";
import { fetchRest } from "./pageLoading";
import * as pages from "./pages";
import { recaps } from "./recaps";
import { scrollScenes } from "./scrollScenes";
import { speakers } from "./speakerProfiles";
import { useArrive } from "./useArrive";

gsap.registerPlugin(ScrollTrigger);
export default function EquatorSite() {
  const { pathname } = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const systemMotion = useDeviceReducedMotion();
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem("ublda-motion-paused") === "true";
    } catch {
      return false;
    }
  });
  const motionPaused = paused || systemMotion;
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
  const consulting = pathname.startsWith("/consulting");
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
      "/partnerships": "Corporate relations | UBLDA",
      "/contact": "Contact UBLDA",
      "/accessibility": "Accessibility | UBLDA",
      "/privacy": "Privacy | UBLDA",
      "/roadmap": "Our roadmap | UBLDA",
      "/community": "Community and clubs | UBLDA",
      "/resources": "Disability resources at U-M | UBLDA",
      "/resources/did-you-know": "Did you know? | UBLDA",
      "/opportunities": "Opportunities | UBLDA",
    };
    const guest = speakers.find((s) => pathname === "/speakers/" + s.id);
    if (!consulting)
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
  }, [consulting, home, pathname]);
  // Scroll animations are measured in page heights, so measure again after
  // something opens, closes or arrives late. `true` waits for scrolling to end.
  useEffect(() => {
    let timer = 0;
    let height = 0;
    const watch = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.height);
      if (Math.abs(next - height) < 2) return;
      const first = !height;
      height = next;
      clearTimeout(timer);
      if (!first) timer = setTimeout(() => ScrollTrigger.refresh(true), 250);
    });
    watch.observe(root.current!);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, []);
  useArrive(root, motionPaused);
  useEffect(() => fetchRest(), []);
  let content: ReactNode;
  if (home) content = <ClubHome />;
  else if (pathname === "/about") content = <pages.About />;
  else if (pathname === "/team") content = <pages.Roster />;
  else if (consulting) content = <pages.Consulting />;
  else if (pathname === "/speakers") content = <pages.Speakers />;
  else if (pathname.startsWith("/speakers/")) content = <pages.SpeakerPage key={pathname} id={pathname.slice(10)} />;
  else if (pathname === "/partnerships") content = <pages.Partnerships />;
  else if (recaps[pathname]) content = <pages.EventRecap key={pathname} path={pathname} />;
  else if (pathname === "/events") content = <pages.EventsPage />;
  else if (pathname === "/join") content = <pages.JoinPage />;
  else if (pathname === "/contact") content = <pages.Contact />;
  else if (pathname === "/accessibility") content = <pages.Accessibility />;
  else if (pathname === "/privacy") content = <pages.Privacy />;
  else if (pathname === "/roadmap") content = <pages.Roadmap />;
  else if (pathname === "/community") content = <pages.Community />;
  else if (pathname === "/resources") content = <pages.Resources />;
  else if (pathname === "/resources/did-you-know") content = <pages.DidYouKnow />;
  else if (pathname === "/opportunities") content = <pages.Opportunities />;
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
        {consulting ? <pages.ConsultingFooter /> : <Footer />}
        {!consulting && <EventPromo />}
      </div>
    </MotionPreference>
  );
}
