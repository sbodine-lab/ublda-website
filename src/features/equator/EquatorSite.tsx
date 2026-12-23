import {
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./styles";
import { PageError } from "../../components/PageError";
import { ClubHome, Header, Footer } from "./Club";
import { EventPromo } from "./EventPromo";
import { MotionPreference, holdPlace, useDeviceReducedMotion } from "./motionPreference";
import { fetchOnIntent, fetchRest } from "./pageLoading";
import { ConsultingFooter, pageAt } from "./pages";
import { scrollScenes } from "./scrollScenes";
import { useArrive } from "./useArrive";
import { alreadySeen } from "../../lib/firstLook";
import { titleFor } from "../../lib/pageTitles";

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
    const putBack = holdPlace(root.current!);
    flushSync(() => setPaused(next));
    putBack();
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
        gsap.utils.toArray<HTMLElement>("[data-reveal]").filter((el) => !alreadySeen(el)).forEach((el) =>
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
    document.title = titleFor(pathname);
    let disposed = false;
    // `true` waits for scrolling to end, so measuring never stops a flick.
    document.fonts.ready.then(() => {
      if (!disposed) ScrollTrigger.refresh(true);
    });
    return () => {
      disposed = true;
    };
  }, [consulting, home, pathname]);
  // Scroll animations are measured in page heights, so measure again after
  // something opens, closes or arrives late.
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
  useEffect(() => fetchOnIntent((path) => void pageAt(path)?.load()), []);
  const page = pageAt(pathname);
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
        <Header
          key={pathname}
          home={home}
          systemMotion={systemMotion}
          onToggleMotion={toggleMotion}
        />
        <main className={home ? "" : "edition"} id="main-content" tabIndex={-1}>
          {/* Consulting keeps one page for all its addresses. */}
          <PageError inside key={consulting ? "consulting" : pathname}>{page ? createElement(page, { path: pathname }) : <ClubHome />}</PageError>
        </main>
        {consulting ? <ConsultingFooter /> : <Footer />}
        {!consulting && <EventPromo />}
      </div>
    </MotionPreference>
  );
}
