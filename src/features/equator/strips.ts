const PIXELS = 1_000_000; // In one strip.

/** Browsers from before this can't be trusted to turn a picture upside down and
    leave its colors alone. */
export const modern = () => "popover" in HTMLElement.prototype;

/** Fills a texture with a picture, or with a part of it given as left, top,
    width and height. A grey one takes a quarter of the room. A whole photo at once holds the page up, often while
    someone scrolls, so it goes in as strips. Call `fill` once a frame.
    Firefox hands over nothing from a strip of a picture unless one of the two was turned upside
    down. So a picture that has to stay upright is opened `turned`, and each strip turns back. */
export function inStrips(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture,
  picture: ImageBitmap,
  { mips = false, grey = false, turned = false, part = [0, 0, picture.width, picture.height] }: { mips?: boolean; grey?: boolean; turned?: boolean; part?: number[] } = {},
) {
  const [left, top, wide, tall] = part;
  const rows = Math.max(1, Math.floor(PIXELS / wide));
  let done = 0;
  let strip: ImageBitmap | undefined;
  let failed = false;
  const bind = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };
  const cut = () => {
    const high = Math.min(rows, tall - done), from = top + done;
    createImageBitmap(picture, left, turned ? picture.height - from - high : from, wide, high, {
      premultiplyAlpha: "none",
      colorSpaceConversion: "none",
      ...(turned && { imageOrientation: "flipY" }),
    }).then((it) => (strip = it), () => (failed = true));
  };
  bind();
  gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(wide, tall))) + 1 : 1, grey ? gl.R8 : gl.RGBA8, wide, tall);
  cut();
  return {
    /** Hands over the next strip if it is ready. */
    fill(): "waiting" | "more" | "full" {
      if (failed) throw new Error("This picture can't be read.");
      if (!strip) return "waiting";
      bind();
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, done, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, strip);
      done += strip.height;
      strip.close();
      strip = undefined;
      if (done < tall) {
        cut();
        return "more";
      }
      if (mips) gl.generateMipmap(gl.TEXTURE_2D);
      return "full";
    },
  };
}
