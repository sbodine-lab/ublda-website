/* A corner of the Ross School of Business, drawn live in the browser at night
   or by day. The parts follow photographs of the building: ribbed terracotta
   walls, windows behind terracotta blades, a long glass box on top, tall glass
   slots, a sandstone base, a glass canopy and a glass entrance.
   Nothing is loaded. Each pixel follows a ray through a dozen boxes and works
   out the material it meets. One unit is a metre: x runs along the street, y
   up and z into the building, with the corner of the walls at zero. */

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime;
uniform bool uUpright;
flat out vec3 eye, ahead, right, up;
flat out vec3 frame;                       // where the picture is centred, and its size
flat out vec4 touch;                       // where the pointer falls on the street wall and the end wall
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  float s = uTime * .05, yaw = .72;
  eye = vec3(-17. + .5 * sin(s * 1.3), 3.2 + .12 * sin(s * .9), -23.);
  ahead = vec3(sin(yaw), 0., cos(yaw));
  right = vec3(ahead.z, 0., -ahead.x);
  up = vec3(0., 1., 0.);
  // Framed for the clear part of the hero: the right half, or the top on upright screens.
  float size = uUpright ? max(uRes.x * .98, uRes.y * .441) : max(uRes.y, uRes.x * .4286);
  frame = vec3(uUpright ? vec2(.5 * uRes.x, uRes.y - size * .59) : vec2(.785, .5) * uRes, size);
  vec2 q = (uPointer * uRes - frame.xy) / frame.z;
  vec3 d = ahead * .95 + right * q.x + up * (q.y + .255);
  vec3 street = eye - d * (eye.z / d.z), end = eye - d * (eye.x / d.x);
  touch = vec4(1e4);
  if (d.z > .05 && street.x > 0.) touch.xy = street.xy;
  else if (d.x > .05 && end.z > 0.) touch.zw = end.zy;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uTouch, uDay;         // uDay: 0 at night, 1 by day
uniform int uSamples;
uniform bool uUpright;
flat in vec3 eye, ahead, right, up;
flat in vec3 frame;
flat in vec4 touch;
out vec4 color;

const vec3 WARM = vec3(1., .53, .17), TERRACOTTA = vec3(.41, .098, .040), STONE = vec3(.50, .35, .22);
const vec3 SUN = vec3(-.3, .516, -.802);
const vec3 LAMP[4] = vec3[](vec3(-8.4, 3.1, 1.5), vec3(1.5, 3.1, -8.2), vec3(12.5, 3.1, -8.2), vec3(23.5, 3.1, -8.2));

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// Lines of a given width, repeated along x.
float lines(float x, float each, float wide, float blur) {
  float away = abs(fract(x / each - .5) - .5) * each;
  return 1. - smoothstep(wide * .5 - blur, wide * .5 + blur, away);
}

// ---------------------------------------------------------------- sky

