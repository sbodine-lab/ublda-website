/* Opens pictures for the drawings. A large one takes a slow phone a quarter of a
   second, often while someone scrolls, so a worker does it. Where that can't be had
   the page does it itself. Safari's engine is one of those: strips from a worker
   reach WebGL empty there, without an error. */

type Part = [left: number, top: number, wide: number, high: number];
/** What the worker is asked: a picture to open, a part of one or to let go of it. */
export type Ask = { call?: number; picture: number; from?: Blob | Part; close?: true; options?: ImageBitmapOptions };
type Answer = { call?: number; got?: unknown };

export type Opened = {
  width: number;
  height: number;
  /** A part of it, upside down if `turned`. */
  cut: (part: Part, turned: boolean) => Promise<ImageBitmap>;
  close: () => void;
};

/** Whether this is Firefox. */
export const inFirefox = () => CSS.supports("-moz-appearance", "none");
const inChrome = () => "userAgentData" in navigator; // And in the many browsers built on it.

const PATIENCE = 3000; // For the worker's file to come, once a picture waits for it.

let worker: Worker | undefined;
let state: "coming" | "ready" | "broken" = "coming";
let patience: ReturnType<typeof setTimeout> | undefined;
let count = 0;
const waiting = new Map<number, (got?: unknown) => void>();

const giveUp = () => {
  state = "broken";
  worker?.terminate();
  worker = undefined;
  waiting.forEach((answer) => answer());
  waiting.clear();
};
function start() {
  if (worker || state === "broken" || !(inChrome() || inFirefox())) return;
  try {
    worker = new Worker(new URL("./opener.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = giveUp;
    worker.onmessage = ({ data: { call, got } }: MessageEvent<Answer>) => {
      state = "ready";
      if (!call) return;
      waiting.get(call)?.(got);
      waiting.delete(call);
    };
  } catch {
    giveUp();
  }
}
/** Answers with nothing if the worker can't do it. */
const ask = <T>(message: Ask) =>
  new Promise<T | undefined>((done) => {
    if (!worker) return done(undefined);
    if (state === "coming") patience ??= setTimeout(() => state === "coming" && giveUp(), PATIENCE);
    const call = ++count;
    waiting.set(call, done as (got?: unknown) => void);
    worker.postMessage({ ...message, call });
  });

/** Opens a picture that is on its way, upside down if `turned`. Its colors stay as they
    are in the file. */
export async function openPicture(coming: Promise<Blob>, turned = false): Promise<Opened> {
  start();
  const file = await coming;
  const how = (over: boolean): ImageBitmapOptions => ({ premultiplyAlpha: "none", colorSpaceConversion: "none", ...(over && { imageOrientation: "flipY" }) });
  const picture = ++count;
  let own: Promise<ImageBitmap> | undefined;
  const here = () => (own ??= createImageBitmap(file, how(turned)));
  const { width, height } = (await ask<{ width: number; height: number }>({ picture, from: file, options: how(turned) })) ?? (await here());
  return {
    width,
    height,
    cut: async (part, over) =>
      (!own && (await ask<ImageBitmap>({ picture, from: part, options: how(over) }))) || createImageBitmap(await here(), ...part, how(over)),
    close() {
      void own?.then((it) => it.close(), () => {});
      worker?.postMessage({ picture, close: true } satisfies Ask);
    },
  };
}
