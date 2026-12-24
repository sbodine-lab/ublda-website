import { useSyncExternalStore } from "react";
import { savingData } from "../../lib/network";

let found: boolean | undefined;
const look = () => {
  if (found === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "low-power" });
    found = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return found;
};
const never = () => () => {};
/** Whether this browser can draw in 3D, known before anything is on screen. */
export const useWebGL = () => useSyncExternalStore(never, look, () => true);
/** Someone saving data gets the pictures, which are a tenth of the size. */
export const useSaver = () => useSyncExternalStore(never, savingData, () => false);
