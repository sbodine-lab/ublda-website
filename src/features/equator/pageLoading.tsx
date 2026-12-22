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

/** Fetches the other pages once this one is done, so links open at once.
    Skipped for people who asked their browser to save data. */
export function fetchRest() {
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
  let timer = 0;
  const begin = () => {
    timer = window.setTimeout(() => {
      for (const load of loads) void load();
    }, 1500);
  };
  if (document.readyState === "complete") begin();
  else addEventListener("load", begin, { once: true });
  return () => {
    clearTimeout(timer);
    removeEventListener("load", begin);
  };
}
