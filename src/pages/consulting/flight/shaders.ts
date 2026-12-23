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
uniform vec2 banks[3]; // the middles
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
  for (int k = 0; k < 30; k++) {
    vec3 h = hash(ivec3(k, 9, 307));
    vec2 c = around(q.xz, banks[k < 14 ? 0 : k < 22 ? 1 : 2] + (h.xy - 0.5) * vec2(1.5, 0.95));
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

/** One view through the clouds, colour already multiplied by how solid it is. */
export const MARCH = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D clouds, detail;
uniform vec2 screen;
uniform vec3 eye, sun;
uniform mat3 look; // right, up, forward
uniform float lens, clock, reach;
uniform vec3 lit, shade, air;
uniform float haze, near;
uniform int steps;
out vec4 color;
const float SPAN = ${SPAN}.0, TOP = ${TOP};
const mat3 turn = mat3(0.8, 0.36, -0.48, -0.6, 0.48, -0.64, 0.0, 0.8, 0.6);
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - screen) / screen.y;
  vec3 ray = normalize(look * vec3(uv * lens, 1.0));
  float a = (0.02 - eye.y) / ray.y, b = (TOP - eye.y) / ray.y;
  float from = max(0.0, min(a, b)), to = min(reach, max(a, b));
  color = vec4(0.0);
  if (to <= from || (abs(ray.y) < 1e-4 && (eye.y > TOP || eye.y < 0.0))) return;
  float speck = grain(gl_FragCoord.xy + floor(clock * 60.0) * 5.588);
  float t = from + 0.01 * speck;
  float clear = 1.0;
  vec3 sum = vec3(0.0);
  float along = dot(ray, sun);
  // Edges glow when the sun is behind them.
  float rim = 0.92 + 0.2 * pow(max(0.0, along * 0.5 + 0.5), 5.0);
  for (int i = 0; i < steps; i++) {
    vec3 p = eye + ray * t;
    // Slow bends keep the repeats from lining up toward the horizon.
    vec2 off = vec2(sin(p.z * 0.31 + 1.3), sin(p.x * 0.27)) * 0.22;
    vec3 c = vec3((p.x + off.x) / SPAN, (p.z + off.y) / SPAN, p.y / TOP);
    vec4 v = textureLod(clouds, c, 0.0);
    float gap = v.a / 2.0;
    float fine = 0.008 + t * 0.0045;
    speck = fract(speck + 0.618034);
    float dt = max(fine, gap * 1.1) * (0.65 + 0.7 * speck);
    if (v.r > 0.2) {
      float d = v.r;
      // Finer billows and wisps, as fine as this distance can show.
      float fold = 0.0;
      if (d < 0.95 && t < 12.0) {
        vec3 n = textureLod(detail, p * 1.7 + vec3(0.0, -clock * 0.01, 0.0), 0.0).rgb - 0.42;
        n *= 1.0 - smoothstep(vec3(6.0, 4.5, 2.6), vec3(12.0, 9.0, 6.0), vec3(t));
        d -= dot(n, vec3(0.36, 0.3, 0.2));
        fold = dot(n, vec3(0.55, 0.45, 0.3));
        if (t < 4.5) {
          vec3 m = textureLod(detail, turn * p * 6.1 + n * 0.12 + vec3(clock * 0.012, 0.0, 0.0), 0.0).rgb - 0.42;
          float close = 1.0 - smoothstep(0.35, 1.4, t), by = 1.0 - smoothstep(2.0, 4.5, t);
          d -= dot(m, vec3(0.3, 0.2, 0.12)) * mix(0.3 * by, 1.0, close);
          fold += dot(m, vec3(0.2, 0.2, 0.15)) * by;
        }
      }
      d = smoothstep(0.42, 0.6, d);
      float pass = exp(-d * 22.0 * dt);
      float g2 = v.g * v.g, direct = g2 * g2 * 0.5 + v.g * 0.32 + sqrt(sqrt(v.g)) * 0.18;
      vec3 light = 1.0 - (1.0 - lit * direct * rim) * (1.0 - shade * min(1.0, 0.5 + 0.5 * v.b + 0.2 * (1.0 - smoothstep(0.1, 0.55, p.y))));
      // Creases keep a little of the light out, above the smooth bases.
      light *= 1.0 - (fold - 0.02) * 0.24 * smoothstep(0.12, 0.45, p.y);
      // Right in front of the camera a cloud is bright mist, however thick.
      light = mix(vec3(0.86, 0.905, 0.955), light, smoothstep(-0.12, 0.85, t));
      light = mix(air, light, exp(-t * t * haze / (t + 2.5)));
      // Clouds too far to have come into view yet are only air.
      float seen = 1.0 - smoothstep(near * 0.55, near, t);
      pass = mix(1.0, pass, seen);
      sum += clear * (1.0 - pass) * light;
      clear *= pass;
      if (clear < 0.012) { clear = 0.0; break; }
    }
    t += dt;
    if (t > to) break;
  }
  color = vec4(sum, 1.0 - clear);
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
    float inside = 1.0 - smoothstep(0.8, 1.0, uv.y);
    vec3 sky = texture(photo, vec2(clamp(uv.x, 0.002, 0.998), 1.0 - clamp(uv.y, 0.002, 0.998))).rgb;
    for (int i = 0; i < 2; i++) if (calm[i].z > 0.0) {
      float d = length((px - calm[i].xy) / calm[i].zw);
      sky = mix(sky, vec3(0.125, 0.404, 0.725), calming * (1.0 - smoothstep(0.42, 1.0, d)) * 0.9);
    }
    c = mix(c, mix(vec3(0.17, 0.44, 0.77), sky, inside), photographed);
  }
  if (grounded > 0.0) {
    float t = (floor_ - eye.y) / min(ray.y, -0.05);
    vec2 g = eye.xz + ray.xz * t;
    vec2 uv = (g - plot.xy) / plot.zw + 0.5;
    // Past the edge of the picture the town goes on, mirrored, under more haze.
    vec2 past = max(vec2(0.0), abs(uv - 0.5) - 0.5) * plot.zw;
    vec3 land = texture(ground, uv).rgb;
    // Shadows of the clouds overhead, thinned so Ross stays bright.
    float dark = 0.0;
    for (int i = 0; i < 4; i++) {
      float up = 0.25 + float(i) * 0.17;
      vec2 s = g + sun.xz / sun.y * (up - floor_);
      dark += smoothstep(0.42, 0.72, textureLod(clouds, vec3(s / ${SPAN}.0, up / ${TOP}), 0.0).r);
    }
    land *= mix(vec3(1.0), vec3(0.62, 0.68, 0.78), 1.0 - exp(-dark * 0.9));
    float far = 1.0 - exp(-max(0.0, t - 3.0) * 0.16 - length(past) * 0.35);
    c = mix(c, mix(land, air * vec3(0.9, 0.95, 1.0), far), grounded);
  }
  color = vec4(c, 1.0);
}`;

/** Lays the clouds, drawn smaller, over what is behind them. */
export const OVER = `#version 300 es
precision highp float;
uniform sampler2D drawn;
uniform vec2 screen;
uniform float strength;
out vec4 color;
void main() {
  // A soft curve through the neighbours hides the smaller size.
  vec2 size = vec2(textureSize(drawn, 0));
  vec2 p = gl_FragCoord.xy / screen * size - 0.5, f = fract(p), i = p - f;
  vec2 w0 = f * (f * (3.0 - f) - 3.0) + 1.0, w1 = f * f * (3.0 * f - 6.0) + 4.0, w3 = f * f * f, w2 = 6.0 - w0 - w1 - w3;
  vec2 a = w0 + w1, b = w2 + w3, u0 = (i - 0.5 + w1 / a) / size, u1 = (i + 1.5 + w3 / b) / size;
  a /= 6.0; b /= 6.0;
  vec4 c = (texture(drawn, vec2(u0.x, u0.y)) * a.x + texture(drawn, vec2(u1.x, u0.y)) * b.x) * a.y
         + (texture(drawn, vec2(u0.x, u1.y)) * a.x + texture(drawn, vec2(u1.x, u1.y)) * b.x) * b.y;
  color = c * strength;
}`;

/** In front of the clouds: the building, then the page's own paper. */
export const FRONT = `#version 300 es
precision highp float;
${VIEW}
uniform sampler2D building;
uniform vec4 frame;
uniform float tilt, built, drop_, grow, clock;
uniform vec3 paper, mist;
uniform float veil, misty;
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
  c = c * (1.0 - veil) + vec4(paper * veil, veil);
  // Too fine to see, it keeps smooth sky from showing bands.
  c.rgb += (grain(px + floor(clock * 24.0) * 3.7) - 0.5) / 170.0 * (1.0 - veil);
  color = c;
}`;
