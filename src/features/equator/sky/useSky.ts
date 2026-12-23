import { useSyncExternalStore } from "react";
import { FAIR, type Light, lightOf, type Weather } from "./light";
import { moonAt, nextMoon } from "./moon";
import { type Hour, overhead, wanted } from "./overhead";
import type { Place } from "./places";
import { fetchWeather } from "./weather";

export type Sky = { hour: Hour; bright: boolean; light: Light };

const MINUTE = 60_000;
const WEATHERS: Record<string, Partial<Weather>> = {
  clear: { cover: 0.02 },
  cloud: { cover: 1 },
  rain: { cover: 1, rain: 0.7, wind: 0.35 },
  snow: { cover: 1, snow: 0.7, wind: 0.2, settled: 1 },
  fog: { cover: 0.95, fog: 0.8 },
};

const PHASES: Record<string, number> = { crescent: 0.12, quarter: 0.25, gibbous: 0.38, full: 0.5 };

/** The moon over the visitor now, or the one picked in the address. */
function moonOver({ latitude, longitude }: Place) {
  const now = moonAt(Date.now(), latitude, longitude);
  const word = wanted().find((it) => it === "moon" || Object.hasOwn(PHASES, it));
  return (word && nextMoon(PHASES[word] ?? now.phase, latitude, longitude)) || now;
}

let sky: Sky | undefined;
let weather = FAIR;
let asked = 0;
let waiting = false;
let seen = 0; // How many pictures of the sky the reader is near.
const watchers = new Set<() => void>();

function look(): Sky {
  const { sun, hour, bright, place, chosen } = overhead();
  const made = wanted().find((word) => Object.hasOwn(WEATHERS, word));
  if (chosen || made) weather = { ...FAIR, ...(made && WEATHERS[made]) };
  else if (seen && Date.now() - asked > 30 * MINUTE) {
    asked = Date.now();
    waiting = true;
    void fetchWeather(place).then((now) => {
      waiting = false;
      if (!now) return;
      weather = now;
      update();
    });
  }
  return { hour, bright, light: lightOf(sun, weather, !chosen && place.latitude < 0, moonOver(place)) };
}

function update() {
  sky = look();
  watchers.forEach((tell) => tell());
}

let timer = 0;
const wake = () => {
  if (!document.hidden) update();
};
function subscribe(tell: () => void) {
  if (!watchers.size) {
    timer = window.setInterval(wake, MINUTE);
    document.addEventListener("visibilitychange", wake);
  }
  watchers.add(tell);
  return () => {
    watchers.delete(tell);
    if (watchers.size) return;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", wake);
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

/** The sky over the visitor: the hour from their clock and the weather in the
    city that stands for their time zone. */
export function useSky(on: boolean | undefined): Sky | undefined {
  return useSyncExternalStore(on ? subscribe : none, () => (on ? (sky ??= look()) : undefined));
}
