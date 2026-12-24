import { FORK } from "./path";

/* The sky of the consulting pages. A field of cumulus is worked out once on the
   graphics card and kept as a small volume, with the light already in it. Each
   frame then only follows sight lines through that volume.

   One unit is about the height of a cloud. x runs east, y up and z south. */

/** The field repeats after this many units, and reaches this high. */
export const SPAN = 6;
export const TOP = 1.5;
/** The volume holds how deep each place lies in a cloud, up to half of this. */
const DEPTH = "0.26";

const HASH = `
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 hash(ivec3 p) { return vec3(pcg(uvec3(p + 4096)) >> 8u) / 16777216.0; }
`;

export const QUAD = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

/** Fine billows, for edges close to the camera. Tiles in every direction. */
export const DETAIL = `#version 300 es
precision highp float;
precision highp int;
uniform float layer, size;
out vec4 color;
${HASH}
float cells(vec3 p, int n) {
  p *= float(n);
  ivec3 i = ivec3(floor(p));
  vec3 f = fract(p);
  float near = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    ivec3 o = ivec3(x, y, z);
    vec3 d = vec3(o) + hash(((i + o) % n + n) % n) - f;
    near = min(near, dot(d, d));
  }
  return sqrt(near);
}
void main() {
  vec3 p = vec3(gl_FragCoord.xy, layer + 0.5) / size;
  color = vec4(cells(p, 4), cells(p, 8), cells(p + 0.37, 16), 1.0);
}`;

