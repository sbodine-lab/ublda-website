export type Sun = {
  /** Degrees above the horizon. */
  height: number;
  /** Degrees round from north, through east. */
  bearing: number;
};

const rad = Math.PI / 180;

/** Where the sun stands over a place, good to about a hundredth of a degree
    (the short formulas in the Astronomical Almanac). */
export function sunAt(time: number, latitude: number, longitude: number): Sun {
  const days = time / 86_400_000 - 10_957.5; // from noon on January 1, 2000
  const orbit = (357.529 + 0.98560028 * days) * rad;
  const along =
    (280.459 + 0.98564736 * days + 1.915 * Math.sin(orbit) + 0.02 * Math.sin(2 * orbit)) * rad;
  const tilt = (23.439 - 0.00000036 * days) * rad;
  const across = Math.atan2(Math.cos(tilt) * Math.sin(along), Math.cos(along));
  const up = Math.asin(Math.sin(tilt) * Math.sin(along));
  const turn = (280.46061837 + 360.98564736629 * days + longitude) * rad - across;
  const north = latitude * rad;
  const height = Math.asin(
    Math.sin(north) * Math.sin(up) + Math.cos(north) * Math.cos(up) * Math.cos(turn),
  );
  const bearing = Math.atan2(
    -Math.sin(turn),
    Math.tan(up) * Math.cos(north) - Math.sin(north) * Math.cos(turn),
  );
  return { height: height / rad, bearing: (bearing / rad + 360) % 360 };
}
