import { type Sun, sunAt } from "./sun.ts";

/** Everyone sees the sky over Ross. */
export const ANN_ARBOR = { latitude: 42.28, longitude: -83.74 };

export type Hour = "night" | "sunrise" | "day" | "sunset";
export type Overhead = {
  sun: Sun;
  hour: Hour;
  /** Light enough outside for light glass and navy words. */
  bright: boolean;
  /** Picked in the address, not the sun outside. */
  chosen: boolean;
};

/** Which of the four stills suits the sun. */
export function hourOf({ height, bearing }: Sun): Hour {
  if (height < -5) return "night";
  if (height > 8) return "day";
  return bearing < 180 ? "sunrise" : "sunset";
}

// Any sky can be seen at ublda.org/?sky=sunset, ?sky=snow or ?sky=night-rain,
// a moon at ?sky=night-moon or ?sky=night-crescent and a shooting star at
// ?sky=night-star.
const HOURS: Record<string, Sun> = {
  dawn: { height: -3.5, bearing: 117 },
  sunrise: { height: 1.5, bearing: 118 },
  day: { height: 24, bearing: 185 },
  sunset: { height: 2, bearing: 237 },
  dusk: { height: -3.5, bearing: 243 },
  night: { height: -20, bearing: 265 },
};
export const wanted = () => (new URLSearchParams(location.search).get("sky") ?? "").split("-");

/** The sun over Ann Arbor now, worked out on the device. */
export function overhead(): Overhead {
  const picked = wanted().find((word) => Object.hasOwn(HOURS, word));
  const sun = picked ? HOURS[picked] : sunAt(Date.now(), ANN_ARBOR.latitude, ANN_ARBOR.longitude);
  return { sun, hour: hourOf(sun), bright: sun.height > -2, chosen: !!picked };
}

/** The class names for a part of the page that stands under this sky. */
export const under = (sky: { hour: Hour; bright: boolean } | undefined) =>
  sky ? `${sky.bright ? " is-day" : ""} at-${sky.hour}` : "";