/** The shape of the clouds, and how far each empty place is from one. */
export const SHAPE = `#version 300 es
precision highp float;
precision highp int;
uniform vec3 size; // cells east, south and up
uniform vec2 tower;
uniform vec2 banks[4]; // the middles
uniform vec4 gap; // middle and half width
uniform float layer;
out vec4 color;
const float SPAN = ${SPAN}.0, TOP = ${TOP};
${HASH}
float value(vec3 p, int n) {
  ivec3 i = ivec3(floor(p));
  vec3 f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float s = 0.0;
  for (int k = 0; k < 8; k++) {
    ivec3 o = ivec3(k & 1, (k >> 1) & 1, k >> 2);
    ivec3 c = i + o;
    c.xz = ((c.xz % n) + n) % n;
    vec3 g = hash(c + 91) * 2.0 - 1.0, d = f - vec3(o);
    vec3 w = mix(1.0 - u, u, vec3(o));
    s += w.x * w.y * w.z * dot(g, d);
  }
  return s;
}
float billow(vec3 p, int n) {
  ivec3 i = ivec3(floor(p));
  vec3 f = fract(p);
  float near = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    ivec3 o = ivec3(x, y, z), c = i + o;
    c.xz = ((c.xz % n) + n) % n;
    vec3 d = vec3(o) + hash(c) - f;
    near = min(near, dot(d, d));
  }
  return 1.0 - sqrt(near);
}
float join(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k / 6.0;
}
/* Heaps of rounded masses on a common flat base. */
float heaps(vec3 p, int n, float big, float share, int seed) {
  float cell = SPAN / float(n);
  ivec2 at = ivec2(floor(p.xz / cell));
  float d = 9.0;
  for (int x = -1; x <= 1; x++) for (int z = -1; z <= 1; z++) {
    ivec2 g = at + ivec2(x, z), w = ((g % n) + n) % n;
    vec3 r = hash(ivec3(w, seed)), q = hash(ivec3(w, seed + 1));
    if (q.z > share) continue;
    float tall = big * (0.4 + 0.42 * r.z + 0.62 * pow(r.z, 9.0)), wide = big * mix(0.75, 1.15, q.y);
    vec2 mid = (vec2(g) + 0.5 + (r.xy - 0.5) * 0.8) * cell;
    vec2 lean = (hash(ivec3(w, seed + 2)).xy - 0.5) * 0.35 * big;
    float off = length(p.xz - mid) - wide * 1.25;
    if (off > 0.3) {
      d = min(d, off);
      continue;
    }
    for (int k = 0; k < 12; k++) {
      vec3 h = hash(ivec3(w, seed + 3 + k));
      float up = pow(float(k) / 11.0, 0.8);
      float a = q.x * 6.283 + float(k) * 2.4 + h.x * 0.9;
      float ring = mix(0.66, 0.1, up) * (0.5 + 0.7 * h.y) * wide;
      float rad = mix(0.36, 0.15, up) * (0.7 + 0.6 * h.z) * big;
      vec3 c = vec3(mid.x + cos(a) * ring + lean.x * up, 0.15 + (0.06 + up * 0.72) * tall, mid.y + sin(a) * ring * 0.85 + lean.y * up);
      d = join(d, length((p - c) * vec3(1.0, 1.1, 1.0)) - rad, 0.1);
    }
  }
  return d;
}
/* The way from a place to p, the short way round the repeat. */
vec2 around(vec2 p, vec2 from) { return mod(p - from + SPAN * 0.5, SPAN) - SPAN * 0.5; }
void main() {
  vec3 p = vec3(gl_FragCoord.x / size.x * SPAN, (layer + 0.5) / size.z * TOP, gl_FragCoord.y / size.y * SPAN);
  float height = p.y;
  // Slow bends, so no two heaps look made from the same parts.
  vec3 bend = vec3(value(p * 1.5 + vec3(0.0, 3.0, 0.0), 9), value(p * 1.5 + vec3(0.0, 9.0, 0.0), 9), value(p * 1.5 + vec3(0.0, 15.0, 0.0), 9));
  vec3 q = p + bend * vec3(0.4, 0.22, 0.4);
  float d = min(heaps(q, 4, 0.98, 0.84, 7), heaps(q, 8, 0.42, 0.66, 57));
  // The heap the camera climbs through, and the gap it looks down through.
  for (int k = 0; k < 8; k++) {
    vec3 h = hash(ivec3(k, 5, 211));
    float up = float(k) / 7.0, a = float(k) * 2.4;
    vec2 c = around(q.xz, tower + vec2(cos(a), sin(a)) * mix(0.34, 0.03, up) * (0.6 + 0.6 * h.x));
    d = join(d, length(vec3(c.x, q.y - 0.2 - up * 0.56, c.y)) - mix(0.34, 0.17, up) * (0.85 + 0.3 * h.y), 0.12);
  }
  // Wide banks around the gap.
  for (int k = 0; k < 40; k++) {
    vec3 h = hash(ivec3(k, 9, 307));
    vec2 c = around(q.xz, banks[k < 14 ? 0 : k < 22 ? 1 : k < 30 ? 2 : 3] + (h.xy - 0.5) * vec2(1.5, 0.95));
    d = join(d, length(vec3(c.x, (q.y - 0.32 - h.z * 0.12) * 1.25, c.y)) - 0.3 - h.z * 0.1, 0.12);
  }
  vec2 open = around(p.xz, gap.xy) / gap.zw;
  d = max(d, 0.42 * (1.0 - length(open + bend.xz * 0.35)));
  // The bends stretch space, so this is kept well under the true distance.
  float far = (d - 0.19) * 0.6;
  // Billows on billows. Crowns are carved deepest.
  vec3 b = p + bend * 0.25;
  float swell = billow(b * 2.5, 15) * 0.46 + billow(b * 5.5 + 3.1, 33) * 0.31 + billow(b * 12.0 + 7.7, 72) * 0.23;
  d -= (swell - 0.5) * mix(0.3, 0.52, smoothstep(0.1, 0.7, height));
  d += value(p * 3.0 + 40.0, 18) * 0.09;
  // Flat, slightly ragged bases.
  float base = 0.13 - p.y + value(p * 4.0 + 12.0, 24) * 0.11 + value(p * 9.0 + 5.0, 54) * 0.05;
  d = max(d, base);
  color = vec4(clamp(0.5 - d / ${DEPTH}, 0.0, 1.0), 0.0, 0.0, clamp(max(far, base - 0.12) * 2.0, 0.0, 1.0));
}`;

