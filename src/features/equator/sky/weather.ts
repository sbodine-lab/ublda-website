import type { Weather } from "./light";
import type { Place } from "./places";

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

/** Asks for the weather in the city that stands for the visitor's time zone. That city
    is all that is sent. What visitors are told about it is on /privacy, so
    change the two together. */
export async function fetchWeather({ latitude, longitude, known }: Place): Promise<Weather | null> {
  const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!known || browser.doNotTrack === "1" || browser.globalPrivacyControl) return null;
  try {
    const answer = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        "&current=weather_code,cloud_cover,wind_speed_10m,snow_depth",
      { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(8000) },
    );
    return answer.ok ? weatherFrom((await answer.json()).current) : null;
  } catch {
    return null; // The hour alone still decides the light.
  }
}