vec3 sky(vec3 d, bool far) {               // far adds stars, trees and distant windows
  float h = clamp(d.y, 0., 1.), side = .5 + .5 * d.x / max(length(d.xz), 1e-3);
  vec3 dusk = mix(vec3(.055, .17, .20), vec3(.45, .216, .108), side * side * side), haze = vec3(.56, .76, .90);
  vec3 night = mix(dusk, vec3(.010, .046, .090), smoothstep(0., .30, h));
  night = mix(night, vec3(.004, .013, .038), smoothstep(.16, .7, h));
  vec3 day = mix(haze, vec3(.05, .23, .62), smoothstep(-.08, .50, h));

  vec2 p = d.xz / (.16 + max(d.y, 0.)) * vec2(.55, 1.1) + vec2(uTime * .012, 0.);
  float n = .52 * noise(p) + .27 * noise(p * 2.1 + 7.) + .14 * noise(p * 4.3 + 3.) + .07 * noise(p * 8.7);
  float cloud = smoothstep(.46, .84, n) * smoothstep(.02, .22, d.y);
  if (far && uDay < .5) {
    vec2 g = d.xz / (.25 + d.y) * 46., id = floor(g), f = fract(g) - .3 - .4 * vec2(hash(id + 1.), hash(id + 2.));
    float star = step(.955, hash(id)) * smoothstep(.11, .02, length(f * vec2(1., (.25 + d.y) * 1.2)));
    float twinkle = .75 + .25 * sin(uTime * (1. + 2. * hash(id + 9.)) + 40. * hash(id));
    night += star * (.35 + .65 * hash(id + 4.)) * twinkle * smoothstep(.12, .5, h) * (1. - cloud) * .55;
  }
  night += mix(vec3(.030, .055, .070), vec3(.065, .055, .055), side * side) * cloud;
  day = mix(day, vec3(1.10, 1.09, 1.07) * (.84 + .25 * n), cloud * .92);
  vec3 c = mix(night, day, uDay);

  if (far && d.y < .1) {
    float a = atan(d.x, d.z);
    float top = .030 + .022 * noise(vec2(a * 11., 1.)) + .022 * noise(vec2(a * 46., 2.)) + .012 * noise(vec2(a * 150., 3.));
    vec3 leaves = mix(vec3(.030, .062, .024), vec3(.080, .125, .045), noise(vec2(a * 60., d.y * 70.)));
    vec3 trees = mix(mix(vec3(.006, .022, .030), leaves, uDay), mix(dusk, haze, uDay), .16);
    float block = floor(a * 17.), roof = .012 + .030 * hash(block + 3.);
    vec2 w = vec2(a * 260., d.y * 260.);
    float window = step(.80, hash(floor(w))) * step(abs(fract(w.x) - .5), .26) * step(abs(fract(w.y) - .5), .24);
    vec3 house = mix(vec3(.010, .024, .034), mix(vec3(.40, .24, .17), haze, .35), uDay) * (.8 + .4 * hash(block));
    house = mix(house, WARM, window * (1. - uDay) * .55);
    trees = mix(trees, house, step(.45, hash(block)) * smoothstep(.001, -.001, d.y - roof));
    c = mix(c, trees, smoothstep(.004, -.004, d.y - top));
  }
  return c;
}

// ---------------------------------------------------------------- shape of the building

const int GROUND = 0, PLINTH = 1, BASE = 2, MAIN = 3, GLASS_BOX = 4, TOWER = 5, WING = 6;
const int BAY = 7, CORNER = 8, SLOT = 9, ENTRANCE = 10, CANOPY = 11;
struct Hit { float t; vec3 n; int id; };

void box(vec3 o, vec3 inv, vec3 lo, vec3 hi, int id, inout Hit hit) {
  vec3 a = (lo - o) * inv, b = (hi - o) * inv, m = min(a, b), M = max(a, b);
  float near = max(max(m.x, m.y), m.z), far = min(min(M.x, M.y), M.z);
  if (near < far && near > 0. && near < hit.t) hit = Hit(near, -sign(inv) * step(m.yzx, m.xyz) * step(m.zxy, m.xyz), id);
}
Hit scene(vec3 o, vec3 d, bool canopy) {
  Hit hit = Hit(1e5, vec3(0.), -1), any = hit;
  vec3 inv = 1. / d;
  if (d.y < 0.) hit = Hit((-1.2 - o.y) * inv.y, vec3(0., 1., 0.), GROUND);
  box(o, inv, vec3(-6.6, -2., -5.1), vec3(74.1, 28.7, 60.1), 0, any);
  if (any.id < 0 && o.x < -7.) return hit;                       // the ray passes the building by

  box(o, inv, vec3(-6.5, -2., -5.), vec3(74., 0., 60.), PLINTH, hit);
  box(o, inv, vec3(0.), vec3(70., 10.9, 28.), BASE, hit);
  box(o, inv, vec3(2., 10.9, 3.8), vec3(70., 24.4, 25.), MAIN, hit);
  box(o, inv, vec3(2., 10.9, 6.9), vec3(11., 26.4, 25.), MAIN, hit);
  box(o, inv, vec3(-.9, 17.4, 1.5), vec3(56., 25., 6.9), GLASS_BOX, hit);
  box(o, inv, vec3(61., 0., -1.2), vec3(70., 28.6, 23.), TOWER, hit);
  box(o, inv, vec3(4., 0., 28.), vec3(40., 17., 58.), WING, hit);
  box(o, inv, vec3(.3, 18.8, 14.), vec3(2.2, 24.6, 20.), BAY, hit);
  box(o, inv, vec3(-.8, 6.2, -.8), vec3(2.9, 10.1, 2.9), CORNER, hit);
  box(o, inv, vec3(-4.4, 0., 17.), vec3(.5, 10.6, 24.), ENTRANCE, hit);
  if (canopy) {
    box(o, inv, vec3(-3.6, 4.79, -3.4), vec3(12.6, 4.93, -3.28), CANOPY, hit);
    box(o, inv, vec3(-3.6, 4.79, -3.4), vec3(-3.48, 4.93, 16.8), CANOPY, hit);
  }

  float t = -o.z * inv.z, slot = floor((o.x + d.x * t - 13.) / 6.4);
  if (t > 0. && d.z > 0. && slot >= 0. && slot < 7.) {
    float x = 14.6 + slot * 6.4;
    box(o, inv, vec3(x, 1.2, -.6), vec3(x + 2.3, 10.2, 0.), SLOT, hit);
  }
  t = (4.85 - o.y) * inv.y;                                      // blades and beams of the canopy
  vec2 p = (o + d * t).xz;
  if (canopy && t > 0. && t < hit.t && p.x > -3.6 && p.x < 12.6 && p.y > -3.4 && p.y < 16.8) {
    vec2 q = p.y < 0. ? p : p.yx;
    if (fract(q.y / .62) < .34 || abs(fract(q.x / 2.7) - .5) < .045) hit = Hit(t, vec3(0., -sign(d.y), 0.), CANOPY);
  }
  return hit;
}

