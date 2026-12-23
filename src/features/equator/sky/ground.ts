import type { Light } from "./light";

/** What the ground and the trees look like in this weather and season. Leaves
    are out from the end of April to the middle of November. */
export function groundOf({ settled, season }: Pick<Light, "settled" | "season">) {
  if (settled > 0.3) return "snow";
  return season > 0.35 && season < 3.6 ? "spring" : "bare";
}
