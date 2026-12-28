import {
  Suspense,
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
import { Extra } from "../../components/Extra";
import { PageError } from "../../components/PageError";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MotionPreference, holdPlace, useDeviceReducedMotion } from "./motionPreference";
import { fetchOnIntent, fetchRest } from "./pageLoading";
import { ConsultingFooter, EventPromo, everyPage, pageAt } from "./pages";
import { scrollScenes } from "./scrollScenes";
import { useArrive } from "./useArrive";
import { useTurn } from "./useTurn";
import { alreadySeen } from "../../lib/firstLook";
import { EVENT_BOUNDARIES, featuredEvent } from "../../lib/events";
import { titleFor } from "../../lib/pageTitles";
import { useClock } from "../../lib/useClock";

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
  const turned = useRef({ from: 0, to: 0, view: "" });
  const toggleMotion = () => {
    const next = !paused;
    const from = scrollY;
    const view = () => [pathname, innerWidth, document.documentElement.scrollHeight].join();
    // Pause, then Play without moving in between, gives back the same view.
    const back = turned.current.view === view() && Math.abs(turned.current.to - from) < 2;
    const putBack = holdPlace(root.current!);
    flushSync(() => setPaused(next));
    if (back) scrollTo({ top: turned.current.from, behavior: "instant" });
    else putBack();
    turned.current = { from, to: scrollY, view: view() };
    try {
      localStorage.setItem("ublda-motion-paused", String(next));
    } catch {
      /* The control still works when browser storage is unavailable. */
    }
  };
  const home = pathname === "/";
  const consulting = pathname.startsWith("/consulting");
  const upcoming = featuredEvent(useClock(...EVENT_BOUNDARIES));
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
    void document.fonts.ready.then(() => {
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
  useTurn(root);
  useEffect(() => fetchRest(everyPage), []);
  useEffect(() => fetchOnIntent((path) => void pageAt(path).load()), []);
  return (
    <MotionPreference value={motionPaused}>
      <div
        ref={root}
        className="eq-site"
        data-header-tone="teal"
        data-home={home}
        data-flight={consulting ? "" : undefined}
        data-motion-paused={motionPaused}
      >
        <a
          className="eq-skip"
          href="#main-content"
          onClick={(e) => {
            // Without an entry in the history that Back would have to pass.
            e.preventDefault();
            scrollTo({ top: 0, behavior: "instant" });
            document.getElementById("main-content")!.focus({ preventScroll: true });
          }}
        >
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
          <PageError inside key={consulting ? "consulting" : pathname}>{createElement(pageAt(pathname), { path: pathname })}</PageError>
        </main>
        {consulting ? <ConsultingFooter /> : <Footer />}
        {!consulting && upcoming && <Extra key={upcoming.id}><Suspense><EventPromo event={upcoming} /></Suspense></Extra>}
      </div>
    </MotionPreference>
  );
}
