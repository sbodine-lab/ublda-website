import type { Art } from "./art.ts";
import { groundOf } from "./sky/ground.ts";
import type { Light } from "./sky/light.ts";
import { UPRIGHT } from "./sky/upright.ts";

/** Which of the three suns is nearest to the one outside. */
function sunOf({ from, day }: Pick<Light, "from" | "day">) {
  if (day < 0.12) return undefined;
  // from points to the sun: x to the west and z to the north.
  const bearing = (Math.atan2(-from[0], from[2]) * 180) / Math.PI;
  const round = (bearing + 360) % 360;
  return round < 136 ? "am" : round < 188 ? "day" : "pm";
}

/** The pictures this light calls for. They are kept as (light / scale) ^ (1 / 2.2). */
export function courtPictures(light: Light): Art[] {
  const end = matchMedia(UPRIGHT).matches ? "-portrait" : "";
  const file = (what: string) => `court/${groundOf(light)}-${what}${end}`;
  const sun = sunOf(light);
  return [
    { name: "uBySky", file: file("sky"), shrinks: true },
    { name: "uByLamps", file: file("lamps"), shrinks: true },
    { name: "uBySun", file: sun ? file(sun) : "court/dark", shrinks: true },
    { name: "uMask", file: file("mask"), shrinks: true, grey: true },
    { name: "uPeople", file: "people", shrinks: true, grey: true },
    { name: "uRooms", file: "tables", shrinks: true, grey: true },
    // Only the way in needs these, so nothing waits for them.
    { name: "uWaySky", file: file("way-sky"), shrinks: true, late: true },
    { name: "uWayLamps", file: file("way-lamps"), shrinks: true, late: true },
    { name: "uWaySun", file: sun ? file(`way-${sun}`) : "court/dark", shrinks: true, late: true },
    { name: "uWayMask", file: file("way-mask"), shrinks: true, late: true },
  ];
}