/** Light: how much sun and how much open sky reach each place. */
export const LIGHT = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D shape;
uniform vec3 size, sun;
uniform float layer;
out vec4 color;
const float SPAN = ${SPAN}.0, TOP = ${TOP};
float at(vec3 p) { return p.y > TOP ? 0.0 : smoothstep(0.42, 0.72, textureLod(shape, vec3(p.x / SPAN, p.z / SPAN, p.y / TOP), 0.0).r); }
void main() {
  vec3 p = vec3(gl_FragCoord.x / size.x * SPAN, (layer + 0.5) / size.z * TOP, gl_FragCoord.y / size.y * SPAN);
  float depth = 0.0, step_ = 0.02, t = 0.012;
  for (int i = 0; i < 24; i++) {
    depth += at(p + sun * t) * step_;
    t += step_;
    step_ *= 1.09;
  }
  float open = 0.0;
  for (int k = 0; k < 7; k++) {
    float a = float(k) * 1.0472;
    vec3 dir = k == 6 ? vec3(0.0, 1.0, 0.0) : normalize(vec3(cos(a), 0.75, sin(a)));
    float through = 0.0;
    for (int i = 0; i < 6; i++) through += at(p + dir * (0.05 + float(i) * 0.085)) * 0.085;
    open += exp(-through * 5.0);
  }
  vec4 own = texelFetch(shape, ivec3(gl_FragCoord.xy, layer), 0);
  color = vec4(own.r, exp(-depth * 3.0), open / 7.0, own.a);
}`;

/** One view through the clouds, colour already multiplied by how solid it is,
    and how far away they are. Each frame looks through slightly different
    points, and SETTLE puts them together. */
export const MARCH = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D clouds, detail;
uniform vec2 screen, nudge;
uniform vec3 eye, sun;
uniform mat3 look; // right, up, forward
uniform float lens, clock, turn, reach;
uniform vec3 lit, shade, air, glow;
uniform float haze, near, lumpy, torn;
uniform vec4 mist; // its level, how ragged that is, how thick it is and which side of the level it fills
uniform vec4 part; // the gap's middle, how wide it is and how far it has still to open
uniform int steps;
layout(location = 0) out vec4 color;
layout(location = 1) out vec4 place;
const float SPAN = ${SPAN}.0, TOP = ${TOP};
const mat3 twist = mat3(0.8, 0.36, -0.48, -0.6, 0.48, -0.64, 0.0, 0.8, 0.6);
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
/* Where a place is read in the field. */
vec3 spot(vec3 p) {
  // Clouds over a gap that is still closed are the ones from around it.
  vec2 g = p.xz - part.xy;
  p.xz += g * part.w * exp(-dot(g, g) / (part.z * part.z));
  // Slow bends keep the repeats from lining up toward the horizon.
  return vec3((p.x + sin(p.z * 0.31 + 1.3) * 0.22) / SPAN, (p.z + sin(p.x * 0.27) * 0.22) / SPAN, p.y / TOP);
}
void main() {
  vec2 uv = ((gl_FragCoord.xy + nudge) * 2.0 - screen) / screen.y;
  vec3 ray = normalize(look * vec3(uv * lens, 1.0));
  // The mist can fill what is above the clouds too.
  float roof = mist.z > 0.0 ? max(TOP, mist.w > 0.0 ? mist.x + mist.y : eye.y) : TOP;
  float low = mist.z > 0.0 && mist.w > 0.0 ? -0.6 : 0.02;
  float a = (low - eye.y) / ray.y, b = (roof - eye.y) / ray.y;
  float from = max(0.0, min(a, b)), to = min(reach, max(a, b));
  color = vec4(0.0);
  place = vec4(reach);
  if (to <= from || (abs(ray.y) < 1e-4 && (eye.y > roof || eye.y < low))) return;
  float speck = fract(grain(gl_FragCoord.xy) + turn * 0.618034);
  float t = from + 0.01 * speck;
  float clear = 1.0, far = 0.0;
  vec3 sum = vec3(0.0);
  float along = dot(ray, sun);
  // Edges glow when the sun is behind them.
  float rim = 0.92 + 0.25 * pow(max(0.0, along * 0.5 + 0.5), 5.0);
  for (int i = 0; i < steps; i++) {
    vec3 p = eye + ray * t;
    vec4 v = p.y < TOP ? textureLod(clouds, spot(p), 0.0) : vec4(0.0, 1.0, 1.0, min(1.0, (p.y - TOP) * 2.0 + 0.04));
    // Short looks at an edge, longer ones deep inside and where all is thin.
    v.a = max(v.a, -1.6 * p.y);
    float fine = (0.012 + t * 0.007) * (3.2 - 2.2 * smoothstep(0.0, 0.7, t)) * (2.2 - 1.2 * clear);
    float dt = max(fine, v.a * 0.55 / (1.0 + part.w));
    float body = 0.0;
    vec3 light = vec3(0.0);
    if (v.r > 0.2) {
      float d = v.r, high = smoothstep(0.12, 0.5, p.y);
      // Finer billows and wisps, as fine as this distance can show.
      float fold = 0.0;
      if (d < 0.98 && t < 14.0) {
        vec3 drift = vec3(0.0, -clock * 0.01, 0.0);
        vec3 n = textureLod(detail, p * 1.7 + drift, 0.0).rgb - 0.42;
        n *= 1.0 - smoothstep(vec3(7.0, 5.5, 3.6), vec3(14.0, 11.0, 7.5), vec3(t));
        // Rounded above, torn below.
        float round_ = dot(n, vec3(0.38, 0.32, 0.22));
        d -= mix(-round_ * 0.7, round_, high);
        fold = dot(n, vec3(0.5, 0.5, 0.4));
        if (t < 6.0) {
          vec3 m = textureLod(detail, twist * p * 5.3 + n * 0.16 + vec3(clock * 0.012, 0.0, 0.0), 0.0).rgb - 0.42;
          float by = 1.0 - smoothstep(3.0, 6.0, t);
          float small = dot(m, vec3(0.26, 0.2, 0.14)) * by;
          d -= mix(-small * 0.6, small, high) * mix(1.0, 0.75, smoothstep(0.6, 2.0, t));
          fold += dot(m, vec3(0.3, 0.3, 0.25)) * by;
          if (t < 2.6) {
            // And finer still up close, where the rest would look smooth.
            vec2 o = textureLod(detail, (twist * p).zxy * 13.0 + m * 0.3, 0.0).rg - 0.42;
            float close = 1.0 - smoothstep(1.3, 2.6, t);
            d -= dot(o, vec2(0.17, 0.12)) * close * mix(0.5, 1.0, high);
            fold += dot(o, vec2(0.45, 0.35)) * close;
          }
        }
      }
      body = smoothstep(0.42 - torn * 0.04, 0.58 + torn * 0.36, d) * (24.0 - torn * 8.0);
      if (body > 0.0) {
        // The field knows how much sun gets this far. One look toward it adds the small shadows.
        vec3 q = p + sun * (0.045 + t * 0.004);
        float block = textureLod(clouds, spot(q), 0.0).r - (textureLod(detail, q * 1.7, 0.0).r - 0.42) * 0.36;
        float sunny = v.g * exp(-smoothstep(0.44, 0.75, block) * 0.9);
        float direct = sunny * 0.62 + sqrt(sunny) * 0.26 + sqrt(sqrt(sunny)) * 0.12;
        float open = v.b * (0.62 + 0.38 * smoothstep(0.05, 0.6, p.y));
        light = 1.0 - exp(-(lit * direct * rim + shade * (0.62 + 0.18 * open + 0.2 * torn)) * (1.0 + 0.12 * torn - fold * (0.3 + 0.7 * torn) * high));
        // Clouds too far to have come into view yet are only air.
        body *= 1.0 - smoothstep(near * 0.55, near, t);
      }
    }
    float thick = 0.0;
    vec3 inside = glow;
    float uneven = 0.0;
    if (t < 1.4) {
      // Uneven, so there is something to see going by in the thick of it.
      vec2 lumps = textureLod(detail, twist * p * 1.9, 0.0).rg - 0.42;
      uneven = lumps.x + lumps.y * 0.6;
      inside *= 1.0 - lumpy * (uneven * 0.42 - ray.y * 0.08);
    }
    float under = mist.w * (mist.x - p.y);
    if (mist.z > 0.0 && under > -mist.y * 0.7) {
      vec2 n = textureLod(detail, p * 0.42 + vec3(clock * 0.004, 0.0, 0.0), 0.0).rg;
      float ragged = n.x + n.y * 0.6 - 0.62 + uneven * 0.3;
      thick = mist.z * smoothstep(0.0, mist.y, under - ragged * mist.y * 1.2) * smoothstep(-0.6, 0.15, p.y);
      dt = min(dt, 0.09 + t * 0.2);
    }
    // Whatever is right in front of the camera is thin, so there is always something to see.
    float nearby = 0.1 + 0.9 * smoothstep(0.0, 0.75, t);
    body *= nearby;
    thick *= nearby;
    dt *= 0.6 + 0.8 * speck;
    speck = fract(speck + 0.618034);
    if (body + thick > 0.0) {
      float pass = exp(-(body + thick) * dt);
      vec3 c = mix(light, inside, thick / (body + thick));
      // Right in front of the camera a cloud is bright mist, however thick.
      c = mix(inside, c, smoothstep(-0.1, 0.8, t));
      c = mix(air, c, exp(-t * t * haze / (t + 2.5)));
      float adds = clear * (1.0 - pass);
      sum += adds * c;
      far += adds * t;
      clear *= pass;
      if (clear < 0.02) { clear = 0.0; break; }
    }
    t += dt;
    if (t > to) break;
  }
  float solid = 1.0 - clear;
  color = vec4(sum, solid);
  if (solid > 0.02) place = vec4(far / solid);
}`;

