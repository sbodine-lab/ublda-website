/* For graphics cards that can't draw a whole picture in one frame. Each picture
   is drawn a band at a time out of sight, while the page fades to the one
   before it. No frame takes long, so scrolling stays smooth, and the clouds,
   the light and the people go on moving over a building that stays sharp.
   Rain and snow need every frame, so sky/Falls.tsx lets them fall instead. */

const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;
// A picture drawn in a hurry fills only a corner of its texture.
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uBefore, uNow;
uniform vec2 uSize;
uniform float uCornerBefore, uCornerNow, uFade;
out vec4 color;
vec3 of(sampler2D it, float corner) { return texture(it, min(gl_FragCoord.xy * corner, uSize * corner - .5) / uSize).rgb; }
void main() {
  vec3 now = of(uNow, uCornerNow);
  color = vec4(uFade < 1. ? mix(of(uBefore, uCornerBefore), now, uFade) : now, 1.);
}`;

const MOST = 32;
/** Where the processor does the drawing, it gets a band this many milliseconds, so most of
    its time stays free. */
const GENTLE = { gap: 140, bands: 8 };
/** A card gets one every other frame at most and rests as long as the last one took. So
    a phone stays cool, and the page has the card to itself half of the time. */
const PACE = 30;
/** How much of the width a picture has while the camera moves, at first and at least. */
const HURRIED = [0.5, 0.35];

let weak = 0;
/** How many bands this device needed last, or 0 while whole pictures go well. A
    drawing on the next page starts where the one before it got to. */
export const bandsNeeded = () => weak;

/** Tells after a few pictures whether the card is too slow for whole ones. */
export function stopwatch(gl: WebGL2RenderingContext) {
  let sync: WebGLSync | null = null;
  let from = 0;
  let frames = 0;
  let quickest = Infinity;
  let left = 5;
  return {
    /** Call it right after a picture. */
    start() {
      if (sync || left <= 0) return;
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      from = performance.now();
      frames = 0;
    },
    /** Call it every frame. Answers how many bands to draw at once it knows that it has to be bands. */
    look() {
      if (!sync) return 0;
      frames++;
      if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return 0;
      gl.deleteSync(sync);
      sync = null;
      left--;
      // The first picture also waits for the card to prepare the drawing. A
      // screen that is on a low rate, as in a phone's low power mode, isn't slow.
      if (left < 4) quickest = Math.min(quickest, frames > 1 ? performance.now() - from : 0);
      // Far too slow is clear at once, before it holds the page up again.
      return (left > 0 && !(quickest > 100 && left < 4)) || quickest < 30 ? 0 : Math.min(MOST, Math.ceil(quickest / 10));
    },
  };
}

type Picture = { texture: WebGLTexture; frame: WebGLFramebuffer; corner: number };

/** `start` is how many bands to begin with. Without a graphics card it is "gently". */
export function inParts(gl: WebGL2RenderingContext, main: WebGLProgram, start: number | "gently") {
  const gentle = start === "gently";
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const part = gl.createShader(type)!;
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(program, part);
    gl.deleteShader(part);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  const at = Object.fromEntries(["uBefore", "uNow", "uSize", "uCornerBefore", "uCornerNow", "uFade"].map((name) => [name, gl.getUniformLocation(program, name)]));
  // The pictures that the drawings read never take the last two.
  const [BEFORE, NOW] = [14, 15];
  gl.uniform1i(at.uBefore, BEFORE);
  gl.uniform1i(at.uNow, NOW);
  gl.useProgram(main);

  let [wide, tall] = [0, 0];
  let before: Picture | undefined, now: Picture | undefined, next: Picture | undefined;
  const make = (): Picture => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0 + NOW);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, tall);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, frame, corner: 1 };
  };
  const clear = () => {
    for (const it of [before, now, next]) {
      if (!it) continue;
      gl.deleteTexture(it.texture);
      gl.deleteFramebuffer(it.frame);
    }
    before = now = next = undefined;
  };

  let bands = gentle ? GENTLE.bands : Math.max(2, Math.min(MOST, start));
  let least = 2; // Fewer than this were too slow a while ago.
  let trial: { bands: number; each: number } | undefined; // What it was before there were more.
  // How many pictures must go by before the number changes again, and how many the next time.
  let rest = 0, patience = 8;
  let row = -1; // Where the next band begins, or -1 between pictures.
  let last = 0, tick = 100; // The last frame, and the time between two when all is well.
  let drawn = 0; // When the last band was.
  let took = 0; // How long the card has been busy with it. Time in the background doesn't count.
  let asked = 0; // When that was last looked up.
  let banded = false; // Whether it was a band and not a whole small picture.
  let [busy, counted] = [0, 0]; // Its time with the bands since the last change, and how many those were.
  let late = 0;
  let hurried = HURRIED[0];
  let sync: WebGLSync | null = null;
  let waited = 0;

  /** Whether the card is done with the last band. The next one waits for that, so work
      never piles up and the page gets its turn. */
  const free = (time: number) => {
    if (!sync) return true;
    took += Math.min(500, time - asked);
    asked = time;
    if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) {
      if (++waited === 1) late++;
      return false;
    }
    gl.deleteSync(sync);
    sync = null;
    if (banded) [busy, counted] = [busy + took, counted + 1];
    return true;
  };
  const sent = (time: number, band: boolean) => {
    sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    waited = took = 0;
    drawn = asked = time;
    banded = band;
  };
  /** Suits the number of bands to how long each took in the last picture. */
  const adapt = () => {
    if (gentle) return;
    const each = busy / Math.max(1, counted), before = trial;
    busy = counted = 0;
    trial = undefined;
    weak = bands;
    if (before && before.each - each < 0.3 * before.each * (1 - before.bands / bands)) {
      // More of them didn't help, so it is the rest of the page that takes this long.
      bands = before.bands;
      rest = patience;
      patience = Math.min(200, patience * 2);
    } else if (rest > 0) rest--;
    else if (each > Math.max(26, tick * 1.5)) {
      if (bands === MOST) return;
      trial = { bands, each };
      least = bands + 1;
      bands = Math.min(MOST, Math.ceil(bands * 1.5));
    } else if (bands > least) bands = Math.max(least, Math.floor(bands * 0.85));
    else if (least > 2) {
      least = Math.max(2, Math.floor(least * 0.7));
      rest = patience;
      patience = Math.min(200, patience * 2);
    }
  };

  const show = (fade: number) => {
    gl.useProgram(program);
    gl.viewport(0, 0, wide, tall);
    const from = before ?? now!;
    for (const [unit, it] of [[BEFORE, from], [NOW, now!]] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, it.texture);
    }
    gl.uniform2f(at.uSize, wide, tall);
    gl.uniform1f(at.uCornerBefore, from.corner);
    gl.uniform1f(at.uCornerNow, now!.corner);
    gl.uniform1f(at.uFade, before ? fade : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(main);
  };
  const finish = () => {
    [before, now, next] = [now, next, before];
    row = -1;
  };
  const target = (corner: number) => {
    if (gl.canvas.width !== wide || gl.canvas.height !== tall) {
      clear();
      [wide, tall] = [gl.canvas.width, gl.canvas.height];
    }
    next ??= make();
    next.corner = corner;
    gl.bindFramebuffer(gl.FRAMEBUFFER, next.frame);
    gl.viewport(0, 0, Math.round(wide * corner), Math.round(tall * corner));
  };
  return {
    /** How much of the width a picture has while the camera moves. */
    get hurried() {
      return hurried;
    },
    /** Whether a picture has been begun and isn't whole yet. */
    get going() {
      return row >= 0;
    },
    /** Whether the page shows a picture of its own. */
    get shown() {
      return !!now;
    },
    /** Whether it gets by with the fewest bands and always has. */
    get easy() {
      return bands === 2 && least === 2 && !gentle;
    },
    /** Gives up the picture that was begun. */
    drop() {
      row = -1;
    },
    /** Starts a picture. Until it is whole nobody may change what it is drawn from. */
    begin(time: number) {
      row = 0;
      busy = counted = 0;
      this.more(time);
    },
    /** Draws the next band. Answers false on a device that takes far too long even so. */
    more(time: number) {
      if (last && time > last) tick = Math.max(6, Math.min(tick * 1.002, time - last));
      last = time;
      if (gentle && time - drawn < GENTLE.gap) return true;
      if (!free(time)) return busy + took < 15_000;
      if (!gentle && time - drawn < Math.max(PACE, 2 * took)) return true;
      target(1);
      const high = Math.ceil(tall / bands);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, row, wide, high);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      row += high;
      // The page has faded to the last picture when this one is whole.
      if (now) show(Math.min(1, row / tall));
      if (row >= tall) {
        finish();
        if (!before) show(1);
        adapt();
      }
      sent(time, true);
      return true;
    },
    /** Draws a whole picture at once with fewer dots, for a camera that moves. */
    hurry(time: number) {
      row = -1;
      if (!free(time)) return;
      if (late > 4) hurried = HURRIED[1];
      target(hurried);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      finish();
      show(1);
      sent(time, false);
    },
    /** With `well` the next drawing starts with whole pictures again. */
    close(well = false) {
      if (well) weak = 0;
      gl.deleteSync(sync);
      clear();
      gl.deleteProgram(program);
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    },
  };
}
