// Where everything in the footer picture is, in flat units: right and up from
// the middle of the view, one unit ahead of the eye. Y = 0 is the horizon.

/** Left, right, bottom and top of a picture. */
export type Rect = readonly [number, number, number, number];

export const ROOM: Rect = [-1.01, 1.04, -0.78, 0.87];
/** The part of the room that phones load. */
export const ROOM_UPRIGHT: Rect = [-0.54, 0.66, -0.78, 0.87];
/** Pixels in a unit of the full pictures of the room. */
export const ROOM_SCALE = 1500;
export const ROOM_SCALE_UPRIGHT = 1300;
export const CITY: Rect = [-1.04, 0.8, -0.4, 0.2];
/** The part of the town that phones load. */
export const CITY_UPRIGHT: Rect = [-0.6, 0.72, -0.4, 0.2];
/** The snow on the sill outside and on the glass. */
export const LEDGE: Rect = [-1.01, 1.04, -0.46, 0.25];
export const LEDGE_UPRIGHT: Rect = [-0.54, 0.66, -0.46, 0.25];

export const END = "end/"; // In public/film.
export const FOLDER = `/film/${END}`;

/** Upright windows see three panes. Wider ones see the whole row. */
export const UPRIGHT = "(max-aspect-ratio: 21/20)";

// The town ends just above the sill. Both stay in sight when the card has risen.
const SILL = -0.2;
const TOWERS = 0.07;
// The still pictures show the most that is ever seen. footer.css places them
// with object-fit, so a drawing at rest has to follow the same rules.
export const STILL: Rect = [-0.975, 1, -0.4, 0.8];
export const STILL_UPRIGHT: Rect = [-0.5, 0.62, -0.5, 0.8];
/** Which part of a still a window of another shape shows, as object-position. */
const REST = { wide: [0.35, 0.5], upright: [0.615, 0.4] } as const;

/** The middle of the view and half its width and height. */
export type View = { x: number; y: number; w: number; h: number };

/** What a picture of some shape shows. `risen` is how much of the picture the card with the
    links covers, `most` what it covers when the page ends, both from 0 to 1. */
export function viewOf(aspect: number, upright: boolean, risen = 0, most = 0): View {
  const [left, right, bottom, top] = upright ? STILL_UPRIGHT : STILL;
  let w = (right - left) / 2;
  let h = (top - bottom) / 2;
  if (aspect > w / h) h = w / aspect;
  else w = h * aspect;
  const [across, down] = REST[upright ? "upright" : "wide"];
  const x = left + w + across * (right - left - 2 * w);
  let y = top - h - down * (top - bottom - 2 * h);
  if (most > 0) {
    // As the card rises the camera leans in and down, until the town stands just above it.
    const k = Math.min(1, risen / most);
    const close = h * 0.92;
    const low = Math.max(SILL - close + 2 * close * (1 - most), TOWERS - close);
    y += (Math.min(y, low) - y) * k;
    w *= 1 + (close / h - 1) * k;
    h += (close - h) * k;
  }
  return { x, y, w, h };
}
