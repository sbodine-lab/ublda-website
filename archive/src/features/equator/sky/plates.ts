import type { Art, gallery } from "../art";

/* The three pictures of clouds. Only the one that the weather calls for is
   loaded. glsl/sky.ts changes how it reads them at the same two places. */
const KINDS = [
  { file: "clouds-fair", from: 0, to: 0.499 },
  { file: "clouds-broken", from: 0.5, to: 0.82 },
  { file: "clouds-low", from: 0.821, to: 1 },
];
const CHANGE = 2.5; // Seconds for one kind to clear, and for the next to form.

const kindFor = (cover: number) => KINDS.find((kind) => cover <= kind.to) ?? KINDS[2];
const art = (kind: (typeof KINDS)[number]): Art => ({ name: "uClouds", file: kind.file, repeats: true });

/** Looks after the clouds in one drawing. */
export function plates(on: ReturnType<typeof gallery>) {
  let now: (typeof KINDS)[number] | undefined;
  let forming = 1;
  const swap = (kind: (typeof KINDS)[number]) => {
    now = kind;
    on.show(art(kind));
  };
  return {
    /** Sends for the first picture and says where it has got to. */
    open(cover: number) {
      const state = on.state(art(kindFor(cover)));
      if (state === "here") swap(kindFor(cover));
      return state;
    },
    /** When the weather asks for other clouds, those in the sky clear, the
        pictures change places and the new ones form. Without step, at once. */
    turn(cover: number, step?: number) {
      const next = kindFor(cover), before = forming, was = now;
      if (next !== now && on.state(art(next)) === "here") {
        forming = step === undefined ? 0 : Math.max(0, forming - step / CHANGE);
        if (!forming) swap(next);
      }
      if (next === now) forming = step === undefined ? 1 : Math.min(1, forming + step / CHANGE);
      return forming !== before || now !== was ? { forming } : undefined;
    },
    /** Keeps the cloud cover to what the picture in the sky can show. */
    within: (cover: number) => (now ? Math.min(now.to, Math.max(now.from, cover)) : cover),
    settled: (cover: number) => kindFor(cover) === now || on.state(art(kindFor(cover))) === "missing",
  };
}
