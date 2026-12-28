/* The live drawings read large pictures. Each has a light copy in
   public/film/light with fewer dots and about a third of the weight
   (scripts/images/light.py). They let slow lines, phones with little memory and
   plain screens have the same drawing, and have it sooner. */

import { PICTURES } from "../../lib/keepFiles.ts";
import { thinLine } from "../../lib/network.ts";

/** What is left of the width of the pictures in a light copy. */
export const LIGHT = {
  court: { wide: 0.625, upright: 0.8 },
  join: { wide: 0.8, upright: 0.8 },
  garden: { wide: 0.75, upright: 0.8 },
  end: { wide: 0.6, upright: 0.7 },
} as const;

let strained = false;
/** The graphics card ran out of room, so from now on it gets the light copies. */
export const strain = () => void (strained = true);

const kept = new Set<string>();
/** Looks up which pictures are still on the device from an earlier visit. */
export async function lookForKept() {
  try {
    for (const { url } of await (await caches.open(PICTURES)).keys()) kept.add(new URL(url).pathname);
  } catch {
    /* Browser storage is off. */
  }
}

/** Whether the light copies are the better choice. `share` is how much of the
    dots of the full pictures this screen shows, and `left` how many the copies
    have. `full` is one of the full pictures. */
export function lighter(share: number, left: number, full: string) {
  const { deviceMemory = 8 } = navigator as Navigator & { deviceMemory?: number };
  if (window.forStills) return false;
  if (strained || deviceMemory <= 2 || share <= left * 1.1) return true;
  return thinLine() && !kept.has(`/film/${full}.avif`);
}

let known: Promise<boolean> | undefined;
/** Whether this browser opens AVIF. iPhones that stopped at iOS 15 don't. */
const opensAvif = () =>
  (known ??= new Promise((answer) => {
    const image = new Image();
    image.onload = () => answer(image.width > 0);
    image.onerror = () => answer(false);
    image.src =
      "data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZgAAAOltZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAAQ0AAAAbAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGhpcHJwAAAASWlwY28AAAAUaXNwZQAAAAAAAAABAAAAAQAAAA5waXhpAAAAAAEIAAAADGF2MUOBABwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAI21kYXQSAAoHGAAG2AhoNTIOH/UVwAAsAICQNaKKXrg=";
  }));

/** The address of a picture in public/film. Browsers from before AVIF get the light copy as
    WebP. The version at its end lets the device keep the picture (keepFiles.ts). */
export async function addressOf(file: string) {
  const name = (await opensAvif()) ? `${file}.avif` : `light/${file.replace(/^light\//, "")}.webp`;
  return `/film/${name}?${__FILM__}`;
}
