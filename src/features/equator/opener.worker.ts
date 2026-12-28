// Opens pictures and cuts strips from them, off the main thread. opener.ts asks for them.
import type { Ask } from "./opener";

const open = new Map<number, ImageBitmap>();

addEventListener("message", async ({ data: { call, picture, from, close, options } }: MessageEvent<Ask>) => {
  if (close) {
    open.get(picture)?.close();
    open.delete(picture);
    return;
  }
  try {
    if (from instanceof Blob) {
      const whole = await createImageBitmap(from, options);
      open.set(picture, whole);
      postMessage({ call, got: { width: whole.width, height: whole.height } });
    } else {
      const [left, top, wide, high] = from!;
      const strip = await createImageBitmap(open.get(picture)!, left, top, wide, high, options);
      postMessage({ call, got: strip }, { transfer: [strip] });
    }
  } catch {
    postMessage({ call });
  }
});
postMessage({}); // It is ready.
