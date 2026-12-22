import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const STORE = "ublda-scroll";
/** One entry in the browser's history: the router's key and the address. */
const place = () => `${history.state?.key ?? "default"} ${window.location.pathname}${window.location.search}${window.location.hash}`;
const kept = new Map<string, number>();
try {
  for (const [key, top] of JSON.parse(sessionStorage.getItem(STORE) ?? "[]")) kept.set(key, top);
} catch {
  /* Storage is blocked or unreadable. Back still works within this visit. */
}

/** Where the page should be after each move. Links go to the top or their
    target. Back, Forward and Reload return to where the reader was, which
    browsers do unreliably on pages that draw themselves. */
export function useArrive(root: RefObject<HTMLElement | null>, still: boolean) {
  const location = useLocation();
  const { pathname, hash, key } = location;
  const type = useNavigationType();
  const previousKey = useRef(key);
  const previousPathname = useRef(pathname);
  // Set by Back and Forward before the old page is taken down.
  const back = useRef<number | undefined>(undefined);
  const moving = useRef(false);
  const smooth = useEffectEvent(() => (still ? ("instant" as const) : ("smooth" as const)));

  useEffect(() => {
    history.scrollRestoration = "manual";
    const opened = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (opened && opened.type !== "navigate") back.current = kept.get(place());
    const onPop = () => {
      back.current = kept.get(place());
      moving.current = true;
    };
    const onScroll = () => {
      if (moving.current) return;
      kept.delete(place());
      kept.set(place(), Math.round(scrollY));
    };
    const save = () => {
      try {
        sessionStorage.setItem(STORE, JSON.stringify([...kept].slice(-50)));
      } catch {
        /* As above. */
      }
    };
    // Capture, so this runs before the router hears about it.
    addEventListener("popstate", onPop, true);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pagehide", save);
    return () => {
      history.scrollRestoration = "auto";
      removeEventListener("popstate", onPop, true);
      removeEventListener("scroll", onScroll);
      removeEventListener("pagehide", save);
    };
  }, []);

  // A new page starts at its top straight away, before its fonts are ready.
  useLayoutEffect(() => {
    if (type !== "POP" && !hash && previousPathname.current !== pathname) window.scrollTo({ top: 0, behavior: "instant" });
  }, [type, hash, pathname]);

  useEffect(() => {
    let disposed = false;
    let frame = 0;
    // Wait for page typography and its scroll measurements before following a
    // destination. A new history key also covers repeated clicks on the same URL.
    document.fonts.ready.then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        if (disposed) return;
        const moved = previousKey.current !== key;
        const samePage = moved && previousPathname.current === pathname;
        previousKey.current = key;
        previousPathname.current = pathname;
        const top = type === "POP" ? back.current : undefined;
        back.current = undefined;
        moving.current = false;
        let id = hash.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          /* Keep malformed fragments harmless. */
        }
        const target = id ? document.getElementById(id) : root.current?.querySelector<HTMLElement>("main");
        if (top !== undefined) window.scrollTo({ top, behavior: "instant" });
        // Back within one page, such as closing a listing, stays put.
        else if (type === "POP" && samePage && !hash) return;
        else if (!target) return;
        // Animate intentional same-page navigation with the browser's own
        // interruptible scroll. New pages and reduced motion arrive immediately.
        else if (hash) target.scrollIntoView({ behavior: samePage ? smooth() : "instant", block: "start" });
        else window.scrollTo({ top: 0, left: 0, behavior: samePage ? smooth() : "instant" });
        if (!target || (type === "POP" && samePage) || !(hash || moved)) return;
        const heading = id && id !== "main-content" ? target.querySelector<HTMLElement>("h1, h2, h3") || target : target;
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      });
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
    // Every history move is a new object, even between entries without a key.
  }, [location, hash, pathname, key, type, root]);
}
