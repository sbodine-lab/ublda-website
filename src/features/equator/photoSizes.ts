/* Photos that also come in a smaller copy, for screens that need no more. Phones
   and most laptops do. scripts/images/smaller.py makes the copies. */
type Copies = { small: string; smallWidth: number; width: number; height: number };
const copy = (src: string, smallWidth: number, width: number, height: number): [string, Copies] => [
  src,
  { small: src.replace(".webp", "").replace(`-${width}`, "") + `-${smallWidth}.webp`, smallWidth, width, height },
];
export const COPIES = new Map([
  copy("/guests/parker-wide.webp", 1100, 2400, 1600),
  copy("/events/after-lewis-close.webp", 1100, 1600, 1067),
  copy("/events/panel-four.webp", 1100, 1600, 1442),
  copy("/events/board-2026.webp", 1100, 1600, 1116),
  copy("/events/bernstein-group.webp", 1100, 2000, 1263),
  copy("/events/damon.webp", 1100, 1450, 1000),
  copy("/consulting/arc-ambassadors-1400.webp", 1100, 1400, 694),
  copy("/consulting/ross-sky-1000.webp", 600, 1000, 872),
  ...["bernstein", "damon", "joshi", "lewis", "page", "parker", "wathore"].map((id) => copy(`/guests/${id}-900.webp`, 600, 900, 1125)),
]);

/** Both copies of a photo, for srcset. */
export function copies(src = "") {
  const it = COPIES.get(src);
  return it && `${it.small} ${it.smallWidth}w, ${src} ${it.width}w`;
}

/** How wide a photo is drawn when it covers a frame that is `width` wide and has the
    shape `frame`. One that is wider than its frame is cut at the sides. */
export function covering(src: string, width: string, frame: number) {
  const it = COPIES.get(src);
  return it && `calc(${width} * ${Math.max(1, it.width / it.height / frame).toFixed(2)})`;
}