/** Puts the frames together. What was drawn before is moved to where the camera
    now sees it and refined a little by each new frame, so clouds are finer than
    any one of them and never flicker. */
export const SETTLE = `#version 300 es
precision highp float;
uniform sampler2D fresh, place, kept;
uniform vec2 screen, nudge;
uniform mat3 look, lookWas;
uniform vec3 eye, eyeWas;
uniform float lens, lensWas, keeping;
out vec4 color;
vec4 sharp(sampler2D map, vec2 uv) {
  // A curve that keeps edges, in five looks.
  vec2 size = vec2(textureSize(map, 0)), p = uv * size, c = floor(p - 0.5) + 0.5, f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (1.5 * f - 2.5), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (0.5 * f - 0.5);
  vec2 w = w1 + w2, u0 = (c - 1.0) / size, u1 = (c + w2 / w) / size, u2 = (c + 2.0) / size;
  vec4 s = texture(map, vec2(u1.x, u0.y)) * w.x * w0.y + texture(map, vec2(u0.x, u1.y)) * w0.x * w.y + texture(map, u1) * w.x * w.y
         + texture(map, vec2(u2.x, u1.y)) * w3.x * w.y + texture(map, vec2(u1.x, u2.y)) * w.x * w3.y;
  return s / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y);
}
void main() {
  ivec2 size = textureSize(fresh, 0);
  vec2 s = gl_FragCoord.xy / screen * vec2(size) - nudge;
  ivec2 i = ivec2(floor(s));
  vec4 now = vec4(0.0), mean = vec4(0.0), spread = vec4(0.0);
  float all = 0.0, best = 0.0, far = 0.0;
  for (int k = 0; k < 9; k++) {
    ivec2 at = i + ivec2(k % 3, k / 3) - 1, q = clamp(at, ivec2(0), size - 1);
    vec4 c = texelFetch(fresh, q, 0);
    vec2 d = vec2(at) + 0.5 - s;
    float w = exp(-2.3 * dot(d, d));
    now += c * w;
    far += texelFetch(place, q, 0).r * w;
    all += w;
    best = max(best, w);
    mean += c;
    spread += c * c;
  }
  now /= all;
  far /= all;
  color = now;
  if (keeping == 0.0) return;
  vec3 ray = normalize(look * vec3((gl_FragCoord.xy * 2.0 - screen) / screen.y * lens, 1.0));
  vec3 back = (eye + ray * far - eyeWas) * lookWas;
  vec2 was = (back.xy / back.z / lensWas * screen.y / screen + 1.0) * 0.5;
  if (back.z <= 0.0 || was != clamp(was, 0.0, 1.0)) return;
  mean /= 9.0;
  spread = sqrt(max(vec4(0.0), spread / 9.0 - mean * mean)) * 1.3 + 0.004;
  // What no longer fits is drawn in toward the mean, so its color never parts from its thickness.
  vec4 off = sharp(kept, was) - mean, over = abs(off) / spread;
  vec4 old = mean + off / max(1.0, max(max(over.r, over.g), max(over.b, over.a)));
  // Nor does a darker cloud that has gone by leave its edge on the ones behind.
  old.rgb = max(old.rgb, old.a * mean.rgb / max(mean.a, 0.01) * 0.94);
  float moved = length((was - gl_FragCoord.xy / screen) * screen);
  color = mix(old, now, best * (mix(0.1, 0.24, min(1.0, moved / 24.0)) + 0.4 * smoothstep(20.0, 90.0, moved)));
  // The curve can overshoot, which would draw a line along an edge.
  color.a = clamp(color.a, 0.0, 1.0);
  color.rgb = clamp(color.rgb, 0.0, color.a);
}`;