// ---------------------------------------------------------------- light

float sunlight(vec3 p, vec3 n) {
  if (uDay < .01 || dot(n, SUN) <= 0.) return 0.;
  if (scene(p + n * .03, SUN, false).id >= 0) return 0.;
  // The canopy's glass blades shade softly, and so do the trees across the street.
  vec2 roof = p.xz + SUN.xz / SUN.y * (4.86 - p.y), e = smoothstep(vec2(-3.7, -3.5), vec2(-3.3, -3.1), roof);
  float canopy = p.y < 4.7 ? e.x * e.y * smoothstep(12.7, 12.3, roof.x) * smoothstep(16.9, 16.5, roof.y) : 0.;
  vec2 q = p.xz - SUN.xz / SUN.y * p.y + .22 * vec2(sin(uTime * .7), cos(uTime * .53));
  float edge = 3.2 * noise(q * .55) + 1.1 * noise(q * 1.5 + 5.) - 2.;
  float trees = max(smoothstep(7.8, 5.6, length(q - vec2(-9., -15.)) + edge), smoothstep(7.2, 5.0, length(q - vec2(11., -11.)) + edge));
  return (1. - .42 * canopy) * (1. - .66 * trees);
}
// Everything that reaches a surface: sky, sun, street lamps, lights at the foot of the walls and lit rooms.
vec3 light(vec3 p, vec3 n, float sun) {
  float open = .55 + .45 * n.y, corner = 1.;
  vec3 night = mix(vec3(.022, .060, .098), vec3(.050, .115, .170), open) * (.75 + .25 * clamp(p.y / 20., 0., 1.));
  float lamps = 0.;
  for (int i = 0; i < 4; i++) { vec3 q = p + n - LAMP[i]; lamps += 1. / (1.2 + dot(q, q) * .16); }
  night += vec3(1., .66, .34) * lamps * .42;
  if (abs(n.y) < .5 && p.y > 0.) {
    float along = abs(n.x) > .5 ? p.z : p.x, upper = step(10.85, p.y), y = p.y - upper * 10.9;
    float away = 3.2 - abs(fract(along / 6.4 - .11) - .5) * 6.4, wide = .45 + y * .20;
    night += WARM * exp(-away * away / (wide * wide) - y * .20) * mix(1.05, .55, upper);
    if (upper > .5 && p.y < 17.4 && p.z > 3. && abs(n.x) < .5) corner = 1. - .62 * smoothstep(12.5, 17.4, p.y);
  } else if (n.y > .5 && p.y < 1.) {
    float away = length(max(max(-p.xz, p.xz - vec2(70., 28.)), 0.)), cafe = smoothstep(17., 9., p.x + max(p.z, 0.));
    corner = 1. - .55 * exp(-away * .45);
    night += WARM * exp(-away * .22) * (.10 + .50 * cafe) * (p.y > -.5 ? 1. : .5);
  }
  if (uDay < .01) return night * corner;
  float clouds = mix(.42, 1., smoothstep(.62, .40, noise((p.xz + p.y * .5) * .045 + vec2(uTime * .06, 0.))));
  vec3 day = vec3(.30, .42, .58) * open * corner + vec3(.20, .13, .09) * exp(-max(p.y, 0.) * .10) * (1. - open);
  return mix(night * corner, day + vec3(2.15, 1.82, 1.45) * max(dot(n, SUN), 0.) * sun * clouds, uDay);
}

