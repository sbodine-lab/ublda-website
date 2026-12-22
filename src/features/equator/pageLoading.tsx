import { use, type ComponentType } from "react";

const loads: (() => Promise<unknown>)[] = [];
/** A page whose code arrives when someone first opens it. */
export function page<Props extends object>(load: () => Promise<ComponentType<Props>>) {
  let ready: ComponentType<Props> | undefined;
  let loading: Promise<ComponentType<Props>> | undefined;
  const fetch = () => (loading ??= load().then((it) => (ready = it)));
  loads.push(() =>
    fetch().catch(() => {
      loading = undefined; // Opening the page tries again.
    }),
  );
  // Unlike React.lazy, a page that has already arrived draws without a wait.
  return function Page(props: Props) {
    const It = ready ?? use(fetch());
    return <It {...props} />;
  };
}

/** Fetches the other pages once this one is done, so links open at once. They
    come one at a time in quiet moments, so nothing on screen stutters. Skipped
    for people who asked their browser to save data. */
export function fetchRest() {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  let timer = 0;
  let stopped = false;
  const next = (i: number) => {
    if (stopped || i === loads.length) return;
    const load = () => void loads[i]().then(() => next(i + 1));
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 2000 });
    else timer = setTimeout(load, 120);
  };
  const begin = () => {
    timer = setTimeout(() => next(0), 1500);
  };
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
  return () => {
    stopped = true;
    clearTimeout(timer);
    removeEventListener("load", begin);
  };
}