const VIEW = `
uniform vec2 screen;
uniform mat3 look;
uniform float lens;
vec3 sight(vec2 px) { return look * vec3((px * 2.0 - screen) / screen.y * lens, 1.0); }
`;

/** What is behind the clouds: the photograph's sky, clear air or the ground. */
export const BEHIND = `#version 300 es
precision highp float;
precision highp sampler3D;
${VIEW}
uniform sampler2D photo, ground;
uniform sampler3D clouds;
uniform vec4 frame; // where the photograph sits on the screen
uniform float tilt, photographed, scale_, zenith;
uniform vec3 eye, sun, high, low, air;
uniform float grounded;
uniform vec4 calm[2];
uniform float calming;
uniform vec4 plot; // the picture's middle and size on the ground
uniform float floor_;
out vec4 color;
// In a straight line, as the page's own gradients go.
float evenly(float from, float to, float x) { return clamp((x - from) / (to - from), 0.0, 1.0); }
void main() {
  vec2 px = gl_FragCoord.xy;
  vec3 ray = normalize(sight(px));
  vec3 c = mix(low, high, smoothstep(-0.05, zenith, ray.y));
  if (photographed > 0.0) {
    // The camera turns inside the photograph, as if it stood where it was taken.
    vec2 v = (px * 2.0 - screen) / screen.y * lens;
    float cs = cos(tilt), sn = sin(tilt), z = cs - v.y * sn;
    vec2 w = vec2(v.x, v.y * cs + sn) / max(z, 0.2);
    vec2 at = (w / lens * screen.y + screen) * 0.5;
    vec2 uv = (at - frame.xy) / frame.zw;
    uv = (uv - vec2(0.46, 0.78)) / scale_ + vec2(0.46, 0.78);
    // Its top turns to plain blue as more than it has comes into view.
    float inside = 1.0 - smoothstep(0.8, 1.0, uv.y) * smoothstep(0.0, 0.1, tilt);
    vec3 sky = texture(photo, vec2(clamp(uv.x, 0.002, 0.998), 1.0 - clamp(uv.y, 0.002, 0.998))).rgb;
    for (int i = 0; i < 2; i++) if (calm[i].z > 0.0) {
      float d = length((px - calm[i].xy) / calm[i].zw);
      sky = mix(sky, vec3(0.125, 0.404, 0.725), calming * mix(0.9, 0.65, evenly(0.43, 0.68, d)) * (1.0 - evenly(0.68, 1.0, d)));
    }
    c = mix(c, mix(vec3(0.17, 0.44, 0.77), sky, inside), photographed);
  }
  if (grounded > 0.0) {
    float t = (floor_ - eye.y) / min(ray.y, -0.05);
    vec2 g = eye.xz + ray.xz * t;
    vec2 uv = (g - plot.xy) / plot.zw + 0.5;
    // Past the edge of the picture the town goes on, mirrored, under more haze.
    // Low cloud lies over the one street that would show it.
    vec2 past = max(vec2(0.0), abs(uv - 0.5) - 0.5) * plot.zw, fork = g - vec2(${FORK.map((x) => x.toFixed(3))});
    vec3 land = texture(ground, uv).rgb;
    // Shadows of the clouds overhead, thinned so Ross stays bright.
    float dark = 0.0;
    for (int i = 0; i < 4; i++) {
      float up = 0.25 + float(i) * 0.17;
      vec2 s = g + sun.xz / sun.y * (up - floor_);
      dark += smoothstep(0.42, 0.72, textureLod(clouds, vec3(s / ${SPAN}.0, up / ${TOP}), 0.0).r);
    }
    land *= mix(vec3(1.0), vec3(0.62, 0.68, 0.78), 1.0 - exp(-dark * 0.9));
    // East of the picture that would be Ross again, so it closes in sooner there.
    float again = max(0.0, uv.x - 1.0) * plot.z;
    float far = 1.0 - exp(-max(0.0, t - 3.0) * 0.16 - length(past) * 1.4 - again * again * 10.0 - 2.6 * exp(-dot(fork, fork) * 7.0));
    c = mix(c, mix(land, air * vec3(1.03, 1.01, 1.0), far), grounded);
  }
  color = vec4(c, 1.0);
}`;