// ---------------------------------------------------------------- materials
// Walls are worked out flat: x along the wall, y up, z into the building.

struct Wall { vec3 p, d, world, n; mat3 turn; float sun, pixel; bool end; };

// A lit office behind the glass, traced as a plain box. Rooms dim and brighten slowly.
vec3 room(vec3 q, vec3 d, float base, float top, float wide, float deep, float seed) {
  float k = floor(q.x / wide), j = base + seed, use = hash(vec2(k * 1.7, j));
  use = (.55 + .6 * hash(vec2(k, j + 1.))) * mix(.16, 1., smoothstep(.10, .26, noise(vec2(k * 3.7 + j, uTime * .045)) * .7 + use * .45));
  float back = deep / d.z, level = (d.y > 0. ? top - q.y : base - q.y) / d.y, side = ((d.x > 0. ? k + 1. : k) * wide - q.x) / d.x;
  float t = min(back, min(level, side));
  vec3 h = q + d * t, c = mix(vec3(1., .40, .085), vec3(1., .53, .18), hash(vec2(k + 9., j))) * use * mix(.92, .34, uDay);
  float strip = abs(fract(h.x / (wide * .5)) - .5) * wide * .5, fade = exp(-h.z * .2), v = (h.y - base) / (top - base);
  if (t == level) {
    if (d.y <= 0.) return c * .20;
    float lamp = (1. - smoothstep(.07, .10, strip)) * step(.4, h.z) * step(h.z, deep - .5);
    return c * (.36 + .30 * exp(-strip * 2.)) * (.6 + .4 * fade) + lamp * use * vec3(2.6, 2., 1.25) * mix(1., .5, uDay);
  }
  if (t == side) return c * mix(.18, .60, v) * (.7 + .3 * fade);
  return c * mix(.18, .60, v * v) * (.75 + .35 * exp(-strip * 1.5));
}

// How far blade i of a row has turned, from 0 to 1. Blades open near the pointer.
float opened(float i, float row, vec2 at, bool end) {
  float w = smoothstep(.34, .96, .5 + .5 * sin(i * .21 - uTime * .22 + row * 1.9 + 1.2 * sin(i * .06 + row + uTime * .05)));
  vec2 away = at - (end ? touch.zw : touch.xy);
  return mix(w, 1., uTouch * exp(-dot(away * away, vec2(.05, .03))));
}
struct Row { float each, deep, shut, open, base, top, id; };

