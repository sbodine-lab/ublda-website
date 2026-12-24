import { breath, build, noCard, release } from "../webgl";
import { STRIDE, chair, stage, type Mesh } from "./chair";
import { DENVER, NARROW, WIDE } from "./seats";

/** Where the sun is. It is the only light with an edge to its shadows. */
const SUN = [-0.52, 0.76, -0.38];
const TURNS = 32;
/** Half the ground one picture of a shadow covers. */
const COVER = 1.5;
/** From here on the simpler chair is enough. */
const CLOSE = 9;

const PICTURE = `#version 300 es
layout(location = 0) in vec3 spot;
uniform vec3 light;
out vec2 there;
void main() {
  float a = float(gl_InstanceID) / ${TURNS}.0 * 6.2831853;
  vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * spot.xz - light.xz / light.y * spot.y;
  there = p / ${COVER};
  vec2 tile = vec2(gl_InstanceID % 8, gl_InstanceID / 8);
  gl_Position = vec4((tile + there * 0.5 + 0.5) / vec2(8.0, 4.0) * 2.0 - 1.0, 0.0, 1.0);
}`;
const FLAT = `#version 300 es
precision mediump float;
in vec2 there;
uniform vec4 add;
out vec4 color;
void main() {
  if (max(abs(there.x), abs(there.y)) > 0.99) discard;
  color = add;
}`;

