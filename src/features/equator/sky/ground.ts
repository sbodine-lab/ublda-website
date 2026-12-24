import type { Light, Weather } from "./light";

/** What the ground and the trees look like in this weather and season. Leaves
    are out from the end of April to the middle of November. */
export function groundOf({ settled, season }: Pick<Light, "settled" | "season">) {
  if (settled > 0.3) return "snow";
  return season > 0.35 && season < 3.6 ? "spring" : "bare";
}

/** Which kind of weather a still shows. Snow has none of its own: it falls over
    a grey sky. Under a fair sky, or with gaps in the clouds, the name has no
    ending. */
export function weatherOf({ cover, rain, snow, fog }: Pick<Weather, "cover" | "rain" | "snow" | "fog">, ground: ReturnType<typeof groundOf>) {
  if (rain > 0.05 && ground !== "snow") return "rain";
  // A few flakes can fall out of a blue sky.
  return cover > 0.82 || fog > 0.05 || (cover > 0.6 && rain + snow > 0.05) ? "grey" : "fair";
}
/** The scenes in public/film whose stills come in rain and under a grey sky,
    as AVIF only. Older browsers show the fair one. */
export const WEATHERED = ["court", "ross-join", "end/still"];