// Upright terracotta blades in front of lit rooms.
vec3 blades(Wall w, Row r) {
  vec3 o = w.p, d = w.d;
  float t = 1.05 / d.z, dir = sign(d.x), first = floor(o.x / r.each) - dir;
  float turn = 0., across = 0., id = 0., ajar = 0.;
  bool hit = false, edge = false;
  vec2 normal = vec2(0.), size = vec2(r.deep, .045);
  for (int k = 0; k < 7; k++) {            // the first blade in the way, if any
    float i = first + dir * float(k), s = opened(i, r.id, vec2((i + .5) * r.each, .5 * (r.base + r.top)), w.end), a = mix(r.shut, r.open, s);
    ajar = max(ajar, s);
    vec2 u = vec2(cos(a), sin(a)), n = vec2(-u.y, u.x), c = o.xz - vec2((i + .5) * r.each, r.deep * .95);
    vec2 ro = vec2(dot(c, u), dot(c, n)), rd = vec2(dot(d.xz, u), dot(d.xz, n)), m = 1. / rd;
    vec2 near = -m * ro - abs(m) * size, far = -m * ro + abs(m) * size;
    float enter = max(near.x, near.y);
    if (enter < min(far.x, far.y) && enter > -2. && enter < t) {
      t = enter; hit = true; turn = s; id = i;
      edge = near.x > near.y;
      normal = edge ? -sign(rd.x) * u : -sign(rd.y) * n;
      across = (ro.x + rd.x * t) / r.deep;
      break;
    }
  }
  vec3 h = o + d * t;
  if (h.y > r.top) return TERRACOTTA * .12 * light(w.world, w.n, 0.);
  if (!hit) {                              // light comes up as the blades part, so narrow gaps don't glitter
    vec3 inside = room(h, d, r.base, r.top, 7., 5., r.id) * smoothstep(.10, .6, ajar);
    return mix(inside, sky(normalize(w.turn * vec3(d.xy, -d.z)), false), .05 + .5 * pow(1. - d.z / length(d), 4.));
  }
  vec3 n = w.turn * vec3(normal.x, 0., normal.y);
  float v = (h.y - r.base) / (r.top - r.base), inward = .5 + .5 * normal.y, glow = .55 + .45 * hash(vec2(floor(h.x / 7.), r.id));
  float tone = (.86 + .28 * hash(vec2(id, floor(h.y / 1.45) + r.id))) * (1. + .10 * (noise(vec2(across * 9. + id * 5., h.y * .8)) - .5));
  vec3 clay = TERRACOTTA * tone * (1. - .35 * lines(h.y - r.base, 1.45, .035, .02 + w.pixel * .5));
  vec3 fall = light(w.world + w.turn * (h - o), normalize(mix(n, w.n, .35)), w.sun * smoothstep(-.1, .35, dot(n, SUN)));
  fall *= mix(.55, 1., smoothstep(-1.6, -.2, across));
  vec3 c = clay * fall;
  float depth = clamp(h.z / r.deep - .95, -1., 1.);
  c += (clay * 1.45 + .016) * vec3(1., .70, .42) * inward * glow * (.6 + .5 * v) * (1.2 + .9 * depth) * smoothstep(.03, .5, turn) * mix(2.2, .22, uDay);
  return edge ? mix(c * .55, clay * fall * 1.25, smoothstep(.3, .8, turn)) : c;
}

