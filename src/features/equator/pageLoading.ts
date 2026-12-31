import { createElement, use, type ComponentType } from "react";
import { slowNetwork } from "../../lib/network";

type Page<Props extends object> = ComponentType<Props> & { load: () => Promise<boolean> };

/** A page whose code arrives when someone first opens it. */
export function page<Props extends object = object>(load: () => Promise<ComponentType<Props>>): Page<Props> {
  let ready: ComponentType<Props> | undefined;
  let loading: Promise<ComponentType<Props>> | undefined;
  const fetch = () => (loading ??= load().then((it) => (ready = it)));
  /** True once it is here. Opening the page after a failure tries again. */
  const ahead = () =>
    fetch().then(() => true, () => {
      loading = undefined;
      return false;
    });
  // Unlike React.lazy, a page that has already arrived draws without a wait.
  function Page(props: Props) {
    if (!ready) wait(fetch());
    return createElement(ready ?? use(fetch()), props);
  }
  return Object.assign(Page, { load: ahead });
}

/** Asks for code behind the pictures the reader is waiting for (quietAhead in vite.config.ts). */
export function quietly<T>(ask: () => T): T {
  window.ahead = true;
  try {
    return ask();
  } finally {
    window.ahead = false;
  }
}

let waits = 0;
const waiting = new WeakSet<Promise<unknown>>();
/** Marks the document while a page someone opened is still on its way. The line
    across the top in global.css shows if that takes a moment. */
function wait(arrival: Promise<unknown>) {
  if (typeof document === "undefined" || waiting.has(arrival)) return;
  waiting.add(arrival);
  const { dataset } = document.documentElement;
  waits++;
  dataset.opening = "";
  const done = () => {
    if (!--waits) delete dataset.opening;
  };
  arrival.then(done, done);
}

/** Warm primary links one at a time when the browser is idle. */
export function fetchRest(pages: { load: () => Promise<unknown> }[]) {
  let timer = 0;
  let idle: number | undefined;
  let stopped = false;
  const next = (i: number) => {
    if (stopped || i === pages.length) return;
    const load = () => {
      if (stopped || document.hidden || slowNetwork()) return;
      void quietly(pages[i].load).then(() => next(i + 1));
    };
    if ("requestIdleCallback" in window) idle = requestIdleCallback(load, { timeout: 2000 });
    else timer = setTimeout(load, 120);
  };
  const begin = () => {
    timer = setTimeout(() => next(0), 1500);
  };
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
  return () => {
    stopped = true;
    if (idle !== undefined) cancelIdleCallback(idle);
    clearTimeout(timer);
    removeEventListener("load", begin);
  };
}

/** Starts on a page as soon as a finger, pointer or the keyboard reaches a link
    to it, which on a slow network is a head start of a few hundred milliseconds. */
export function fetchOnIntent(load: (path: string) => void) {
  const reach = ({ target }: Event) => {
    const link = (target as Element).closest?.<HTMLAnchorElement>("a[href]");
    if (link && link.origin === location.origin && link.pathname !== location.pathname && !link.hasAttribute("download")) {
      load(link.pathname);
    }
  };
  const ways = ["pointerover", "touchstart", "focusin"];
  for (const way of ways) addEventListener(way, reach, { passive: true });
  return () => {
    for (const way of ways) removeEventListener(way, reach);
  };
}