/* Every chair arrives when the audience has grown out to where it stands. */
const ARRIVE = `
uniform mat4 view;
uniform float reach;
float arrive(float far) { return far < 0.0 ? 1.0 : clamp((reach - far) / (1.2 + reach * 0.1), 0.0, 1.0); }
`;
const SHADOW = `#version 300 es
layout(location = 0) in vec4 seat; // x, z, turn, how far out
${ARRIVE}
out vec2 at;
out float there;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float k = mod(floor(seat.z / 6.2831853 * ${TURNS}.0 + 0.5), ${TURNS}.0);
  at = (vec2(mod(k, 8.0), floor(k / 8.0)) + mix(vec2(0.02), vec2(0.98), corner)) / vec2(8.0, 4.0);
  there = arrive(seat.w);
  there *= there;
  vec2 p = seat.xy + (corner * 2.0 - 1.0) * ${COVER} * 0.96;
  gl_Position = there > 0.0 ? view * vec4(p.x, 0.0, p.y, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
/* The mark on the floor of a wheelchair space. */
const MARK = `#version 300 es
layout(location = 0) in vec4 seat;
layout(location = 1) in vec3 tone;
${ARRIVE}
out vec2 at;
out vec4 base;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1), q = (corner - 0.5) * 0.74;
  at = corner;
  base = vec4(tone, smoothstep(0.3, 1.0, arrive(seat.w)));
  q = mat2(cos(seat.z), sin(seat.z), -sin(seat.z), cos(seat.z)) * q + seat.xy;
  gl_Position = base.a > 0.0 ? view * vec4(q.x, 0.0, q.y, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const PAPER = `
uniform vec3 paper;
uniform vec2 haze, words; // where the distance and the question turn to paper
float clear() {
  return (1.0 - smoothstep(haze.x, haze.y, 1.0 / gl_FragCoord.w)) * (1.0 - smoothstep(words.x, words.y, gl_FragCoord.y));
}
`;
const SOFT = `#version 300 es
precision highp float;
uniform sampler2D shadows;
in vec2 at;
in float there;
${PAPER}
out vec4 color;
void main() {
  vec2 s = texture(shadows, at).rg * 1.0625;
  float dark = 1.0 - (1.0 - s.r * 0.3) * (1.0 - s.g * 0.62);
  float a = dark * there * clear();
  color = vec4(vec3(0.05, 0.17, 0.32) * a, a);
}`;
const PAINT = `#version 300 es
precision highp float;
uniform sampler2D symbol;
in vec2 at;
in vec4 base;
${PAPER}
out vec4 color;
void main() {
  vec4 s = texture(symbol, at);
  float a = s.a * base.a * clear();
  color = vec4(mix(base.rgb, vec3(1.0), s.r) * a, a);
}`;
const SOLID = `#version 300 es
layout(location = 0) in vec3 spot;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec2 made; // how open to the sky, and the material
layout(location = 3) in vec4 seat;
layout(location = 4) in vec3 tone;
${ARRIVE}
uniform float only; // 1 for the stage, which stands by itself
out vec3 n, p, base;
out vec2 kind;
void main() {
  float t = only > 0.0 ? 1.0 : arrive(seat.w), turn = only > 0.0 ? 0.0 : seat.z;
  // Set down from a little above.
  float e = 1.0 - pow(1.0 - t, 3.0);
  mat2 m = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec3 q = spot * smoothstep(0.0, 0.45, t);
  q.xz = m * q.xz;
  q.y += (1.0 - e) * 1.3;
  if (only < 1.0) q.xz += seat.xy;
  n = vec3(m * normal.xz, normal.y).xzy;
  p = q;
  base = tone;
  kind = made;
  gl_Position = t > 0.0 ? view * vec4(q, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const LIT = `#version 300 es
precision highp float;
in vec3 n, p, base;
in vec2 kind;
uniform vec3 eye, sun;
${PAPER}
out vec4 color;
void main() {
  vec3 m = normalize(n), v = normalize(eye - p);
  if (dot(m, v) < 0.0) m = -m;
  bool shell = kind.y < 0.5;
  vec3 c = shell ? base : kind.y < 1.5 ? vec3(0.62, 0.66, 0.7) : kind.y < 2.5 ? vec3(0.985, 0.985, 0.98) : vec3(0.07, 0.24, 0.39);
  float direct = clamp(dot(m, sun) * 0.85 + 0.15, 0.0, 1.0) * smoothstep(0.3, 0.9, kind.x);
  vec3 sky = mix(vec3(0.62, 0.6, 0.58), vec3(0.72, 0.77, 0.84), m.y * 0.5 + 0.5) * kind.x;
  vec3 light = c * (sky + vec3(0.56, 0.53, 0.48) * direct);
  float shine = pow(max(0.0, dot(m, normalize(v + sun))), shell ? 28.0 : 60.0);
  float edge = pow(1.0 - max(0.0, dot(m, v)), 4.0);
  light += (shine * (shell ? 0.2 : 0.35) + edge * 0.1) * kind.x;
  color = vec4(mix(paper, light, clear()), 1.0);
}`;

/** `open` is a space without a chair, for someone who brings their own. */
type Seat = { x: number; z: number; turn: number; far: number; red: boolean; open: boolean };

function layOut(small: boolean) {
  const { gap, rows } = small ? NARROW : WIDE;
  const seats: Seat[] = [];
  const noise = (a: number, b: number) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  rows.split("/").forEach((row, r) => {
    for (const run of row.split(" ").filter(Boolean)) {
      const [from, long] = run.split("+").map(parseFloat);
      for (let c = from; c < from + long; c++) {
        const x = (6 + (r % 2) * (gap / 2) + c * gap - DENVER[0]) / gap;
        const z = (6 + (r * gap * Math.sqrt(3)) / 2 - DENVER[1]) / gap;
        const far = Math.hypot(x, z);
        // Room for the stage in the middle.
        if (far < 1.32) continue;
        const red = run.endsWith("!");
        // Everyone faces Denver, some a little less exactly than others.
        const turn = Math.atan2(x, -z) + Math.PI + (noise(c, r) - 0.5) * 0.16;
        seats.push({ x, z, turn: (turn + Math.PI * 4) % (Math.PI * 2), far: red ? -1 : far + noise(r, c) * 1.6, red, open: noise(r + 5, c + 2) < 0.035 });
      }
    }
  });
  const spread = (k: "x" | "z") => [Math.min(...seats.map((s) => s[k])), Math.max(...seats.map((s) => s[k]))];
  return { seats: seats.sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z), x: spread("x"), z: spread("z"), noise };
}

/** A rounded square with the symbol of access in white. The strokes are
    Lucide's Accessibility icon. */
function wheelchair() {
  const size = 256, canvas = document.createElement("canvas"), c = canvas.getContext("2d")!;
  canvas.width = canvas.height = size;
  c.beginPath();
  c.roundRect(6, 6, size - 12, size - 12, 40);
  c.fill();
  c.translate(size * 0.17, size * 0.17);
  c.scale((size * 0.66) / 24, (size * 0.66) / 24);
  c.strokeStyle = c.fillStyle = "#fff";
  c.lineWidth = 2.1;
  c.lineCap = c.lineJoin = "round";
  c.stroke(new Path2D("M17 4a1 1 0 1 1-2 0a1 1 0 0 1 2 0M18 19l1-7-6 1M5 8l3-3 5.5 3-2.36 3.5M4.24 14.5a5 5 0 0 0 6.88 6M13.76 17.5a5 5 0 0 0-6.88-6"));
  return canvas;
}

const RED = [0.878, 0.212, 0.173];
const BLUES = [[0.16, 0.44, 0.75], [0.24, 0.55, 0.85], [0.11, 0.36, 0.65], [0.4, 0.67, 0.91], [0.07, 0.25, 0.44]];

export type Room = { width: number; height: number; /** The clear part below the question, from the top. */ from: number; to: number };
export type Seats = Awaited<ReturnType<typeof createSeats>>;

/** Sets the chairs out in small steps, so the page stays free to scroll. */
export async function createSeats(canvas: HTMLCanvasElement, small: boolean, gone = () => false, still = false) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power", preserveDrawingBuffer: still });
  if (!gl) throw noCard;
  const check = () => {
    if (gone()) release(gl);
    if (gone() || gl.isContextLost()) throw new Error("left");
  };
  const rest = async () => {
    gl.flush();
    await breath();
    check();
  };
  const { picture, soft, paint, solid } = await build(gl, { picture: [PICTURE, FLAT], soft: [SHADOW, SOFT], paint: [MARK, PAINT], solid: [SOLID, LIT] }, check);
  const spots = new Map<WebGLProgram, Record<string, WebGLUniformLocation | null>>();
  const at = (program: WebGLProgram, name: string) => {
    if (!spots.has(program)) spots.set(program, {});
    const known = spots.get(program)!;
    return (known[name] ??= gl.getUniformLocation(program, name));
  };

  const { seats: places, x, z, noise } = layOut(small);
  const seats = places.filter((s) => !s.open), spaces = places.filter((s) => s.open);
  const store = (data: Float32Array) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const listed = (all: Seat[]) => store(
    new Float32Array(
      all.flatMap(({ x, z, turn, far, red }, i) => {
        const pick = noise(i, 3), shade = 0.94 + noise(i, 9) * 0.12;
        const tone = red ? RED : BLUES[pick < 0.4 ? 0 : pick < 0.68 ? 1 : pick < 0.86 ? 2 : pick < 0.95 ? 3 : 4];
        return [x, z, turn, far, ...tone.map((v) => v * shade)];
      }),
    ),
  );
  await rest();
  const each = listed(seats), open = listed(spaces);
  const near = seats.findIndex((s) => Math.hypot(s.x, s.z) > CLOSE);
  const perSeat = (first: number, tone: boolean, from: number, list = each) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, list);
    for (const [place, size, offset] of tone ? [[first, 4, 0], [first + 1, 3, 16]] : [[first, 4, 0]]) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, 28, from * 28 + offset);
      gl.vertexAttribDivisor(place, 1);
    }
  };
  const shaped = ({ data, count }: Mesh, from = -1) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    store(data);
    for (const [place, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, STRIDE * 4, offset);
    }
    if (from >= 0) perSeat(3, true, from);
    return { array, count };
  };
  await rest();
  const fine = shaped(chair(true), 0);
  await rest();
  const plain = shaped(chair(false), near), middle = shaped(stage());
  const flat = gl.createVertexArray();
  gl.bindVertexArray(flat);
  perSeat(0, false, 0);
  const floor = gl.createVertexArray();
  gl.bindVertexArray(floor);
  perSeat(0, true, 0, open);

  // One chair's shadow from every side, added up from many points of the sun and
  // of the sky, so it is sharp at the feet and soft further out.
  const shadows = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadows);
  const tile = small ? 96 : 128;
  gl.texStorage2D(gl.TEXTURE_2D, 5, gl.RGBA8, tile * 8, tile * 4);
  const into = gl.createFramebuffer(), depth = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, into);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadows, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, tile * 8, tile * 4);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  gl.viewport(0, 0, tile * 8, tile * 4);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LESS);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.useProgram(picture);
  gl.bindVertexArray(fine.array);
  const points = 48;
  for (let i = 0; i < points * 2; i++) {
    const k = i % points, a = k * 2.399963, r = Math.sqrt((k + 0.5) / points);
    const sky = i >= points;
    const light = sky
      ? [Math.cos(a) * r, Math.sqrt(Math.max(0.03, 1 - r * r)), Math.sin(a) * r]
      : [SUN[0] + Math.cos(a) * r * 0.085, SUN[1], SUN[2] + Math.sin(a) * r * 0.085];
    gl.uniform3fv(at(picture, "light"), light);
    gl.uniform4f(at(picture, "add"), sky ? 0 : 5 / 255, sky ? 5 / 255 : 0, 0, 0);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, fine.count, TURNS);
    if (i % 6 === 5) await rest();
  }
  gl.deleteFramebuffer(into);
  gl.deleteRenderbuffer(depth);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  const symbol = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, symbol);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wheelchair());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const sharpen = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharpen) gl.texParameteri(gl.TEXTURE_2D, sharpen.TEXTURE_MAX_ANISOTROPY_EXT, 8);

  const PAPER = [0.9647, 0.9647, 0.9569];
  const LENS = Math.tan((26 * Math.PI) / 360);
  let room: Room = { width: 1, height: 1, from: 0, to: 1 };

  /** One view, from the class in Colorado (0) to the whole country (1). */
  const view = (progress: number) => {
    const { width, height, from, to } = room;
    const aspect = width / height;
    const clear = (to - from) / height;
    const t = progress * progress * (3 - 2 * progress);
    const rad = Math.PI / 180;
    // Far enough for the country to fit below the question.
    const steep = 58 * rad;
    const wide = (x[1] - x[0] + 2) / 2, deep = (z[1] - z[0] + 3) / 2;
    const end = Math.max(wide / (LENS * aspect * 0.95), (deep * Math.sin(steep)) / (LENS * clear * 1.02)) + deep * Math.cos(steep) * 0.4;
    const start = (small ? 7.4 : 7.2) * Math.max(1, 0.62 / clear) * (aspect < 1 ? 1.45 : 1);
    // Even steps in size, so it never seems to speed up.
    const far = start * Math.pow(end / start, t);
    const over = (far - start) / (end - start);
    const pitch = 15 * rad + (steep - 15 * rad) * Math.pow(t, 0.8);
    const turn = 26 * rad * (1 - t) * (1 - t);
    const focus = [((x[0] + x[1]) / 2) * over, 0.25 * (1 - over), ((z[0] + z[1]) / 2) * over + 0.2];
    const back = [Math.sin(-turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch)];
    const eye = focus.map((v, i) => v + back[i] * far);
    const right = [Math.cos(turn), 0, Math.sin(turn)];
    const up = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
    const n = far * 0.12, f = far * 3.2;
    const sx = 1 / (LENS * aspect), sy = 1 / LENS;
    // The middle of the clear part, as a shift of the picture.
    const shift = 1 - (from + to) / height;
    const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const [er, eu, eb] = [right, up, back].map((axis) => -dot(axis, eye));
    const sight = new Float32Array(16);
    const zz = (f + n) / (n - f), zw = (2 * f * n) / (n - f);
    for (let i = 0; i < 3; i++) sight.set([right[i] * sx, up[i] * sy - back[i] * shift, back[i] * zz, -back[i]], i * 4);
    sight.set([er * sx, eu * sy - eb * shift, eb * zz + zw, -eb], 12);

    const reach = far * LENS * Math.max(aspect, 0.8) * 1.16 * Math.min(1, progress * 9) + 0.4;
    const haze = [far * (1.35 + 0.4 * t), far * (2.5 + t)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const shared = (program: WebGLProgram) => {
      gl.useProgram(program);
      gl.uniformMatrix4fv(at(program, "view"), false, sight);
      gl.uniform1f(at(program, "reach"), reach);
      gl.uniform3fv(at(program, "paper"), PAPER);
      gl.uniform2fv(at(program, "haze"), haze);
      gl.uniform2fv(at(program, "words"), [canvas.height * (0.965 - from / height), canvas.height * (1.012 - from / height)]);
    };
    return [
      () => {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        shared(soft);
        gl.bindVertexArray(flat);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, seats.length);
      },
      () => {
        shared(paint);
        gl.uniform1i(at(paint, "symbol"), 1);
        gl.bindVertexArray(floor);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, spaces.length);
      },
      () => {
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        shared(solid);
        gl.uniform3fv(at(solid, "eye"), eye);
        gl.uniform3fv(at(solid, "sun"), SUN);
        gl.uniform1f(at(solid, "only"), 0);
        gl.bindVertexArray(fine.array);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, fine.count, near);
        gl.bindVertexArray(plain.array);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, plain.count, seats.length - near);
        gl.uniform1f(at(solid, "only"), 1);
        gl.bindVertexArray(middle.array);
        gl.drawArrays(gl.TRIANGLES, 0, middle.count);
      },
    ];
  };
  // Each part drawn once, unseen, so the first real view is not a slow one.
  for (const part of view(0.5)) {
    part();
    await rest();
  }

  return {
    resize(next: Room, ratio: number) {
      room = next;
      const w = Math.round(next.width * ratio), h = Math.round(next.height * ratio);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    },
    draw(progress: number) {
      for (const part of view(progress)) part();
    },
    lost: () => gl.isContextLost(),
    end: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