vec3 terracotta(Wall w, float y) {         // plain ribbed wall
  float a = fract(w.p.x / 1.2), rib = smoothstep(0., .03, a) * smoothstep(.62, .59, a), id = floor(w.p.x / 1.2);
  float lean = (a < .06 ? -1. : a > .56 && a < .66 ? 1. : 0.) * (1. - smoothstep(.05, .30, w.pixel));
  vec3 n = normalize(w.n + w.turn[0] * lean * 1.5);
  float tone = (.84 + .30 * hash(vec2(id + rib * .5, floor(y / 1.45)))) * mix(.74, 1., rib);
  return TERRACOTTA * tone * (1. - .30 * lines(y, 1.45, .035, .02 + w.pixel * .5)) * light(w.world, n, w.sun);
}
vec3 sandstone(Wall w) {                   // split stone in broken courses
  float row = floor(w.p.y / .42), wide = 1. + .5 * hash(row), x = w.p.x / wide + hash(row + 5.) * 7., id = floor(x);
  vec2 f = vec2(fract(x) * wide, fract(w.p.y / .42) * .42);
  float joint = min(min(f.x, wide - f.x), min(f.y, .42 - f.y));
  vec3 c = mix(STONE, mix(vec3(.60, .44, .28), vec3(.42, .23, .13), hash(vec2(id, row))), .8);
  c *= (.8 + .4 * hash(vec2(id + 3., row))) * (.92 + .16 * noise(w.p.xy * 7.)) * mix(1., smoothstep(0., .035 + w.pixel, joint), .55);
  return c * light(w.world, w.n, w.sun);
}
// Glass in a grid of joints, with whatever is behind it.
vec3 glass(Wall w, vec3 behind, float y, vec2 grid, float frost) {
  float shine = mix(.07, .13, frost) + .7 * pow(1. - w.d.z / length(w.d), 4.);
  float tone = .95 + .10 * hash(floor(vec2(w.p.x, y) / grid));
  vec3 fall = light(w.world, w.n, w.sun);
  vec3 away = normalize(w.turn * vec3(w.d.xy, -w.d.z));
  tone *= mix(1., .62 + .62 * noise(away.xy * vec2(5., 9.) + away.z * 3. + uTime * .02), uDay);
  vec3 c = mix(behind, sky(away, false) * tone, min(shine * mix(1., frost > 0. ? 3.6 : 1.2, uDay), .85));
  c = mix(c, vec3(.42, .56, .58) * fall, frost * .08 * uDay);
  float blur = .02 + w.pixel * .5, joint = max(lines(w.p.x, grid.x, .07, blur), lines(y, grid.y, .07, blur));
  return mix(c, vec3(.20, .24, .26) * (frost > 0. ? 1. : .3) * fall, joint * .85);
}
vec3 glassBox(Wall w) {
  float y = w.p.y - 17.4, base = y < 4.1 ? .2 : 4.1;
  vec3 c = room(vec3(w.p.x, y, 0.), w.d, base, y < 4.1 ? 4. : 7.5, 7.2, 5., 31.) * .8;
  vec3 veil = vec3(1., .43, .11) * (.10 + .34 * smoothstep(0., 7.6, y)) * (.35 + 1.1 * noise(vec2(w.p.x * .16 + 3., uTime * .05 + base)));
  c = mix(c, veil * mix(1., .30, uDay), .42);
  if (abs(y - 4.05) < .16 || y < .22 || y > 7.4) c *= .30;
  c *= mix(1., .82 + .18 * lines(y, .24, .12, .03 + w.pixel), 1. - smoothstep(.05, .2, w.pixel));
  return glass(w, c, y - 1.2, vec2(2.4, 3.2), 1.);
}
vec3 blueGlass(Wall w, int id) {           // the bays, the slots and the entrance
  float base = id == BAY ? 18.8 : id == CORNER ? 6.2 : id == SLOT ? 1.2 : 0., tall = id == SLOT ? 9. : id == ENTRANCE ? 10.6 : 5.;
  float y = w.p.y - base, v = y / tall;
  vec3 c = mix(vec3(.006, .040, .085), vec3(.014, .105, .175), v) * (.55 + .45 * noise(vec2(floor(w.world.x / 6.4) * 3. + base, uTime * .06)));
  c += WARM * (id == ENTRANCE ? .03 + .12 * (1. - v) : .07 * (1. - v));
  if (id == ENTRANCE) {                    // a lift goes up and down
    float at = fract(uTime / 22.), lift = .5 + 6.6 * (smoothstep(.06, .40, at) - smoothstep(.56, .90, at)), x = abs(w.p.x + 1.3), above = y - lift;
    float cab = smoothstep(1.02, .96, x) * step(0., above) * step(above, 2.6) * (w.end ? 0. : 1.);
    vec3 inside = vec3(1., .60, .24) * (.16 + .34 * smoothstep(.2, 2.5, above)) * (1. - .6 * smoothstep(.05, .02, x)) * (1. - .5 * lines(above - .95, 9., .07, .03));
    inside += vec3(1., .75, .45) * smoothstep(.12, .06, abs(above - 2.45)) * .7;
    c = mix(c, inside, cab);
    if (!w.end) c *= 1. - .6 * smoothstep(.06, .03, abs(x - 1.12));
  }
  c *= mix(1., .35, uDay) * (.91 + .09 * lines(w.p.y, .34, .17, .05 + w.pixel));
  return glass(w, c, y, id == SLOT ? vec2(1.15, 3.) : vec2(1.5, 2.5), .25);
}
vec3 cafe(Wall w) {                        // clear glass at the corner, with lamps, tables and a counter
  if (w.p.y > 4.3 || w.p.y < .3) return vec3(.03) * mix(1., 3., uDay);
  vec3 c = room(w.p, w.d, .3, 4.3, 12., 7., 77.) * mix(.85, .42, uDay), h = w.p + w.d * (6.9 / w.d.z);
  if (floor(h.x / 12.) == floor(w.p.x / 12.) && h.y > .3 && h.y < 4.3) {
    c *= h.y < 1.5 ? .32 : 1. - .45 * lines(h.y - 1.9, .75, .10, .03) * step(1.8, h.y) * step(h.y, 3.6);
    c += WARM * smoothstep(.09, .03, abs(h.y - 1.5)) * mix(.8, .15, uDay);
  }
  for (float k = 2.; k > 0.; k--) {        // two rows, the far one first
    float z = 2.3 * k, t = (1.08 - w.p.y) / w.d.y;
    h = w.p + w.d * (z / w.d.z);
    float x = (fract(h.x / 2.6) - .5) * 2.6;
    if (abs(x) < .045 && h.y < 1.08) c = vec3(.010);
    c = mix(c, vec3(.012), step(abs(abs(x) - .85), .20) * step(h.y, .82) * step(.74, h.y + .5 * step(.17, abs(abs(x) - .85))));
    if (t > 0.) {
      vec3 q = w.p + w.d * t;
      float disc = smoothstep(.62, .58, length(vec2((fract(q.x / 2.6) - .5) * 2.6, q.z - z)));
      c = mix(c, vec3(.80, .50, .10) * mix(.95, .55, uDay), disc);
    }
    c += vec3(1.7, 1.05, .45) * smoothstep(.40, .34, length(vec2(x, (h.y - 3.2) * 3.2))) * mix(1., .35, uDay);
  }
  return glass(w, c, w.p.y - .3, vec2(2.05, 8.), 0.);
}
vec3 paving(vec3 p, vec3 d, vec3 n, float t, float sun, float pixel, bool street, out float wet) {
  vec2 g = p.xz;
  float size = street ? 1.5 : 1.1, blur = .015 + pixel, joint = max(lines(g.x, size, .03, blur), lines(g.y, size, .03, blur));
  vec3 c = (street ? vec3(.16, .17, .18) : vec3(.10, .11, .12)) * (.85 + .3 * hash(floor(g / size))) * (1. - .4 * joint);
  wet = mix(.62, .07, uDay) * smoothstep(140., 40., t) * (.06 + .94 * pow(1. - abs(d.y), 5.));
  wet *= (.75 + .5 * noise(g * .8)) * (1. - .5 * joint);
  c *= light(p, n, sun);
  return mix(c, mix(vec3(.030, .055, .065), vec3(.50, .58, .62), uDay), smoothstep(45., 200., t));
}

