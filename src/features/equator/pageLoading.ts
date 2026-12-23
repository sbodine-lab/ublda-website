import { createElement, use, type ComponentType } from "react";

type Page<Props extends object> = ComponentType<Props> & { load: () => Promise<boolean> };

const loads: (() => Promise<unknown>)[] = [];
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
  loads.push(ahead);
  // Unlike React.lazy, a page that has already arrived draws without a wait.
  function Page(props: Props) {
    if (!ready) wait(fetch());
    return createElement(ready ?? use(fetch()), props);
  }
  return Object.assign(Page, { load: ahead });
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

type Connection = { saveData?: boolean; effectiveType?: string };
/** True on a network where downloading ahead would get in the way. Safari and
    Firefox don't say, so there it goes by how long this page took. */
function slowNetwork() {
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  if (connection?.saveData) return true;
  if (connection?.effectiveType) return connection.effectiveType !== "4g";
  const visit = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  return !!visit && visit.loadEventEnd > 6000;
}

/** Fetches the other pages once this one is done, so links open at once. They
    come one at a time in quiet moments, so nothing on screen stutters. */
export function fetchRest() {
  let timer = 0;
  let stopped = false;
  const next = (i: number) => {
    if (stopped || i === loads.length) return;
    const load = () => void loads[i]().then(() => next(i + 1));
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 2000 });
    else timer = setTimeout(load, 120);
  };
  const begin = () => {
    timer = setTimeout(() => {
      if (!slowNetwork()) next(0);
    }, 1500);
  };
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
  return () => {
    stopped = true;
    clearTimeout(timer);
    removeEventListener("load", begin);
  };
}

/** Starts on a page as soon as a finger, pointer or the keyboard reaches a link
    to it, which on a slow network is a head start of a few hundred milliseconds. */
export function fetchOnIntent(load: (path: string) => void) {
  const reach = ({ target }: Event) => {
    const link = (target as Element).closest?.<HTMLAnchorElement>("a[href]");
    if (link && link.origin === location.origin) load(link.pathname);
  };
  const ways = ["pointerover", "touchstart", "focusin"];
  for (const way of ways) addEventListener(way, reach, { passive: true });
  return () => {
    for (const way of ways) removeEventListener(way, reach);
  };
}
