/* Pictures the live drawings read, rendered in Blender: people, rooms and
   clouds. They are sent for once the still is up, and only by drawings that
   will really run. */

export type Art = {
  /** The uniform that reads it. */
  name: string;
  /** Its file in public/film, without .avif. */
  file: string;
  /** Drawn smaller than it is, so it needs smaller copies of itself. */
  shrinks?: boolean;
  /** Goes on from its right edge to its left. */
  repeats?: boolean;
};

// Browsers from before this can't be trusted to open a picture flipped and with
// its colors untouched, so they do it in WebGL, which holds the page up a little.
const modern = () => "popover" in HTMLElement.prototype;

async function open(file: string) {
  const address = `/film/${file}.avif`;
  if (!modern()) {
    const image = new Image();
    image.src = address;
    await image.decode();
    return image;
  }
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(address);
  return createImageBitmap(await answer.blob(), {
    imageOrientation: "flipY",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
}

/** Whether the visitor would rather not download what they can do without. */
export function sparing() {
  const line = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!line && (!!line.saveData || /2g/.test(line.effectiveType ?? ""));
}

/** Fetches pictures for one drawing and hands them to the graphics card one at
    a time, so no frame waits long. */
export function gallery(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const units: string[] = [];
  const arrived: [Art, ImageBitmap | HTMLImageElement][] = [];
  const asked = new Map<string, "coming" | "here" | "missing">();
  const hung = new Map<string, WebGLTexture>();
  let closed = false;

  const hang = ([{ name, file, shrinks, repeats }, picture]: (typeof arrived)[number]) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, picture instanceof HTMLImageElement);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    if (shrinks) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, shrinks ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (picture instanceof ImageBitmap) picture.close();
    hung.set(file, texture);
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
        open(art.file).then(
          (picture) => {
            if (closed) (picture as ImageBitmap).close?.();
            else arrived.push([art, picture]);
          },
          () => asked.set(art.file, "missing"),
        );
      }
      return asked.get(art.file)!;
    },
    /** Hands over one picture that has arrived. Call it once a frame. */
    receive() {
      const next = arrived.shift();
      if (next) hang(next);
      return !!next;
    },
    show,
    close() {
      closed = true;
      for (const [, picture] of arrived) (picture as ImageBitmap).close?.();
      hung.forEach((texture) => gl.deleteTexture(texture));
    },
  };
}
