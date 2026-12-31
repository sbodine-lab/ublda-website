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
import "./styles";
import { Extra } from "../../components/Extra";
import { PageError } from "../../components/PageError";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { measure, moveWithScroll } from "./motion";
import { MotionPreference, holdPlace, useDeviceReducedMotion } from "./motionPreference";
import { fetchOnIntent, fetchRest } from "./pageLoading";
import { ConsultingFooter, EventPromo, primaryPages, pageAt } from "./pages";
import { useArrive } from "./useArrive";
import { useTurn } from "./useTurn";
import { EVENT_BOUNDARIES, featuredEvent } from "../../lib/events";
import { titleFor } from "../../lib/pageTitles";
import { useClock } from "../../lib/useClock";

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
    if (!motionPaused) return moveWithScroll(root.current!);
    delete document.documentElement.dataset.first;
  }, [motionPaused, pathname]);
  useEffect(() => {
    document.title = titleFor(pathname);
    let disposed = false;
    // The initial page already has its metadata. Only fetch the descriptions
    // and structured data when the visitor changes pages within the site.
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical || new URL(canonical.href).pathname !== pathname) {
      void import("../../lib/updatePageMeta").then(({ updatePageMeta }) => {
        if (!disposed) updatePageMeta(pathname);
      }, () => {}); // Offline navigation still works.
    }
    void document.fonts.ready.then(() => {
      if (!disposed) measure(true);
    });
    return () => {
      disposed = true;
    };
  }, [pathname]);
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
      if (!first) timer = setTimeout(() => measure(true), 250);
    });
    watch.observe(root.current!);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, []);
  useArrive(root, motionPaused);
  useTurn(root);
  useEffect(() => fetchRest(primaryPages), []);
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
