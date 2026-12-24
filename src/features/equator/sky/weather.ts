import type { Weather } from "./light";
import { ANN_ARBOR } from "./overhead.ts";

// How hard it rains or snows for each of the World Meteorological
// Organization's weather codes that Open-Meteo sends.
const RAIN: Record<number, number> = {
  51: 0.2, 53: 0.3, 55: 0.45, 56: 0.25, 57: 0.4, 61: 0.4, 63: 0.65, 65: 1, 66: 0.4, 67: 0.8,
  80: 0.4, 81: 0.65, 82: 1, 95: 0.8, 96: 0.9, 97: 1, 99: 1,
};
const SNOW: Record<number, number> = { 71: 0.35, 73: 0.65, 75: 1, 77: 0.3, 85: 0.45, 86: 0.9 };

const within = (x: unknown, most: number) =>
  typeof x === "number" && Number.isFinite(x) ? Math.min(1, Math.max(0, x / most)) : 0;

/** What the drawing needs from Open-Meteo's current conditions, or null. */
export function weatherFrom(now: Record<string, unknown> | undefined): Weather | null {
  const code = now?.weather_code;
  if (!now || typeof code !== "number") return null;
  const rain = RAIN[code] ?? 0;
  const snow = SNOW[code] ?? 0;
  const fog = code === 45 || code === 48 ? 0.8 : 0;
  const showers = code >= 80 && code <= 86;
  const cover = within(now.cloud_cover, 100) ** 1.3;
  return {
    cover: rain || snow || fog ? Math.max(cover, showers ? 0.75 : 0.95) : cover,
    rain,
    snow,
    fog,
    wind: within(now.wind_speed_10m, 45),
    settled: Math.max(within(now.snow_depth, 0.06), snow > 0.6 ? 0.5 : 0),
  };
}

// The answer is kept for half an hour, in the browser and in the window for
// browsers that keep nothing.
const KEY = "ublda-weather";
export const FRESH = 30 * 60_000;
type Kept = { at: number; now: Record<string, unknown> };
declare global {
  interface Window {
    weatherKept?: Kept;
    weatherAsked?: Promise<Weather | null>;
  }
}
const refuses = () => {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
  return browser.doNotTrack === "1" || !!browser.globalPrivacyControl;
};

/** The weather this browser asked for less than half an hour ago, and when. */
export function recallWeather(): { at: number; weather: Weather } | undefined {
  try {
    const kept = window.weatherKept ?? (JSON.parse(localStorage.getItem(KEY) ?? "null") as Kept | null);
    const age = Date.now() - Number(kept?.at);
    const weather = age >= 0 && age < FRESH && !refuses() ? weatherFrom(kept!.now) : null;
    return weather ? { at: kept!.at, weather } : undefined;
  } catch {
    return undefined; // Browser storage is off, or the page is being written at build.
  }
}

async function ask(): Promise<Weather | null> {
  if (refuses()) return null;
  try {
    const answer = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${ANN_ARBOR.latitude}&longitude=${ANN_ARBOR.longitude}` +
        "&current=weather_code,cloud_cover,wind_speed_10m,snow_depth",
      { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout?.(8000) },
    );
    const now = answer.ok ? (await answer.json()).current : undefined;
    const weather = weatherFrom(now);
    if (weather) {
      window.weatherKept = { at: Date.now(), now };
      try {
        localStorage.setItem(KEY, JSON.stringify(window.weatherKept));
      } catch { /* The window has it. */ }
    }
    return weather;
  } catch {
    return null; // The hour alone still decides the light.
  }
}

/** Asks for the weather in Ann Arbor, once at a time: sky/opening.ts may have
    asked before the site's code arrived. What visitors are told about it is on
    /privacy, so change the two together. */
export function fetchWeather() {
  return (window.weatherAsked ??= ask().finally(() => delete window.weatherAsked));
}
