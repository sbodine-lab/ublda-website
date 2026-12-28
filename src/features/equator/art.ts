/* Pictures the live drawings read, rendered in Blender: people, rooms and
   clouds. They are sent for once the still is up, and only by drawings that
   will really run. */

import { bring } from "../../lib/insist";
import { addressOf } from "./lighter";
import { inStrips } from "./strips";

export type Art = {
  /** The uniform that reads it. */
  name: string;
  /** Its file in public/film, without .avif. */
  file: string;
  /** Drawn smaller than it is, so it needs smaller copies of itself. */
  shrinks?: boolean;
  /** Goes on from its right edge to its left. */
  repeats?: boolean;
  /** Only grey, so it takes a quarter of the room. */
  grey?: boolean;
  /** Not needed at first, so the drawing doesn't wait for it. */
  late?: boolean;
};

// Browsers from before this can't be trusted to open a picture flipped and with
// its colors untouched, so they do it in WebGL, which holds the page up a little.
const modern = () => "popover" in HTMLElement.prototype;

async function open(file: string, gone: AbortSignal) {
  const address = await addressOf(file);
  if (!modern()) {
    const image = new Image();
    image.src = URL.createObjectURL(await bring(address, gone));
    await image.decode().finally(() => URL.revokeObjectURL(image.src));
    return image;
  }
  return createImageBitmap(await bring(address, gone), {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
}

type Arrival = { art: Art; picture: ImageBitmap | HTMLImageElement; texture?: WebGLTexture; strips?: ReturnType<typeof inStrips> };

/** Fetches pictures for one drawing and hands them to the graphics card one at
    a time, so no frame waits long. */
export function gallery(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const units: string[] = [];
  const arrived: Arrival[] = [];
  const asked = new Map<string, "coming" | "here" | "missing">();
  const hung = new Map<string, WebGLTexture>();
  const closed = new AbortController();

  /** Makes the texture. An older browser's picture goes in whole. */
  const start = ({ art: { shrinks, repeats, grey }, picture }: Arrival) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, shrinks ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (picture instanceof ImageBitmap) return { texture, strips: inStrips(gl, texture, picture, { mips: shrinks, grey }) };
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.R8 : gl.RGBA, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, picture);
    if (shrinks) gl.generateMipmap(gl.TEXTURE_2D);
    return { texture };
  };
  const hang = ({ art: { name, file }, picture, texture }: Arrival) => {
    if (picture instanceof ImageBitmap) picture.close();
    hung.set(file, texture!);
    asked.set(file, "here");
    if (!units.includes(name)) show({ name, file });
  };
  /** Puts a picture that is here into its uniform. */
  const show = ({ name, file }: Art) => {
    if (!units.includes(name)) units.push(name);
    const unit = units.indexOf(name);
    gl.activeTexture(gl.TEXTURE1 + unit);
    gl.bindTexture(gl.TEXTURE_2D, hung.get(file)!);
    gl.uniform1i(gl.getUniformLocation(program, name), unit + 1);
  };
  return {
    /** Where a picture has got to. The first call sends for it. */
    state(wanted: Art) {
      const art = { ...wanted }; // A phone may turn, and then ask for another file.
      if (!asked.has(art.file)) {
        asked.set(art.file, "coming");
        open(art.file, closed.signal).then(
          (picture) => {
            if (closed.signal.aborted) (picture as ImageBitmap).close?.();
            else arrived.push({ art, picture });
          },
          () => asked.set(art.file, "missing"),
        );
      }
      return asked.get(art.file)!;
    },
    /** Hands over a strip of a picture that has arrived. Call it once a frame.
        Answers whether that took up this frame. */
    receive() {
      const next = arrived[0];
      if (!next) return false;
      try {
        if (!next.texture) Object.assign(next, start(next));
        const got = next.strips?.fill() ?? "full";
        if (got !== "full") return got === "more";
        hang(next);
      } catch {
        gl.deleteTexture(next.texture ?? null);
        asked.set(next.art.file, "missing");
      }
      arrived.shift();
      return true;
    },
    show,
    /** Lets go of a picture that is no longer on show. Answers whether there was one. */
    forget(file: string) {
      const texture = hung.get(file);
      if (!texture) return false;
      gl.deleteTexture(texture);
      asked.delete(file);
      return hung.delete(file);
    },
    /** Lets pictures that couldn't be had be sent for again. */
    retry: () => asked.forEach((state, file) => state === "missing" && asked.delete(file)),
    close() {
      closed.abort();
      for (const { picture, texture } of arrived) {
        (picture as ImageBitmap).close?.();
        gl.deleteTexture(texture ?? null);
      }
      hung.forEach((texture) => gl.deleteTexture(texture));
    },
  };
}
