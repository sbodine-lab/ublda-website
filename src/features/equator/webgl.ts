import { useSyncExternalStore } from "react";
import { savingData } from "../../lib/network";

/** Marks the site for falls.css: this device has no graphics card, or a weak one. */
export const goPlain = () => void (document.documentElement.dataset.plain = "");

/** The WebGL of a live picture of Ross. `gently` is true where the processor has to draw it. */
export function drawingOn(canvas: HTMLCanvasElement) {
  const ask = (failIfMajorPerformanceCaveat: boolean) =>
    canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat });
  const card = ask(true), gl = card ?? ask(false);
  if (window.forStills) return { gl, gently: false };
  if (!card) goPlain();
  return { gl, gently: !card || byHand() };
}

let found: "nothing" | "card" | "processor" | undefined;
/** What this device draws 3D with. Most browsers refuse a processor when asked
    to, and the others give its name. */
const look = () => {
  if (found === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ask = (failIfMajorPerformanceCaveat: boolean) => canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat });
    const card = ask(true), gl = card ?? ask(false);
    const name = String(gl?.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
    found = !gl ? "nothing" : card && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name) ? "card" : "processor";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    if (found !== "card") goPlain();
  }
  return found;
};
/** No graphics card, so the processor does all the drawing. */
export const byHand = () => look() === "processor";
const never = () => () => {};
/** Whether this browser can draw in 3D, known before anything is on screen. */
export const useWebGL = () => useSyncExternalStore(never, () => look() !== "nothing", () => true);
/** Someone saving data gets the pictures, which are a tenth of the size. */
export const useSaver = () => useSyncExternalStore(never, savingData, () => false);

const taken = new WeakMap<HTMLCanvasElement, number[]>();
type Loss = { /** The canvas is empty now. */ lost: () => void; /** It can be drawn on again, from the start. */ found: () => void; /** It won't come back, or not for long. */ over: () => void };
/** Phones take a drawing away while its page is in the background and hand it
    back later. Three times in a minute means that the device can't do it. */
export function watchLoss(canvas: HTMLCanvasElement, { lost, found, over }: Loss) {
  let patience = 0;
  const wait = () => { patience = window.setTimeout(() => (document.hidden ? wait() : over()), 6000); };
  const drop = (event: Event) => {
    const now = performance.now();
    const times = [...(taken.get(canvas) ?? []).filter((then) => now - then < 60_000), now];
    taken.set(canvas, times);
    if (times.length > 2) return over();
    event.preventDefault(); // Without this the browser never hands it back.
    canvas.style.visibility = "hidden"; // An empty one can be white.
    lost();
    wait();
  };
  const back = () => { clearTimeout(patience); canvas.style.visibility = ""; found(); };
  canvas.addEventListener("webglcontextlost", drop);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    clearTimeout(patience);
    canvas.removeEventListener("webglcontextlost", drop);
    canvas.removeEventListener("webglcontextrestored", back);
  };
}
