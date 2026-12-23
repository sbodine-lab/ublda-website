import { rossGround } from "../rossSceneRenderer";
import { SHAPES, type Drawn } from "./layout";

const VERTEX = `#version 300 es
uniform vec4 uPlace; // centre and half size, in clip space
uniform vec4 uPart;  // left, top, width and height in the picture
uniform float uFlip;
out vec2 vIn;
out vec2 vScreen;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vIn = vec2(corner.x * uFlip, -corner.y) * .5 + .5;
  vScreen = uPlace.xy + corner * uPlace.zw;
  gl_Position = vec4(vScreen, 0., 1.);
}`;

/* One cloud. Its edges stir slowly, distance turns it the colour of the air and
   it blurs into mist as the camera reaches it. */
const CLOUD = `#version 300 es
precision mediump float;
uniform sampler2D uClouds;
uniform vec4 uPart;
uniform vec3 uAir;
uniform vec4 uLook; // haze, strength, softness, phase
uniform float uTime;
in vec2 vIn;
in vec2 vScreen;
out vec4 colour;
void main() {
  float t = uTime * .22 + uLook.w;
  vec2 stir = vec2(sin(vIn.y * 11. + t) + .5 * sin(vIn.y * 23. - t * 1.4),
                   cos(vIn.x * 9. - t * 1.1) + .5 * cos(vIn.x * 21. + t)) * .0036;
  vec2 at = clamp(vIn + stir, .012, .988);
  vec4 c = texture(uClouds, uPart.xy + at * uPart.zw, uLook.z);
  c.rgb = mix(c.rgb * 1.06, uAir * c.a, uLook.x);
  colour = min(c, vec4(c.a)) * uLook.y;
}`;

/* Lit air between rows of cloud. */
const VEIL = `#version 300 es
precision mediump float;
uniform vec3 uAir;
uniform vec3 uVeil; // top, foot and strength
in vec2 vScreen;
out vec4 colour;
void main() { colour = vec4(uAir, 1.) * smoothstep(-uVeil.x, -uVeil.y, -vScreen.y) * uVeil.z; }`;

/* The mist the camera is in. Three depths of it stream outwards past the view,
   each fading in far away and out again as it goes by. */
const MIST = `#version 300 es
precision highp float;
uniform sampler2D uNoise;
uniform float uDense, uFlight, uTime, uAspect;
uniform vec2 uPaper; // where the page's own colour starts and is solid
in vec2 vScreen;
out vec4 colour;
void main() {
  vec2 p = vec2(vScreen.x * uAspect, vScreen.y);
  vec2 from = p - vec2(-.1, .3);
  from += (vec2(texture(uNoise, p * .11 + uTime * .003).r, texture(uNoise, p * .11 + .5).r) - .5) * .9;
  float n = 0., total = 0.;
  for (int i = 0; i < 3; i++) {
    float f = fract(uFlight + float(i) / 3.);
    float w = sin(f * 3.1416);
    float far = mix(2.1, .28, f);
    vec2 at = from * far * .17 + vec2(float(i) * .37, float(i) * .61 + uTime * .004);
    n += w * (texture(uNoise, at).r * .68 + texture(uNoise, at * 3.1).r * .32);
    total += w;
  }
  n /= total;
  float a = smoothstep(1.02 - uDense * 1.25, 1.42 - uDense * 1.05, n + uDense * .34);
  a = max(a * smoothstep(0., .12, uDense), smoothstep(.72, 1., uDense) * .6);
  vec3 lit = mix(vec3(.72, .81, .91), vec3(.965, .98, .995), smoothstep(.14, .68, n + (p.y - p.x * .25) * .12));
  colour = vec4(lit * a, a);
  float page = smoothstep(uPaper.x, uPaper.y, vScreen.y);
  vec3 paper = vec3(246., 246., 244.) / 255.;
  colour = vec4(mix(colour.rgb, paper, page), mix(colour.a, 1., page));
}`;

/** The shadow a cloud leaves on the ground. */
const SHADE = [0.05, 0.1, 0.16] as const;

