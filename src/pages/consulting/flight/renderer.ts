import { BEHIND, DETAIL, FRONT, LIGHT, MARCH, OVER, QUAD, SHAPE } from "./shaders";
import { FLOOR, METRE, ROSS, TOWER, opening, tilt, type Shot } from "./path";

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

const SAMPLERS = new Set(["shape", "clouds", "detail", "drawn", "photo", "building", "ground"]);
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
  if (!gl) throw new Error("no graphics card");
  const breath = () => new Promise((next) => setTimeout(next));
  const check = () => {
    if (gone() || gl.isContextLost()) throw new Error("left");
  };

  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const sources = { detail: DETAIL, shape: SHAPE, light: LIGHT, march: MARCH, behind: BEHIND, over: OVER, front: FRONT };
  const programs = Object.fromEntries(
    Object.entries(sources).map(([name, source]) => {
      const program = gl.createProgram()!;
      for (const [type, text] of [[gl.VERTEX_SHADER, QUAD], [gl.FRAGMENT_SHADER, source]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, text);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      return [name, { program, at: new Map<string, WebGLUniformLocation | null>() }];
    }),
  ) as Record<keyof typeof sources, { program: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }>;
  for (const { program } of Object.values(programs)) {
    while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      await breath();
      check();
    }
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "shader");
  }

  const take = (name: keyof typeof sources, values: Values) => {
    const { program, at } = programs[name];
    gl.useProgram(program);
    for (const [key, value] of Object.entries(values)) {
      if (!at.has(key)) at.set(key, gl.getUniformLocation(program, key));
      const place = at.get(key)!;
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
  const layers = async (name: keyof typeof sources, texture: WebGLTexture, size: readonly number[], values: Values, turn: number) => {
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
  let ground: Ground | undefined;

  // Clouds are soft, so they are drawn smaller and laid over the rest.
  const drawn = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, drawn);
  let soft = [0, 0];
  let screen = [0, 0];
  let sharp = 1;

  return {
    /** The screen in CSS pixels, how finely to draw it and how finely the clouds. */
    resize(width: number, height: number, ratio: number, cloudRatio: number) {
      sharp = ratio;
      const next = [Math.round(width * ratio), Math.round(height * ratio)];
      if (next[0] !== screen[0] || next[1] !== screen[1]) {
        [canvas.width, canvas.height] = screen = next;
      }
      const small = [Math.max(2, Math.round(width * cloudRatio)), Math.max(2, Math.round(height * cloudRatio))];
      if (small[0] === soft[0] && small[1] === soft[1]) return;
      soft = small;
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, soft[0], soft[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
    },
    photograph(given: Photograph) {
      picture(4, given.sky, false);
      picture(5, given.building, true);
      photograph = given;
    },
    /** Where the photograph sits, after the window changes. */
    reframe(placed: Placed) {
      if (photograph) photograph = placed;
    },
    ground(given: Ground) {
      picture(6, given.picture, false, gl.MIRRORED_REPEAT);
      ground = given;
    },
    hasGround: () => !!ground,
    draw(shot: Shot, clock: number) {
      const [width, height] = screen;
      const s = Math.sin(shot.pitch), c = Math.cos(shot.pitch);
      // Right, up and forward. The camera always faces north.
      const look = [1, 0, 0, 0, c, s, 0, s, -c];
      // A little wind.
      const eye = [shot.eye[0] - Math.sin(clock * 0.045) * 0.07, shot.eye[1], shot.eye[2] + Math.sin(clock * 0.031) * 0.04];
      const view = { look, lens: shot.lens };
      // The photograph's place, measured up from the bottom left.
      const up = ([x, y, w, h]: Frame) => [x * sharp, height - (y + h) * sharp, w * sharp, h * sharp];
      const frame = photograph ? up(photograph.frame) : [0, 0, 1, 1];
      const turned = tilt(shot.pitch);

      if (shot.clouds > 0 && shot.veil < 0.995) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, drawn, 0);
        gl.viewport(0, 0, soft[0], soft[1]);
        gl.disable(gl.BLEND);
        take("march", {
          ...view, clouds: 2, detail: 1, screen: soft, eye, sun: SUN, clock: clock % 60, reach: Math.min(18, shot.near), near: shot.near,
          lit: [1, 0.98, 0.94], shade: [0.7, 0.815, 0.965], air: [0.84, 0.905, 0.96], haze: 0.17, steps: small ? 100 : 150,
        });
        fill();
      }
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
        ...view, screen, eye, sun: SUN, photo: 4, ground: 6, clouds: 2, frame, tilt: turned, photographed: photograph ? shot.photo : 0,
        scale_: 1 + 0.35 * Math.min(1, turned), zenith: shot.zenith, high: [0.2, 0.47, 0.79], low: [0.85, 0.912, 0.962], air: [0.84, 0.905, 0.96],
        grounded: spot ? shot.ground : 0, plot: spot ?? [0, 0, 1, 1], floor_: FLOOR,
        calm: [...calm, ...Array(8).fill(0)].slice(0, 8), calming: 1 - Math.min(1, turned / 0.2),
      });
      fill();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (shot.clouds > 0 && shot.veil < 0.995) {
        take("over", { drawn: 3, screen, strength: shot.clouds });
        fill();
      }
      take("front", {
        ...view, screen, building: 5, frame, tilt: turned, built: photograph ? shot.building : 0, drop_: shot.lens * (turned * 1.06 + shot.fall), grow: 1 + turned * 0.5,
        clock: clock % 60, paper: [0.965, 0.965, 0.957], mist: [0.9, 0.94, 0.975], misty: shot.mist * 0.7, veil: shot.veil,
      });
      fill();
    },
    /** Waits for the card to finish and says how long that took. */
    settle() {
      const from = performance.now();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      return performance.now() - from;
    },
    lost: () => gl.isContextLost(),
    end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
