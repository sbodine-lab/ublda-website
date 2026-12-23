export type Sun = {
  /** Degrees above the horizon. */
  height: number;
  /** Degrees round from north, through east. */
  bearing: number;
};

export const rad = Math.PI / 180;

/** Days since noon on January 1, 2000. */
export const daysTo = (time: number) => time / 86_400_000 - 10_957.5;

/** Where a point on the star map stands over a place. `along` and `off` are
    its longitude and latitude from the sun's yearly path, in degrees. */
export function standing(along: number, off: number, days: number, latitude: number, longitude: number): Sun {
  const tilt = (23.439 - 0.00000036 * days) * rad;
  const [l, b, north] = [along * rad, off * rad, latitude * rad];
  const across = Math.atan2(
    Math.sin(l) * Math.cos(tilt) - Math.tan(b) * Math.sin(tilt),
    Math.cos(l),
  );
  const up = Math.asin(
    Math.sin(b) * Math.cos(tilt) + Math.cos(b) * Math.sin(tilt) * Math.sin(l),
  );
  const turn = (280.46061837 + 360.98564736629 * days + longitude) * rad - across;
  const height = Math.asin(
    Math.sin(north) * Math.sin(up) + Math.cos(north) * Math.cos(up) * Math.cos(turn),
  );
  const bearing = Math.atan2(
    -Math.sin(turn),
    Math.tan(up) * Math.cos(north) - Math.sin(north) * Math.cos(turn),
  );
  return { height: height / rad, bearing: (bearing / rad + 360) % 360 };
}

/** How far round its yearly path the sun has gone, in degrees. */
export function sunAlong(days: number) {
  const orbit = (357.529 + 0.98560028 * days) * rad;
  return 280.459 + 0.98564736 * days + 1.915 * Math.sin(orbit) + 0.02 * Math.sin(2 * orbit);
}

/** Where the sun stands over a place, good to about a hundredth of a degree
    (the short formulas in the Astronomical Almanac). */
export function sunAt(time: number, latitude: number, longitude: number): Sun {
  const days = daysTo(time);
  return standing(sunAlong(days), 0, days, latitude, longitude);
}