// The colour a ray meets. wet is how much of the reflection to add from there.
vec3 look(vec3 o, vec3 d, float px, out float wet, out vec3 p, out vec3 n) {
  wet = 0.;
  Hit hit = scene(o, d, true);
  p = o + d * hit.t;
  n = hit.n;
  if (hit.id < 0) return sky(d, true);
  float sun = sunlight(p, n), pixel = hit.t * px;
  if (hit.id <= PLINTH) {
    if (n.y > .5) return paving(p, d, n, hit.t, sun, pixel, hit.id == GROUND, wet);
    return vec3(.085, .095, .105) * (1. - .4 * lines(abs(n.x) > .5 ? p.z : p.x, 1.8, .03, .02 + pixel)) * light(p, n, sun);
  }
  if (hit.id == CANOPY) return mix(vec3(.20, .33, .35), vec3(.42, .56, .57), uDay) * light(p, vec3(0., 1., 0.), sun) + mix(WARM * (n.y < -.5 ? .16 : .02), vec3(.02), uDay);
  if (n.y > .5) return vec3(.30) * light(p, n, sun);
  if (n.y < -.5) return hit.id == GLASS_BOX ? mix(vec3(.10, .070, .040), vec3(.14, .12, .11), uDay) * (1. + lines(p.x, 2.4, .08, .03)) : vec3(.05);

  bool end = abs(n.x) > .5;
  mat3 turn = end ? mat3(0., 0., 1., 0., 1., 0., 1., 0., 0.) : mat3(1.);
  Wall w = Wall(end ? vec3(p.zy, 0.) : vec3(p.xy, 0.), end ? d.zyx : d, p, n, turn, sun, pixel, end);
  if (hit.id == GLASS_BOX) return glassBox(w);
  if (hit.id >= BAY) return blueGlass(w, hit.id);
  Row row;                                 // picked first, so blades() is only built once
  row.each = 0.;
  if (hit.id == BASE) {
    if (p.y < 4.6) return (end ? p.z < 15. : p.x < 12.4) ? cafe(w) : sandstone(w);
    if (p.y >= 10.55) return terracotta(w, 0.) * .9;
    row = Row(.95, .49, .20, 1.25, 4.6, 10.55, end ? 5. : 1.);
  }
  if (hit.id == MAIN && p.y < 25.7) {
    if (end) {
      bool low = p.y < 18.6;
      row = Row(.95, .49, .20, 1.25, low ? 10.9 : 18.6, low ? 18.6 : 25.7, low ? 3. : 4.);
    }
    if (p.y < 17.4 && p.x > 8.5 && p.x < 61.) {
      bool low = p.y < 14.15;
      row = Row(1.25, .5, .55, 1.45, low ? 10.9 : 14.15, low ? 14.05 : 17.4, 2.);
    }
  }
  return row.each > 0. ? blades(w, row) : terracotta(w, p.y);
}

