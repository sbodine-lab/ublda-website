import { BEHIND, DETAIL, FRONT, LIGHT, MARCH, OVER, QUAD, SETTLE, SHAPE } from "./shaders";
import { breath, build, noCard, release } from "../webgl";
import { FLOOR, METRE, PAPER, ROSS, TOWER, opening, tilt, type Shot } from "./path";

/** A place on the screen in CSS pixels: left, top, width and height. */
export type Frame = [number, number, number, number];
export type Photograph = { sky: ImageBitmap; building: ImageBitmap; frame: Frame; calm: Frame[] };
type Placed = Pick<Photograph, "frame" | "calm">;
/** The picture of the ground, and the metres it covers from west, south, east and north. */
export type Ground = { picture: ImageBitmap; covers: [number, number, number, number] };

const SUN = (() => {
  const v = [-Math.cos(0.68), Math.sin(0.68), 0.1];
  const l = Math.hypot(...v);
  return v.map((x) => x / l) as [number, number, number];
})();

const AIR = [0.84, 0.905, 0.96];
const SAMPLERS = new Set(["shape", "clouds", "detail", "fresh", "place", "kept", "drawn", "photo", "building", "ground"]);
/** Where in its pixel each frame looks. Evenly spread, however few there have been. */
const NUDGES = Array.from({ length: 16 }, (_, i) => [0.7548777, 0.569840291].map((step) => ((0.5 + step * (i + 1)) % 1) - 0.5));
type Values = Record<string, number | readonly number[]>;

export type Flight = Awaited<ReturnType<typeof createFlight>>;

/** Works out the clouds and returns something that can draw them. It takes many
    small steps, so the page stays free to scroll meanwhile. */