/** Lays the clouds over what is behind them. */
export const OVER = `#version 300 es
precision highp float;
uniform sampler2D drawn;
uniform vec2 screen;
uniform float strength;
out vec4 color;
void main() { color = max(vec4(0.0), texture(drawn, gl_FragCoord.xy / screen)) * strength; }`;

/** In front of the clouds: the building, then the page's own paper. */
export const FRONT = `#version 300 es
precision highp float;
precision highp sampler3D;
${VIEW}
uniform sampler2D building;
uniform sampler3D detail;
uniform vec4 frame;
uniform float tilt, built, drop_, grow, clock;
uniform vec3 paper, mist, eye;
uniform float misty;
uniform vec4 page; // where the paper's edge is up the screen, how soft it is, which side it fills and how much of the rest
out vec4 color;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 px = gl_FragCoord.xy;
  vec4 c = vec4(0.0);
  if (built > 0.0) {
    vec2 v = (px * 2.0 - screen) / screen.y * lens;
    float cs = cos(tilt), sn = sin(tilt), z = cs - v.y * sn;
    vec2 w = vec2(v.x, v.y * cs + sn) / max(z, 0.2);
    w = (w - vec2(0.0, -lens)) / grow + vec2(0.0, -lens + drop_);
    vec2 uv = ((w / lens * screen.y + screen) * 0.5 - frame.xy) / frame.zw;
    // Read everywhere and then cut off, or a line shows along the picture's edge.
    vec4 b = texture(building, vec2(uv.x, 1.0 - uv.y)) * built;
    if (uv == clamp(uv, 0.0, 1.0)) c = vec4(mix(b.rgb, mist * b.a, misty), b.a);
  }
  // The paper ends in mist, which hangs a little way in front of the camera.
  float up = page.z * (page.x - px.y / screen.y);
  float veil = page.w;
  if (up > -page.y * 1.6) {
    vec3 q = eye * 0.3 + normalize(sight(px)) * 0.32;
    float ragged = texture(detail, q).r * 0.6 + texture(detail, q * 2.3).g * 0.4 - 0.5;
    veil = max(veil, smoothstep(-page.y, page.y, up - ragged * page.y * 1.5));
  }
  c = c * (1.0 - veil) + vec4(paper * veil, veil);
  // Too fine to see, it keeps smooth sky from showing bands.
  c.rgb += (grain(px + floor(clock * 24.0) * 3.7) - 0.5) / 170.0 * (1.0 - veil);
  color = c;
}`;