vec3 lampLight(vec3 c, vec3 o, vec3 d, float strength) {
  for (int i = 0; i < 4; i++) {
    vec3 q = LAMP[i] - o;
    float t = dot(q, d), r = length(q - d * t), reach = length(d.xz), side = (q.x * d.z - q.z * d.x) / reach, y = o.y + d.y / reach * length(q.xz);
    if (strength == 1. && abs(side) < .06 && t > 0. && y < 2.85 && y > -1.2) c = vec3(.012);
    c += vec3(1., .74, .42) * strength * (smoothstep(.30, .24, r) * mix(2.6, .8, uDay) + .03 * (1. - uDay) / (.05 + r * r));
  }
  return c;
}

void main() {
  // The part under the frosted glass is blurred anyway, so one sample is enough there.
  vec2 at = gl_FragCoord.xy / uRes;
  int samples = (uUpright ? at.y < .3 : at.x < .47) ? 1 : uSamples;
  float px = 1. / (frame.z * .95);
  vec3 c = vec3(0.);
  for (int k = 0; k < samples; k++) {
    vec2 q = gl_FragCoord.xy - .5 + vec2(fract(float(k) * .618 + .5), (float(k) + .5) / float(samples));
    q = (q - frame.xy) / frame.z;
    vec3 o = eye, d = normalize(ahead * .95 + right * q.x + up * (q.y + .255)), s = vec3(0.);
    float share = 1.;
    for (int bounce = 0; bounce < 2; bounce++) {        // the view, then what the wet ground reflects
      vec3 p, n;
      float wet;
      vec3 l = lampLight(look(o, d, bounce == 0 ? px : .02, wet, p, n), o, d, bounce == 0 ? 1. : .5);
      s += share * (bounce == 0 ? l : min(l, vec3(3.)));
      if (wet < .004) break;
      vec2 rough = (vec2(noise(p.xz * vec2(1.3, 2.1)), noise(p.xz * vec2(1.7, 1.2) + 9.) + .3 * noise(p.xz * 6.)) - .55) * vec2(.012, .030) * smoothstep(70., 15., length(p - o));
      o = p + n * .02;
      d = normalize(reflect(d, n) + vec3(rough.x, 0., rough.y));
      share = wet;
    }
    c += s / (1. + .30 * max(s.r, max(s.g, s.b)));
  }
  c *= mix(1.45, 1.05, uDay) / float(samples);
  c = pow((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2));
  c = mix(vec3(dot(c, vec3(.25, .65, .10))), c, mix(1.16, 1.02, uDay));
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