export async function createFlight(canvas: HTMLCanvasElement, small: boolean, upright: boolean, gone: () => boolean) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
    failIfMajorPerformanceCaveat: !(window as { softClouds?: boolean }).softClouds,
  });
  if (!gl) throw noCard;
  const check = () => {
    if (gone()) release(gl);
    if (gone() || gl.isContextLost()) throw new Error("left");
  };

  const sources = { detail: DETAIL, shape: SHAPE, light: LIGHT, march: MARCH, settle: SETTLE, behind: BEHIND, over: OVER, front: FRONT };
  type Name = keyof typeof sources;
  const programs = await build(gl, Object.fromEntries(Object.entries(sources).map(([name, source]) => [name, [QUAD, source]])) as Record<Name, [string, string]>, check);
  const spots = new Map<string, WebGLUniformLocation | null>();

  const take = (name: Name, values: Values) => {
    gl.useProgram(programs[name]);
    for (const [key, value] of Object.entries(values)) {
      const id = `${name} ${key}`;
      if (!spots.has(id)) spots.set(id, gl.getUniformLocation(programs[name], key));
      const place = spots.get(id)!;
      if (typeof value === "number") {
        if (SAMPLERS.has(key) || key === "steps") gl.uniform1i(place, value);
        else gl.uniform1f(place, value);
      } else if (key === "banks") gl.uniform2fv(place, value);
      else if (value.length === 9) gl.uniformMatrix3fv(place, false, value);
      else if (key === "calm") gl.uniform4fv(place, value);
      else gl[`uniform${value.length as 2 | 3 | 4}fv`](place, value);
    }
  };
  const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(gl.createVertexArray());

  const volume = (unit: number, size: readonly number[], repeat: boolean) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_3D, texture);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, size[0], size[1], size[2]);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (!repeat) gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
    return texture;
  };
  const buffer = gl.createFramebuffer();
  const layers = async (name: Name, texture: WebGLTexture, size: readonly number[], values: Values, turn: number) => {
    for (let layer = 0; layer < size[2]; layer++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, layer);
      gl.viewport(0, 0, size[0], size[1]);
      take(name, { ...values, layer });
      fill();
      if (layer % turn === turn - 1) {
        gl.flush();
        await breath();
        check();
      }
    }
  };
  // East, south and up.
  const size = small ? [160, 160, 64] : [224, 224, 96];
  const detail = volume(1, [48, 48, 48], true);
  await layers("detail", detail, [48, 48, 48], { size: 48 }, 16);
  const shape = volume(0, size, false);
  await layers("shape", shape, size, { size, tower: TOWER, ...opening(upright) }, small ? 2 : 4);
  // The finished clouds take the third place, and the bare shape goes.
  const clouds = volume(2, size, false);
  await layers("light", clouds, size, { size, sun: SUN, shape: 0 }, small ? 2 : 4);
  gl.deleteTexture(shape);

  const picture = (unit: number, image: ImageBitmap, alpha: boolean, wrap: number = gl.CLAMP_TO_EDGE) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.deleteTexture(gl.getParameter(gl.TEXTURE_BINDING_2D));
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, alpha ? gl.RGBA : gl.RGB, alpha ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  };
  let photograph: Placed | undefined;
  let ground: Pick<Ground, "covers"> | undefined;

  // Clouds are drawn smaller than the screen. Where the card can keep fine
  // shades, each frame then refines the ones before it.
  const deep = !!(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
  const sheet = (unit: number) => {
    const texture = gl.createTexture();
    const size = [0, 0];
    const wrap = (width: number, height: number, single = false) => {
      size[0] = width;
      size[1] = height;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (!deep) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      else if (single) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, width, height, 0, gl.RED, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
    };
    return { unit, texture, size, wrap };
  };
  const fresh = sheet(3), place = sheet(7);
  let kept = sheet(8), older = sheet(9);
  const marching = gl.createFramebuffer(), settling = gl.createFramebuffer();
  let screen = [0, 0];
  let sharp = 1;
  let turn = 0;
  /** The camera of the last frame that was kept. */
  let was: { eye: number[]; look: number[]; lens: number } | undefined;

  return {
    /** The screen in CSS pixels, how finely to draw it and how finely the clouds.
        True when that emptied the canvas. */
    resize(width: number, height: number, ratio: number, cloudRatio: number) {
      sharp = ratio;
      const next = [Math.round(width * ratio), Math.round(height * ratio)];
      const cleared = next[0] !== screen[0] || next[1] !== screen[1];
      if (cleared) {
        [canvas.width, canvas.height] = screen = next;
      }
      const [w, h] = [Math.max(2, Math.round(width * cloudRatio)), Math.max(2, Math.round(height * cloudRatio))];
      if (w === fresh.size[0] && h === fresh.size[1]) return cleared;
      fresh.wrap(w, h);
      place.wrap(w, h, true);
      const fuller = deep ? Math.min(ratio / cloudRatio, 1.6) : 1;
      for (const one of [kept, older]) one.wrap(Math.round(w * fuller), Math.round(h * fuller));
      gl.bindFramebuffer(gl.FRAMEBUFFER, marching);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fresh.texture, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, place.texture, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no room to draw");
      was = undefined;
      return cleared;
    },
    photograph(given: Photograph) {
      picture(4, given.sky, false);
      picture(5, given.building, true);
      photograph = { frame: given.frame, calm: given.calm };
    },
    /** Where the photograph sits, after the window changes. */
    reframe(placed: Placed) {
      if (photograph) photograph = placed;
    },
    ground(given: Ground) {
      picture(6, given.picture, false, gl.MIRRORED_REPEAT);
      ground = { covers: given.covers };
    },
    hasGround: () => !!ground,
    draw(shot: Shot, clock: number) {
      const [width, height] = screen;
      const s = Math.sin(shot.pitch), c = Math.cos(shot.pitch);
      // Right, up and forward. The camera always faces north.
      const look = [1, 0, 0, 0, c, s, 0, s, -c];
      // A little wind moves the clouds, and nothing on the ground.
      const eye = [shot.eye[0] - Math.sin(clock * 0.045) * 0.07, shot.eye[1], shot.eye[2] + Math.sin(clock * 0.031) * 0.04];
      const view = { look, lens: shot.lens };
      // The photograph's place, measured up from the bottom left.
      const up = ([x, y, w, h]: Frame) => [x * sharp, height - (y + h) * sharp, w * sharp, h * sharp];
      const frame = photograph ? up(photograph.frame) : [0, 0, 1, 1];
      const turned = tilt(shot.pitch);

      const cloudy = shot.clouds > 0 && shot.page[3] < 1;
      if (cloudy) {
        turn = (turn + 1) % 1024;
        const nudge = deep ? NUDGES[turn % NUDGES.length] : [0, 0];
        gl.bindFramebuffer(gl.FRAMEBUFFER, marching);
        gl.viewport(0, 0, fresh.size[0], fresh.size[1]);
        gl.disable(gl.BLEND);
        take("march", {
          ...view, clouds: 2, detail: 1, screen: fresh.size, nudge, eye, sun: SUN, clock: clock % 600, turn: turn % 64, reach: Math.min(18, shot.near), near: shot.near,
          lit: [2.6, 2.54, 2.38], shade: (small ? [1.08, 1.36, 1.76] : [0.87, 1.13, 1.52]).map((x, i) => x * (1 - [0.38, 0.34, 0.26][i] * shot.deep)), air: AIR, glow: shot.glow, haze: 0.17 - 0.06 * shot.deep, mist: shot.mist, lumpy: shot.lumpy, torn: shot.torn,
          part: [...shot.part], steps: small ? 110 : 160,
        });
        fill();
        // A camera that has jumped sees nothing it saw before.
        const jumped = !was || Math.hypot(...eye.map((x, i) => x - was!.eye[i])) > 0.25;
        const camera = { eye, look, lens: shot.lens };
        const before = jumped ? camera : was!;
        [kept, older] = [older, kept];
        gl.bindFramebuffer(gl.FRAMEBUFFER, settling);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, kept.texture, 0);
        gl.viewport(0, 0, kept.size[0], kept.size[1]);
        take("settle", {
          ...view, fresh: fresh.unit, place: place.unit, kept: older.unit, screen: kept.size, nudge,
          eye, eyeWas: before.eye, lookWas: before.look, lensWas: before.lens, keeping: jumped || !deep ? 0 : 1,
        });
        fill();
        was = camera;
      } else was = undefined;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      const spot = ground && [
        ROSS.at[0] + ((ground.covers[0] + ground.covers[2]) / 2 - ROSS.middle[0]) * METRE,
        ROSS.at[1] - ((ground.covers[1] + ground.covers[3]) / 2 - ROSS.middle[1]) * METRE,
        (ground.covers[2] - ground.covers[0]) * METRE,
        (ground.covers[3] - ground.covers[1]) * METRE,
      ];
      const calm = photograph ? photograph.calm.flatMap((one) => {
        const [x, y, w, h] = up(one);
        return [x + w / 2, y + h / 2, w / 2, h / 2];
      }) : [];
      take("behind", {
        ...view, screen, eye: shot.eye, sun: SUN, photo: 4, ground: 6, clouds: 2, frame, tilt: turned, photographed: photograph ? shot.photo : 0,
        scale_: 1 + 0.35 * Math.min(1, turned), zenith: shot.zenith, high: [0.2, 0.47, 0.79], low: [0.85, 0.912, 0.962], air: AIR,
        grounded: spot ? shot.ground : 0, plot: spot ?? [0, 0, 1, 1], floor_: FLOOR,
        calm: [...calm, ...Array(8).fill(0)].slice(0, 8), calming: 1 - Math.min(1, turned / 0.2),
      });
      fill();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (cloudy) {
        take("over", { drawn: kept.unit, screen, strength: shot.clouds });
        fill();
      }
      // As the camera turns up, the top of the photograph draws in. It grows
      // enough that its sides stay past the edges of the screen.
      const grow = Math.max(1 + turned * 0.5, width / frame[2] / Math.max(0.4, Math.cos(turned) - shot.lens * Math.sin(turned)));
      take("front", {
        ...view, screen, building: 5, frame, tilt: turned, built: photograph ? shot.building : 0, drop_: shot.lens * (turned * 1.06 + shot.fall), grow,
        clock: clock % 60, paper: PAPER, mist: [0.9, 0.94, 0.975], misty: shot.fade * 0.7, page: shot.page, detail: 1, eye,
      });
      fill();
    },
    /** How long the card takes over one view, in milliseconds. Nothing waits for it. */
    async cost(shot: Shot) {
      const time = async (times: number) => {
        const from = performance.now();
        for (let i = 0; i < times; i++) this.draw(shot, i * 0.02);
        const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!;
        gl.flush();
        while (gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED) {
          await breath();
          check();
        }
        gl.deleteSync(done);
        return (performance.now() - from) / times;
      };
      // The first tells nothing. A card that has never drawn this gets ready for
      // it then, which can take longer than a slow card needs for a view.
      await time(1);
      const second = await time(1);
      return second > 60 ? second : await time(4);
    },
    lost: () => gl.isContextLost(),
    end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
