// Where everything in the footer picture is, in flat units: right and up from
// the middle of the view, one unit ahead of the eye. Y = 0 is the horizon.

/** Left, right, bottom and top of a picture. */
export type Rect = readonly [number, number, number, number];

export const ROOM: Rect = [-1.4, 1.35, -0.82, 0.85];
/** The part of the room that phones load. */
export const ROOM_UPRIGHT: Rect = [-0.32, 0.98, -0.82, 0.85];
export const PEOPLE: Rect = [-0.02, 0.7, -0.42, 0.156];
export const CITY: Rect = [-1.5, 0.95, -0.22, 0.2];
/** Pixels in a unit of the city pictures. */
export const CITY_SCALE = 1100;

export const FOLDER = "/film/end/";
export const FILM = `${FOLDER}people.mp4`;

/** Upright windows look at the people. Wider ones see the whole room. */
export const UPRIGHT = "(max-aspect-ratio: 21/20)";

// Under the feet and over the heads of the people.
const FEET = -0.335;
const HEADS = 0.115;
/** What the menu covers at the top of an upright window, of its height. */
const MENU = 0.082;
// The still pictures show the most that is ever seen. footer.css places them
// with object-fit, so a drawing at rest has to follow the same rules.
export const STILL: Rect = [-1.345, 1.315, -0.57, 0.67];
export const STILL_UPRIGHT: Rect = [-0.04, 0.7, -0.815, 0.845];
/** Which part of a still a window of another shape shows, as object-position. */
const REST = { wide: [0.525, 0.5], upright: [0.5, 0.46] } as const;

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
    // As the card rises the camera leans in and down, until the people stand
    // just above the card. On a phone it leans back, so they fit under the menu.
    const k = Math.min(1, risen / most);
    const close = h * (upright ? 1.06 : 0.9);
    const feet = FEET - close + 2 * close * (1 - most - 0.012);
    y += (Math.min(y, Math.max(feet, HEADS - close + (upright ? 2 * close * MENU : 0))) - y) * k;
    w *= 1 + (close / h - 1) * k;
    h += (close - h) * k;
  }
  return { x, y, w, h };
}
