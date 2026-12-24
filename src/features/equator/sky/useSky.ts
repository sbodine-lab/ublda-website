import { useSyncExternalStore } from "react";
import { FAIR, type Light, lightOf, seasonOf } from "./light";
import { type Moon, moonAt, nextMoon } from "./moon";
import { ANN_ARBOR, type Hour, overhead, TREES, wanted, WEATHERS } from "./overhead";
import type { Sun } from "./sun";
import { FRESH, fetchWeather, recallWeather } from "./weather";
import { inWinter } from "./winterBreak";

export type Sky = {
  hour: Hour;
  bright: boolean;
  light: Light;
  sun: Sun;
  moon: Moon;
  /** Deep snow and sunshine, picked in the address. */
  winter: boolean;
};

const MINUTE = 60_000;
const PHASES: Record<string, number> = { crescent: 0.12, quarter: 0.25, gibbous: 0.38, full: 0.5 };

/** The moon over Ann Arbor now, or the one picked in the address. */
function moonOver() {
  const { latitude, longitude } = ANN_ARBOR;
  const now = moonAt(Date.now(), latitude, longitude);
  const word = wanted().find((it) => it === "moon" || Object.hasOwn(PHASES, it));
  return (word && nextMoon(PHASES[word] ?? now.phase, latitude, longitude)) || now;
}

let sky: Sky | undefined;
let dark: { of: Sky; sky: Sky } | undefined;
let weather = FAIR;
let asked = 0;
let waiting = false;
let missed = false; // The last answer never came.
let seen = 0; // How many pictures of the sky the reader is near.
const watchers = new Set<() => void>();

function look(): Sky {
  const { sun, hour, bright, chosen } = overhead();
  const made = wanted().find((word) => Object.hasOwn(WEATHERS, word));
  if (chosen || made) weather = { ...FAIR, ...(made && WEATHERS[made]) };
  else {
    const kept = asked ? undefined : recallWeather();
    if (kept) ({ at: asked, weather } = kept);
    if (seen && Date.now() - asked > FRESH) {
      asked = Date.now();
      waiting = true;
      void fetchWeather().then((now) => {
        waiting = false;
        missed = !now;
        // Without an answer it asks again in a few minutes.
        if (!now) return void (asked -= FRESH - 3 * MINUTE);
        weather = now;
        update();
      });
    }
  }
  const moon = moonOver();
  const trees = wanted().find((word) => Object.hasOwn(TREES, word));
  const season = trees ? TREES[trees] : seasonOf(Date.now());
  return { hour, bright, light: lightOf(sun, weather, moon, season), sun, moon, winter: inWinter() };
}

function update() {
  sky = look();
  watchers.forEach((tell) => tell());
}

let timer = 0;
const wake = () => {
  if (!document.hidden) update();
};
const reconnect = () => {
  if (missed) asked = 1; // Long ago, so it asks at once.
  wake();
};
function subscribe(tell: () => void) {
  if (!watchers.size) {
    timer = window.setInterval(wake, MINUTE);
    document.addEventListener("visibilitychange", wake);
    addEventListener("online", reconnect);
  }
  watchers.add(tell);
  return () => {
    watchers.delete(tell);
    if (watchers.size) return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", wake);
    removeEventListener("online", reconnect);
  };
}
const none = () => () => {};

export const awaitingWeather = () => waiting;

/** Asks for the weather while a picture of the sky is near, so nobody's browser
    sends for it on a page where they never see one. */
export function watchWeather() {
  seen++;
  update();
  return () => {
    seen--;
  };
}

const MIDNIGHT: Sun = { height: -20, bearing: 265 };
/** The same weather and moon once the sun is well down. */
function atNight(of: Sky): Sky {
  if (dark?.of !== of)
    dark = { of, sky: { ...of, hour: "night", bright: false, sun: MIDNIGHT, light: lightOf(MIDNIGHT, weather, of.moon) } };
  return dark.sky;
}

/** The sky over Ann Arbor: its hour, its weather and its moon. With `night`
    the sun stays down. */
export function useSky(on: boolean | undefined, night?: boolean): Sky | undefined {
  const under = (now: Sky) => (night ? atNight(now) : now);
  return useSyncExternalStore(
    on ? subscribe : none,
    () => (on ? under((sky ??= look())) : undefined),
    () => (on ? under(look()) : undefined), // For pages written at build.
  );
}