/** Soft noise that repeats without a seam, made once on arrival. */
function noise(size = 256) {
  const out = new Uint8Array(size * size);
  const total = new Float32Array(size * size);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let strength = 0.5;
  for (let cells = 5; cells < 90; cells *= 2, strength *= 0.52) {
    const grid = Float32Array.from({ length: cells * cells }, next);
    for (let y = 0; y < size; y++) {
      const v = (y / size) * cells;
      const y0 = Math.floor(v);
      const fy = (v - y0) ** 2 * (3 - 2 * (v - y0));
      const top = y0 * cells;
      const low = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const u = (x / size) * cells;
        const x0 = Math.floor(u);
        const x1 = (x0 + 1) % cells;
        const fx = (u - x0) ** 2 * (3 - 2 * (u - x0));
        const a = grid[top + x0] + (grid[top + x1] - grid[top + x0]) * fx;
        const b = grid[low + x0] + (grid[low + x1] - grid[low + x0]) * fx;
        total[y * size + x] += (a + (b - a) * fy) * strength;
      }
    }
  }
  let least = Infinity;
  let most = -Infinity;
  for (const value of total) {
    least = Math.min(least, value);
    most = Math.max(most, value);
  }
  total.forEach((value, i) => (out[i] = ((value - least) / (most - least)) * 255));
  return out;
}

async function picture(name: string) {
  let problem: unknown;
  for (const type of ["avif", "webp"]) {
    const image = new Image();
    image.src = `/consulting/${name}.${type}`;
    try {
      await image.decode();
      return image;
    } catch (error) {
      problem = error;
    }
  }
  throw problem;
}

/** Ross seen from above, for the view back down. */
export type Ground = { name: string; part: readonly [number, number, number, number] };
type Frame = {
  ground?: { x: number; y: number; width: number; height: number };
  clouds: Drawn[]; mist: number; flight: number; time: number; air: readonly [number, number, number]; light: readonly [number, number, number]; paper: readonly [number, number] };

/** Draws clouds over whatever is behind the canvas. Fails without a graphics
    card, and then the still picture stays. */
export async function createClouds(canvas: HTMLCanvasElement, small: boolean, ground?: Ground) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) throw new Error("No graphics card");
  const [image, view] = await Promise.all([
    picture(small ? "clouds-1024" : "clouds-2048"),
    ground && picture(ground.name),
  ]);
  if (gl.isContextLost()) throw new Error("The drawing was dropped");

  const build = (fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "The clouds did not compile");
    const places: Record<string, WebGLUniformLocation | null> = {};
    return { program, at: (name: string) => (places[name] ??= gl.getUniformLocation(program, name)) };
  };
  const cloud = build(CLOUD);
  const veil = build(VEIL);
  const fog = build(MIST);
  gl.bindVertexArray(gl.createVertexArray());
  const ross = view && rossGround(gl, view, 2, ground!.part);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, noise());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.useProgram(cloud.program);
  gl.uniform1i(cloud.at("uClouds"), 0);
  gl.useProgram(fog.program);
  gl.uniform1i(fog.at("uNoise"), 1);
  for (const full of [veil, fog]) {
    gl.useProgram(full.program);
    gl.uniform4f(full.at("uPlace"), 0, 0, 1, 1);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  return {
    resize(scale: number) {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    },
    draw({ ground: below, clouds, mist, flight, time, air, light, paper }: Frame) {
      const aspect = canvas.width / canvas.height;
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (ross && below) ross.paint(time, below);
      gl.useProgram(veil.program);
      gl.uniform3f(veil.at("uAir"), ...light);
      gl.useProgram(cloud.program);
      gl.uniform1f(cloud.at("uTime"), time);
      let veiled = false;
      for (const item of clouds) {
        const isVeil = "veil" in item;
        if (isVeil !== veiled) gl.useProgram((isVeil ? veil : cloud).program);
        veiled = isVeil;
        if (isVeil) {
          gl.uniform3f(veil.at("uVeil"), ...item.veil, item.alpha);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          continue;
        }
        const { cloud: it, x, y, size, haze, alpha, soft, shade } = item;
        const [left, top, width, height] = SHAPES[it.shape];
        const wide = (size * width) / height / aspect;
        if (alpha < 0.004 || Math.abs(x / aspect) > 1 + wide || Math.abs(y) > 1 + size) continue;
        gl.uniform4f(cloud.at("uPlace"), x / aspect, y, wide, size);
        gl.uniform4f(cloud.at("uPart"), left / 2048, top / 1024, width / 2048, height / 1024);
        gl.uniform1f(cloud.at("uFlip"), it.flip ? -1 : 1);
        gl.uniform3f(cloud.at("uAir"), ...(shade ? SHADE : air));
        gl.uniform4f(cloud.at("uLook"), haze, alpha, soft, it.phase);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (mist < 0.004 && paper[0] <= -1) return;
      gl.useProgram(fog.program);
      gl.uniform1f(fog.at("uDense"), mist);
      gl.uniform1f(fog.at("uFlight"), flight);
      gl.uniform1f(fog.at("uTime"), time);
      gl.uniform1f(fog.at("uAspect"), aspect);
      gl.uniform2f(fog.at("uPaper"), ...paper);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    lost: () => gl.isContextLost(),
    end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
export type Clouds = Awaited<ReturnType<typeof createClouds>>;
