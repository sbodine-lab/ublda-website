import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const STORE = "ublda-scroll";
/** One entry in the browser's history: the router's key and the address. */
const place = () => `${history.state?.key ?? "default"} ${window.location.pathname}${window.location.search}${window.location.hash}`;
const kept = new Map<string, number>();
try {
  for (const [key, top] of JSON.parse(sessionStorage.getItem(STORE) ?? "[]")) kept.set(key, top);
} catch {
  /* Storage is blocked or unreadable. Back still works within this visit. */
}

/** The entry on screen. While a page is on its way the address is already the
    next one, so scrolling the old page must not count for it. */
let shown = "";
/** Say so when a page changes its own address, or its place would be lost. */
export function keepPlace() {
  shown = place();
  kept.set(shown, Math.round(scrollY));
}
/** Back or Forward between two addresses the page made itself. The router never
    saw them, so it may not notice the move. */
export function findPlace() {
  shown = place();
  const top = kept.get(shown);
  if (top !== undefined) scrollTo({ top, behavior: "instant" });
}

let waiting: (() => void)[] = [];
/** Settles once the next page is drawn and in its place. */
export const nextArrival = () => new Promise<void>((done) => waiting.push(done));

/** Where the page should be after each move. Links go to the top or their
    target. Back, Forward and Reload return to where the reader was, which
    browsers do unreliably on pages that draw themselves. */
export function useArrive(root: RefObject<HTMLElement | null>, still: boolean) {
  const location = useLocation();
  const { pathname, hash, key } = location;
  const type = useNavigationType();
  const opening = useRef(location);
  const previousKey = useRef(key);
  const previousPathname = useRef(pathname);
  const smooth = useEffectEvent(() => (still ? ("instant" as const) : ("smooth" as const)));

  useLayoutEffect(() => {
    // Through ScrollTrigger, which otherwise puts its own setting back.
    ScrollTrigger.clearScrollMemory("manual");
    const onScroll = () => {
      const at = place();
      if (at !== shown) return;
      kept.delete(at);
      kept.set(at, Math.round(scrollY));
    };
    const save = () => {
      try {
        sessionStorage.setItem(STORE, JSON.stringify([...kept].slice(-50)));
      } catch {
        /* As above. */
      }
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pagehide", save);
    return () => {
      ScrollTrigger.clearScrollMemory("auto");
      removeEventListener("scroll", onScroll);
      removeEventListener("pagehide", save);
    };
  }, []);

  useLayoutEffect(() => {
    // A second click on a link whose page is still on its way would put that
    // page in the history twice, and Back would seem to do nothing.
    const again = (e: MouseEvent) => {
      if (window.location.pathname === pathname || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if ((e.target as Element).closest<HTMLAnchorElement>("a[href]")?.href === window.location.href) e.preventDefault();
    };
    document.addEventListener("click", again, { capture: true });
    return () => document.removeEventListener("click", again, { capture: true });
  }, [pathname]);

  useLayoutEffect(() => {
    const moved = previousKey.current !== key;
    const samePage = moved && previousPathname.current === pathname;
    previousKey.current = key;
    previousPathname.current = pathname;
    shown = place();
    const visit = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const fresh = location === opening.current && (!visit || visit.type === "navigate");
    const top = type === "POP" && !fresh ? kept.get(shown) : undefined;
    let id = hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      /* Keep malformed fragments harmless. */
    }
    const target = id ? document.getElementById(id) : root.current?.querySelector<HTMLElement>("main");
    // Animate intentional same-page navigation with the browser's own
    // interruptible scroll. New pages and reduced motion arrive immediately.
    const behavior = samePage ? smooth() : "instant";
    const go =
      top !== undefined ? () => window.scrollTo({ top, behavior: "instant" })
      : !(hash || moved) ? undefined
      // Back within one page, such as closing a listing, stays put.
      : type === "POP" && samePage && !hash ? undefined
      : hash && target ? () => target.scrollIntoView({ behavior, block: "start" })
      : hash && samePage ? undefined
      : () => window.scrollTo({ top: 0, left: 0, behavior });
    go?.();
    waiting.forEach((done) => done());
    waiting = [];
    if (target && (hash || moved) && !(type === "POP" && samePage)) {
      const heading = id && id !== "main-content" ? target.querySelector<HTMLElement>("h1, h2, h3") || target : target;
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
    if (!go || behavior === "smooth") return;
    // Type that is still on its way can move the target. Follow it, unless the
    // reader has taken over by then.
    const follow = new AbortController();
    const { signal } = follow;
    const stop = () => follow.abort();
    for (const input of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(input, stop, { signal, passive: true });
    void document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        if (!signal.aborted) go();
        stop();
      }),
    );
    return stop;
    // Every history move is a new object, even between entries without a key.
  }, [location, hash, pathname, key, type, root]);
}
