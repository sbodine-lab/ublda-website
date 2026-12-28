import type { Art, gallery } from "../art";
import type { Hour } from "./overhead";
import { keyOf, KINDS, kindFor, photoFor, PHOTOS } from "./photos.ts";
import { UPRIGHT } from "./upright.ts";

/** Numbers for the drawing, by the name of their uniform. A list is made of threes. */
export type Uniforms = Record<string, number | number[]>;

const CHANGE = 6; // Seconds for one photograph of clouds to give way to the next.

/** Looks after the clouds in one drawing. Only the photograph that the hour
    and the weather call for is loaded. glsl/sky.ts reads it, and the one
    before it while that fades. `named` says which copy of a file to load. */
export function plates(on: ReturnType<typeof gallery>, named = (file: string) => file) {
  const upright = matchMedia(UPRIGHT);
  // Its place in PHOTOS, its kind of sky and its file.
  type Plate = { photo: number; kind: number; file: string };
  let now: Plate | undefined;
  let was: Plate | undefined;
  let forming = 1;
  const pick = (hour: Hour, cover: number): Plate => {
    const photo = photoFor(hour, cover);
    return { photo, kind: kindFor(cover), file: named(PHOTOS[photo].file + (upright.matches ? "-portrait" : "")) };
  };
  const art = ({ file }: Plate): Art => ({ name: "uClouds", file });
  return {
    /** Sends for the first photograph and says where it has got to. */
    open: (hour: Hour, cover: number) => on.state(art(pick(hour, cover))),
    /** Moves the change to other clouds on by a step. Without step it is done
        at once. Answers with the uniforms that have to be set. */
    turn(hour: Hour, cover: number, step?: number): Uniforms | undefined {
      const next = pick(hour, cover);
      if (next.file !== now?.file) {
        // A change under way ends before the next one starts. Until the
        // photograph is here, and if it never comes, the one before it stays.
        if ((forming === 1 || step === undefined) && on.state(art(next)) === "here") {
          // The same clouds in another shape, after a screen has turned, are simply there.
          const before = now;
          was = step === undefined || now?.photo === next.photo ? undefined : now;
          now = next;
          forming = was ? 0 : 1;
          if (before && !was) on.forget(before.file);
          if (was) on.show({ ...art(was), name: "uCloudsWas" });
          on.show(art(now));
        } else if (forming === 1) return;
      } else if (forming === 1) return;
      forming = step === undefined ? 1 : Math.min(1, forming + step / CHANGE);
      if (was && forming === 1) {
        on.show({ ...art(now!), name: "uCloudsWas" });
        on.forget(was.file);
        was = undefined;
      }
      return {
        uForming: forming * forming * (3 - 2 * forming),
        uKey: keyOf(PHOTOS[now!.photo]),
        uKeyWas: keyOf(PHOTOS[(was ?? now)!.photo]),
        uAcross: now!.file.endsWith("-portrait") ? 72 : 120,
      };
    },
    /** Keeps the cloud cover to what the photograph in the sky can show. */
    within: (cover: number) => (now ? Math.min(KINDS[now.kind].to, Math.max(KINDS[now.kind].from, cover)) : cover),
    settled(hour: Hour, cover: number) {
      const next = pick(hour, cover);
      return next.file === now?.file || on.state(art(next)) === "missing";
    },
  };
}
