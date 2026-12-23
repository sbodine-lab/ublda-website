/* The glass corner of the Ross School of Business, drawn live in the browser
   from the viewpoint of Tim Griffith's courtyard photograph for KPF
   (public/consulting/ross-court-2880.webp). A long box of frosted glass hangs
   over the courtyard, clear at its end, with the terracotta wall behind it. The
   hour and the weather come in as light and color from sky/light.ts.
   One unit is a metre. x runs along the frosted side from the corner, z along
   the clear end and the terracotta, and y up from the photographer's eye. The
   sizes come from the photograph's vanishing points. */

import type { Art } from "./art";
import { FALLING } from "./glsl/falling";
import { NOISE } from "./glsl/noise";
import { PEOPLE } from "./glsl/people";
import { ROOMS } from "./glsl/rooms";
import { MOON, SKY, STAR } from "./glsl/sky";
import { TONE } from "./glsl/tone";
import { TREES } from "./glsl/trees";
import { WEATHER } from "./glsl/weather";

export const ART: Art[] = [
  { name: "uPeople", file: "people", shrinks: true },
  { name: "uRooms", file: "rooms", shrinks: true },
];

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uDive, uTouch, uLamps;
uniform vec3 uMoon;
uniform bool uUpright;
flat out vec3 eye, ahead, right, frame, lens;   // frame: centre and size of the picture. lens: length and shift
flat out vec3 moon;                             // where it stands in the picture, and its size
flat out vec4 lamp, torch;                      // a light that drifts by itself and one that follows the pointer
vec3 aim(vec2 q) { return ahead * lens.x + right * (q.x + lens.y) + vec3(0., q.y + lens.z, 0.); }
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  float s = uTime * .05, go = smoothstep(0., 1., uDive), turn = smoothstep(.25, 1., uDive);
  // Scrolling glides along the frosted side, then turns to face it.
  eye = mix(vec3(-28.1, 0., -10.84), vec3(9., 10.3, -5.5), go) + vec3(.5 * sin(s), .22 * sin(s * .7), 0.) * (1. - .7 * go);
  float yaw = mix(.6597, .10, turn);
  ahead = vec3(sin(yaw), 0., cos(yaw));
  right = vec3(-cos(yaw), 0., sin(yaw));
  lens = mix(vec3(1.601, -.88, uUpright ? .77 : .69), vec3(1.05, 0., 0.), vec3(turn, turn, go));
  float size = uUpright ? max(uRes.x * .98, uRes.y * .58) : max(uRes.y, uRes.x * .4286);
  frame = vec3(uUpright ? vec2(.5 * uRes.x, uRes.y - size * .5) : vec2(.75, .5) * uRes, size);
  // The moon climbs from behind the terracotta roof and crosses the open sky on the right.
  float edge = (uUpright ? .5 : .25) * uRes.x / size - .93, x = mix(-.72, min(-.50, edge), uMoon.x);
  moon = vec3(x, mix(.545 - .4555 * x, uUpright ? 1.07 : min(1.07, .65 + .5 * uRes.y / size), uMoon.y), uUpright ? .021 : .0175);
  // One light drifts across the wall. It dims when the pointer brings its own.
  lamp = vec4(-5., 9. + 3. * sin(s * 2.3 + 1.), 7. + 7. * sin(s * 3.1 + .6), (1. - .65 * uTouch) * uLamps * uLamps);
  // Over the words the light slows to a stop on the glass beside them.
  vec2 to = uUpright ? uPointer : vec2(.56 + .05 * log(1. + exp((uPointer.x - .56) / .05)), uPointer.y);
  vec3 d = aim((to * uRes - frame.xy) / frame.z);
  float side = d.z > .01 ? -eye.z / d.z : 1e4, end = d.x > .01 && eye.x < 0. ? -eye.x / d.x : side;
  // It hangs in front of the face it is over and swings round the corner between them.
  float round = eye.x < 0. ? smoothstep(-7., 9., eye.x + d.x * side) : 1.;
  torch = vec4(mix(eye + d * min(end, 60.) - vec3(3., 0., 0.), eye + d * min(side, 60.) - vec3(0., 0., 2.6), round), 1.5 * uTouch);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uDive;
uniform vec3 uSunlight, uShade;                                 // light of the sun and of the open sky
uniform float uDay, uShadow, uLamps;                            // daylight, height of the shadow across the courtyard, lit rooms
uniform float uFog, uSettled;                                   // fog, and snow on the ground
uniform int uSamples;
uniform bool uUpright;
flat in vec3 eye, ahead, right, frame, lens;
flat in vec4 lamp, torch;
out vec4 color;

const float LOW = 2.8, TOP = 17.2, LONG = 43., DEEP = 3.15, ROOF = 16.2;   // the glass box and the terracotta roof
const float ROW = 1.2, PANE = 3.7, FIRST = 2.33;                           // glass panes
const float LOWER = 3.85, HALL = 8.65, STOREY = HALL - LOWER;              // floors: a room below, and the study hall up to the glass roof
const float GROUND = -1.6, WING = LONG + 1., CREST = 27.;                  // the paving, and the far wing with its roof
const float MODULE = .89, TILE = MODULE / 3., PLEAT = TILE / 4.;           // terracotta: two smooth tiles, then a pleated one
const float COURSE = .8, RIB = .045;                                       // height of a tile, and how far each module stands out
const vec3 CLAY = vec3(.288, .079, .030);
// The middle of the photographed clouds is the middle of the view.
#define SKY_AHEAD vec2(0.951, 0.309)
#define SKY_HAND -1.
${NOISE}${SKY}${MOON}${STAR}${FALLING}${WEATHER}${TREES}${PEOPLE}${ROOMS}${TONE}
// ---------------------------------------------------------------- light and lines

// How much of a pixel a band from a to b covers. Fine lines fade out with it
// instead of shimmering.
float within(float x, float a, float b, float px) { return clamp((min(x + .5 * px, b) - max(x - .5 * px, a)) / px, 0., 1.); }
// The same for a stripe that repeats every metre and is wide metres broad.
float stripes(float x, float wide, float px) {
  vec2 e = x + vec2(-.5, .5) * px, f = floor(e) * wide + min(fract(e), wide);
  return (f.y - f.x) / px;
}
// How much sun gets past the roofs across the courtyard, which step up and
// down. Low sun only clears them for the top of the wall, and the edge of the
// shadow is soft once the sun is at the horizon. x is along the wall.
float sunlit(float x, float y) {
  float soft = .30 + 4. * smoothstep(.06, .0, uFrom.y);
  float f = fract(x * .058 + .167), s = soft * .03;
  return smoothstep(-soft, soft, y - uShadow - 1.7 * (smoothstep(.55 - s, .55 + s, f) - smoothstep(1. - 2. * s, 1., f)));
}
// Pale aluminium: copings, frames and corner posts.
vec3 aluminium(vec3 n, vec3 p) { return mix(uShade, vec3(dot(uShade, vec3(.3, .5, .2))), .5) * mix(.50, .80, uDay) + .62 * uSunlight * max(dot(n, uFrom), 0.) * sunlit(p.x + p.z, p.y) + vec3(.020, .017, .014) * uLamps; }
// The sky without its clouds, as satin surfaces blur it.
vec3 softSky(vec3 v) {
  float near = max(dot(v, uFrom), 0.);
  return mix(mix(uHorizon, uZenith, smoothstep(.0, .72, v.y)), mix(uDim, uBright, .6), min(1.1 * uCover, .9)) + uGlow * .45 * near * near * near;
}

// ---------------------------------------------------------------- terracotta

// How much light from the side reaches down a pleat: steep light, all of it.
vec2 reach(vec2 depth, float slope, float blur) { float lit = 2. / (1. + abs(slope)); return 1. - smoothstep(vec2(lit - blur), vec2(lit + blur), depth); }

// The terracotta in the plane x = set, up to its roof. Every module is two
// smooth tiles, one turned a little to each side, then one folded into pleats
// at 45 degrees, and stands out from the last by a rib. The pleats are worked
// out as two faces and how much of the pixel each one fills, so they turn into
// their true average color far away.
vec3 terracotta(vec3 o, vec3 d, float px, float set, float roof) {
  float t = (set - o.x) / d.x, slant = d.z / d.x, pixel = t * px;
  vec3 p = o + d * t, v = -normalize(d);
  float wide = pixel / max(-v.x, .15), m = p.z - 2.91, module = floor(m / MODULE);
  m -= module * MODULE;
  float tile = min(floor(m / TILE), 2.), u = m - tile * TILE, y = (p.y - 15.33) / COURSE, course = floor(y);
  float beside = set < 1. ? p.z - DEEP : 40., under = roof - p.y, foot = p.y - GROUND;
  bool pleated = tile > 1.5;
  vec3 a = normalize(vec3(-1., 0., tile < .5 ? -.16 : .07)), b = a;
  vec2 depth = vec2(0.);
  float share = 1., blur = .12 + wide / PLEAT;
  if (pleated) {
    a = vec3(-.70711, 0., .70711);
    b = vec3(-.70711, 0., -.70711);
    float f = u / PLEAT;
    share = stripes(f, clamp(.5 - .5 * slant, 0., 1.), wide / PLEAT);
    f = fract(f);
    depth = mix(vec2(.5), clamp(vec2(2. * f / max(1. - slant, .05), 2. * (1. - f) / max(1. + slant, .05)), 0., 1.), smoothstep(1., .35, wide / PLEAT));
  }
  // The open sky, darker down the pleats, in the corner with the glass box and under the roof edge.
  float open = (1. - .50 * exp(-max(beside, 0.) * 1.7)) * (1. - .42 * exp(-max(under - .2, 0.) * 3.2)) * (1. - .35 * exp(-max(foot, 0.) * .8));
  vec3 la = uShade * open * (1. - .52 * depth.x), lb = uShade * open * (1. - .52 * depth.y);
  // Sun, or the town at night. From the left, the glass box throws its shadow along the wall.
  float sun = smoothstep(.02, -.06, uFrom.x) * sunlit(p.z, p.y), side = uFrom.z / min(uFrom.x, -.05);
  if (side > 0. && beside < 8.) {
    float far = max(beside, 0.) * uFrom.y / max(-uFrom.z, .02), soft = .05 + .05 * max(beside, 0.) + 2. * smoothstep(.06, .0, uFrom.y);
    sun *= 1. - smoothstep(soft, -soft, beside - 1.6 * side) * smoothstep(-soft, soft, TOP - far - p.y);
  }
  vec2 on = max(vec2(dot(a, uFrom), dot(b, uFrom)), 0.) * sun;
  if (pleated) on *= reach(depth, side, blur);
  la += uSunlight * on.x;
  lb += uSunlight * on.y;
  // The courtyard throws warm light back on the lower wall.
  vec3 back = (uShade * .30 + uSunlight * .30 * max(uFrom.y, 0.) * uDay) * vec3(1., .78, .55) * exp(-max(foot, 0.) * .10);
  // At night lamps at the foot of the wall wash up the piers, and the lit box glows from the left.
  float pier = (fract((p.z - 9.4) / 2.1 + .5) - .5) * 2.1, beam = .45 + foot * .10;
  back += vec3(1.1, .74, .42) * uLamps * uLamps * exp(-pier * pier / (beam * beam)) / (1. + foot * foot * .045);
  vec3 glow = vec3(1., .70, .42) * uLamps * .55 * exp(-max(beside, 0.) * .60) * (.45 + .55 * smoothstep(.9, 2.4, abs(mod(p.y - LOW - 2.9, STOREY) - 2.4))) * step(LOW, p.y);
  la += back + glow * max(-.45 * a.x - .89 * a.z, 0.);
  lb += back + glow * max(-.45 * b.x - .89 * b.z, 0.);
  for (int i = 0; i < 2; i++) {
    vec4 from = i == 0 ? lamp : torch;
    if (from.w < .01) continue;
    vec3 l = from.xyz - p;
    float far = length(l);
    l /= far;
    vec3 h = normalize(l + v);
    vec2 lit = max(vec2(dot(a, l), dot(b, l)), 0.) + .22 * pow(max(vec2(dot(a, h), dot(b, h)), 0.), vec2(40.));
    if (pleated) lit *= reach(depth, l.z / min(l.x, -.01), blur);
    vec3 k = mix(vec3(1.5, 1., .55), vec3(2.6, 1.9, 1.1), uDay) * (i == 0 ? 2.8 : 8.) * from.w / (4. + far * far);
    la += k * lit.x;
    lb += k * lit.y;
  }
  // Fired clay is never quite even: tile by tile, in faint streaks, and stained below the roof and the sills.
  float each = mix(hash(module * 3. + tile), hash(vec2(module * 3. + tile, course)), .4), streak = noise(vec2(p.z * 3.1, p.y * .17));
  vec3 clay = CLAY * mix(vec3(.91, .85, .82), vec3(1.06, 1.11, 1.14), each) * (.94 + .12 * hash(module + 9.)) * (.95 + .10 * streak);
  clay *= 1. + smoothstep(.02, .004, wide) * .14 * (noise(vec2(p.z * 170., p.y * 3.)) - .5);
  float drip = set < 1. && p.y < 4. && p.z > 7.8 && mod(p.z - 7.8, 2.1) < 1.1 ? 4. - p.y : under;
  clay *= 1. - .34 * smoothstep(.35, .85, streak) * exp(-max(drip, 0.) * .5);
  if (tile < .5) clay = mix(clay, vec3(dot(clay, vec3(.4, .4, .2))), .14) * 1.12;
  // Rain soaks it deep and dark, and runs down it in shining threads. Under the coping it stays dry the longest.
  float shine = 0.;
  if (uRain > 0.) {
    float run = threads(p.zy, wide), wet = min(uRain * 2.4, 1.) * mix(smoothstep(.1, 1.3, under + 1.2 * streak - .5), 1., smoothstep(.3, .8, uRain)) * (.75 + .25 * run);
    clay *= mix(vec3(1.), vec3(.60, .48, .43), wet);
    shine = wet * run * mix(.7, .4, uDay);
  }
  // Light bounces between the pleats and comes back redder, so their shadows stay warm.
  vec3 fa = clay * (la + (pleated ? clay * lb * (.3 + .6 * depth.x) : vec3(0.))), fb = clay * (lb + (pleated ? clay * la * (.3 + .6 * depth.y) : vec3(0.)));
  // A satin sheen, stronger at a glancing angle and in the rain.
  vec3 air = softSky(vec3(v.x, .35, -v.z)) * open * (1. + 3.6 * shine) + (glow + back * .5) * shine * 1.6;
  vec2 edge = 1. - clamp(vec2(dot(a, v), dot(b, v)), 0., 1.);
  edge *= edge;
  edge = .018 + .22 * edge * edge * (1. - .5 * depth);
  vec3 c = mix(fb + air * edge.y, fa + air * edge.x, share);
  // The side of the rib faces the glass box.
  float rib = RIB * max(slant, 0.);
  c = mix(c, clay * 1.1 * (uShade * open + uSunlight * max(-uFrom.z, 0.) * sun + back + glow + (lb - uShade * open) * .3), within(m, 0., rib, wide));
  c *= 1. - .22 * smoothstep(.05, .0, MODULE - m) - .45 * within(u, 0., .004, wide) * step(.5, tile) + (1.3 - .5 * uDay) * within(m, rib, rib + .016, wide);
  // Thin joints between the courses, with a little light on the edge below.
  float joint = (y - course - .5) * COURSE;
  joint -= sign(joint) * .5 * COURSE;
  c *= 1. - .72 * within(joint, -.006, .006, pixel) + .22 * within(joint, -.020, -.006, pixel);
  if (uSettled > 0.) {
    float lies = packed(p.zy, joint < 0. ? joint + COURSE : joint, joint < 0. ? course : course + 1., pleated ? 1. : 0., pixel);
    c = mix(c, snowColor(vec3(-.8, .6, 0.)) * (.85 + .15 * open) + glow * .5 + back * .35, lies);
  }
  // The coping: a clay edge, a pale metal strip and a dark gap below its lip.
  if (under < .30) {
    vec3 pale = aluminium(vec3(-1., 0., 0.), p);
    c *= 1. - .45 * within(under, .20, .25, pixel) + .30 * within(under, .105, .20, pixel);
    c = mix(c, pale, within(under, .060, .105, pixel));
    c = mix(c, pale * .22, within(under, .020, .060, pixel));
    c = mix(c, pale * 1.15, within(under, -.1, .020, pixel));
  }
  return c;
}

// ---------------------------------------------------------------- glass

// What the frosted side lets through at p, where the ray d meets it: the study
// hall, the room under it and people going by. Seen from the side the glass
// blurs more along the wall, by wide. People and furniture stand between the lit
// room and the glass, so they are only ever shadows on it: the nearer to the
// glass, the darker and sharper. The last number is how much light they take.
vec4 behind(vec3 p, vec3 d, float wide, float pixel) {
  if (p.y < LOWER) return vec4(.02, .03, .04, 0.);
  bool hall = p.y > HALL;
  // Facing it the print hardly blurs anything. The further along the wall you look, the more it does.
  float base = hall ? HALL : LOWER, soft = max(.03 + wide * (.2 + .45 * wide), pixel);
  // Facing the glass you look right in. From down the courtyard only what is near it shows.
  vec2 slope = d.xy / max(d.z, .05) * mix(.15, 1., smoothstep(.35, .9, uDive)), q = p.xy + slope * 3.05;
  // The dark floor is polished and mirrors the room, more so the lower you look across it.
  float edge = pixel + .3 * soft, up = smoothstep(-edge, edge, q.y - base), mirror = mix(.30, .15, smoothstep(.3, 1.2, -slope.y));
  vec3 c = hallWall(vec2(q.x, base + abs(q.y - base)), soft + .25 * (1. - up) + (hall ? 0. : mix(.07, .42, smoothstep(7.5, 7.2, q.y)))) * mix(mirror, 1., up) + .02 * (1. - up);
  float left = 1.;
  // Four streams of people, the furthest first: two brisk, one with the wheelchairs and one that takes its time.
  for (int i = 3; i >= 0; i--) {
    float f = float(i), id = f * 3.7 + base * 2.3, way = i == 0 || i == 3 ? 1. : -1., pace = i == 1 ? 1.12 : i == 3 ? .92 : 1.32;
    float span = 11.5 + 2.1 * f, far = 1.5 + .30 * f, walked = pace * uTime + hash(id + 4.) * span;
    vec2 at = p.xy + slope * far - vec2(0., base);
    if (at.y > 2.3) continue;
    float lap = (at.x * way - walked) / span, turn = floor(lap), x = (lap - turn - .5) * span;
    float pick = hash(id + turn * 1.7);
    int who = i == 1 ? 4 + int(pick * 2.99) : i == 3 ? (pick < .4 ? 7 : pick < .7 ? 5 : 4) : int(pick * 3.99);
    if (abs(x) > PERSON[who].z + soft) continue;
    float deep = max(-at.y, 0.);
    left = min(left, 1. - person(who, walked, vec2(x, abs(at.y)), max(soft, .05 + .022 * f) + min(deep, .05) + .10 * deep) * (.93 - .10 * f));
  }
  q = p.xy + slope * .9 - vec2(0., base);
  float deep = max(-q.y, 0.);
  left = min(left, 1. - .93 * hallTables(vec2(q.x, base + abs(q.y)), max(soft, .045) + min(deep, .04) + .12 * deep));
  c = c * left + vec3(.010, .013, .019) * (1. - left);
  // The slab between the two rooms hides whatever is behind it.
  float slab = hall ? smoothstep(.10, .0, p.y - HALL) : max(smoothstep(.55, .42, HALL - p.y), smoothstep(.08, .0, p.y - LOWER));
  c = mix(c, vec3(.02, .024, .028), slab);
  left = mix(left, 1., slab);
  // The lamps hang high, so by night the light sinks into a cool dusk round the people.
  c *= mix(vec3(1.), mix(vec3(.26, .44, .74), vec3(1.10, 1.02, .92), smoothstep(-.6, 4.2, p.y - base)), 1. - uDay);
  // The light that follows the pointer wakes the lamps behind the glass near it.
  vec3 by = vec3(torch.xy - p.xy, max(torch.z, 0.));
  c *= 1. + mix(1.5, .35, uDive) * torch.w * exp(-dot(by, by) * .035);
  return vec4(c, 1. - left);
}

// ---------------------------------------------------------------- what the glass mirrors

// What the clear end and the tall windows mirror: the trees behind the viewer, and the sky over them.
vec3 behindUs(vec3 p, vec3 r, float pixel) {
  float t = 23. / max(-r.x, .05);
  vec2 at = vec2(p.z + r.z * t, p.y + r.y * t - GROUND), trees = treetops(at, 15.6, pixel * 1.8);
  vec3 c = foliage(trees.y);
  if (trees.x > .99) return c;
  // Once the leaves are down the dark residence behind the trees shows between the boughs.
  float hidden = (1. - leaved()) * smoothstep(.3, -.3, at.y - 10.5);
  vec3 beyond = uShade * vec3(.105, .092, .085) * (.9 + .25 * hash(floor(at.x / .7))) + vec3(.30, .20, .11) * uLamps * uLamps * .12;
  return mix(hidden >= 1. ? beyond : mix(sky(r) * mix(1.5, 1., uDay), beyond, hidden), c, trees.x);
}

// What the frosted side mirrors: the far wing, the low parking structure
// across the walk, treetops before them and the sky above. The sharp picture comes
// back and the blurred one goes in soft.
vec3 across(vec3 p, vec3 r, float pixel, out vec3 soft) {
  float t = (WING - p.x) / max(r.x, .001), up = 21. / max(-r.z, .02);
  bool wing = r.z * t > -21.;
  if (!wing) t = up;
  vec3 q = p + r * t;
  float u = wing ? -q.z : q.x, over = q.y - (wing ? CREST : 9.);
  vec3 lit = uShade * .85 + uSunlight * max(dot(wing ? vec3(-1., 0., 0.) : vec3(0., 0., 1.), uFrom), 0.) * sunlit(u, q.y);
  vec3 wall = lit * (.9 + .2 * hash(floor(u / .89))) * (wing ? CLAY * .28 + vec3(.044, .056, .060) : vec3(.18, .18, .18));
  float lost = uFog + uRain + uSnow > 0. ? haze(t, .5 * q.y) : 0.;       // thick air hides it first
  if (lost > 0.) wall = mix(wall, airColor(r.y), lost);
  // Blurred, the wing has no hard corner either.
  soft = mix(wall, softSky(r), max(smoothstep(-2.4, 2.4, over), wing ? smoothstep(7., 0., 21. - u) * smoothstep(6., 12., q.y) : 0.));
  float s = .06 + pixel * 2.5;
  if (over < 6.) {
    vec2 trees = treetops(vec2(u, q.y - GROUND), wing ? 9. : 12., pixel * 2.5);
    wall = mix(wall, foliage(trees.y), trees.x * (1. - lost));
  }
  return over < -s ? wall : mix(wall, sky(r) * mix(1.5, 1., uDay), smoothstep(-s, s, over));
}

// ---------------------------------------------------------------- the glass box

vec3 frosted(vec3 p, vec3 d, float pixel) {
  vec3 v = normalize(d);
  vec2 at = vec2((p.x - FIRST) / PANE, (TOP - p.y) / ROW), cell = floor(at), uv = at - cell, rim = (.5 - abs(uv - .5)) * vec2(PANE, ROW);
  float face = abs(v.z), wide = pixel / max(face, .1), each = hash(cell);
  // Rain running down the glass bends what is behind it, and a drop shows it upside down.
  float run = 0., wet = 0.;
  vec4 drop = vec4(0.);
  if (uRain > 0.) {
    wet = min(uRain * 2., 1.);
    run = threads(p.xy, wide * .7) * wet;
    drop = beads(p.xy, pixel);
  }
  // Wet and foggy air spreads the light of what is behind.
  vec4 inside = behind(p + vec3((run - .3 * wet) * .06 - drop.x * .16, -drop.y * .16, 0.), d, .22 * (1. / max(face, .15) - 1.) + .5 * uFog * smoothstep(8., 40., pixel * 900.), pixel);
  // The light from inside falls off towards the frame round each pane.
  float fall = (1. - mix(.40, .10, uDay) * exp(-rim.y * 7.)) * (1. - mix(.30, .07, uDay) * exp(-rim.x * 5.));
  vec3 c = inside.rgb * mix(vec3(1.13, 1.02, .88), vec3(uLamps), uDay) * fall * mix(vec3(.90, .92, .95), vec3(1.08, 1.05, 1.02), each);
  // Close by, the lines of the print can be told apart.
  float print = smoothstep(.009, .003, pixel) * sin(p.y * 251.);
  c *= 1. + .05 * print;
  // By day the print on the glass is a satin white, with whoever is behind it as a soft shadow.
  float grey = dot(uShade, vec3(.3, .5, .2)), sun = max(-uFrom.z, 0.) * sunlit(p.x, p.y);
  vec3 near = vec3(torch.xy - p.xy, max(torch.z, 0.)), day = mix(uShade, vec3(grey), .30) * vec3(.93, 1., 1.) * .70 + uSunlight * vec3(.80, .96, 1.12) * .46 * sun;
  day += (uShade * .10 + uSunlight * .05 * max(uFrom.y, 0.)) * vec3(1., .90, .80) * exp(-(p.y - LOW) * .16);
  day += (uSunlight * .5 + .12) * torch.w * exp(-dot(near, near) * .03);
  day *= .955 + .07 * each + .07 * (noise(vec2(p.x * .55, p.y * .11)) - .5) + .03 * print;
  // Straight on you see further in between the printed lines.
  float open = smoothstep(.55, 1., face);
  // Water fills the print and makes it clearer.
  day *= 1. - .10 * wet - .22 * run - .30 * drop.z;
  c = c * (1. + uDay * open * 1.6) * (1. + .20 * run + .35 * drop.w) + day * uDay * fall * (1. - .42 * open) * (1. - mix(.12, .72, smoothstep(.30, .95, face)) * inside.a);
  // No two panes stand quite in one plane, and each is a little bowed, so what they mirror steps from one to the next.
  vec2 lean = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - .5) * vec2(.016, .014) + (uv - .5) * vec2(.0022, -.0044) + (run - .3 * wet) * vec2(.009, .006);
  vec3 r = reflect(v, normalize(vec3(lean, -1.))), soft, sharp = across(p, r, pixel, soft);
  float k = 1. - face, shine = (.11 + .10 * run) + .87 * k * k * k * k;
  c = mix(c, mix(soft, sharp, .8 * smoothstep(.45, .85, k)) * vec3(.96, 1., 1.02), shine);
  if (drop.z > 0.) {
    // A drop is dark round its rim. It catches the sky at the top and gathers what it sees at the bottom.
    float rim_ = dot(drop.xy, drop.xy);
    c *= 1. - .50 * rim_ * rim_ * drop.z * (1. - .6 * drop.w);
    c += (uBright * .40 + .01) * smoothstep(.34, .10, length(drop.xy - vec2(-.25, .42))) * drop.z * (1. - drop.w) + c * .8 * smoothstep(.2, .9, -drop.y) * drop.z;
  }
  // Dark joints with a hairline of light on the edge below or beside them.
  float x = (uv.x - step(.5, uv.x)) * PANE, y = (uv.y - step(.5, uv.y)) * ROW;
  vec3 pale = aluminium(vec3(0., 0., -1.), p) * .82, dark = vec3(.006, .008, .010) + uShade * uDay * .07;
  c = mix(c, pale * .9, max(within(x, .013, .024, wide), within(y, .014, .023, pixel)) * .7);
  c = mix(c, dark, max(within(x, -.013, .013, wide), within(y, -.014, .014, pixel)));
  if (uSettled > 0.) c = ledge(c, vec3(0., 0., -1.), (1. - uv.y) * ROW - .012, p.x + cell.y * 17., rim.x, pixel);
  // The corner post, the rail along the roof and the one below.
  c = mix(c, pale, max(within(p.x, -1., .075, wide), max(within(TOP - p.y, -1., .045, pixel), within(p.y - LOW, -1., .10, pixel))));
  return mix(c, dark, max(within(p.x, .075, .095, wide), within(p.y - LOW, .10, .125, pixel)));
}

// Puts the glass, its bars and posts over whatever is inside the clear end.
vec3 glazed(vec3 inside, vec3 p, vec3 d, float pixel) {
  float down = (TOP - p.y) / ROW, row = floor(down), y = down - row;
  vec3 v = normalize(d);
  // Each pane leans its own way and is a little bowed.
  vec2 lean = (vec2(hash(row + .5), hash(row + 2.5)) - .5) * .014 + vec2(p.z / DEEP - .5, .5 - y) * .005;
  float k = 1. - abs(v.x), shine = .20 + .75 * k * k * k * k * k;
  vec3 c = inside * vec3(.80, .95, .93) * (1. - shine) + behindUs(p, reflect(v, normalize(vec3(-1., lean.y, lean.x))), pixel) * vec3(.74, .95, 1.) * shine;
  // Dark bars run across behind the glass. Their depth shows below them from the ground and above them from up high.
  y = (y - step(.5, y)) * ROW;
  float deep = .07 * d.y / d.x;
  vec3 pale = aluminium(vec3(-1., 0., 0.), p), dark = vec3(.008, .010, .012) + uShade * uDay * .07;
  c = mix(c, dark * .6 + inside * .16, within(y, min(-.022, -.022 + deep), max(.022, .022 + deep), pixel));
  c = mix(c, dark, within(y, -.022, .022, pixel));
  c = mix(c, pale * .6, within(y, -.024, -.013, pixel));
  if (uSettled > 0.) c = ledge(c, vec3(-1., 0., 0.), ROW * (1. - fract(down)) - .018, p.z + 60. + row * 17., min(p.z, DEEP - p.z), pixel);
  // Posts at both corners, and the rails above and below.
  float edge = min(p.z, DEEP - p.z), wide = pixel / max(abs(v.x), .15);
  c = mix(c, dark, max(within(edge, .055, .075, wide), within(TOP - p.y, .045, .10, pixel)));
  return mix(c, pale * (p.z < 1. ? .60 : .75), max(within(edge, -1., .055, wide), max(within(TOP - p.y, -1., .045, pixel), within(p.y - LOW, -1., .10, pixel))));
}

vec3 clearEnd(vec3 p, vec3 d, float pixel) {
  // Two bands of black glass cover the lower floors.
  float row = floor((TOP - p.y) / ROW);
  vec3 near = vec3(torch.yz - p.yz, max(torch.x, 0.)), inside = vec3(.004, .005, .006), sky;
  if (row < 6.5 || mod(row, 4.) < 2.5) {
    vec2 at = parallax(p, d);
    if (uRain > 0.) at += (threads(p.zy, pixel * .5) - .3) * uRain * vec2(.05, .0);
    clearRoom(at, pixel + .02 * uFog, inside, sky);
    if (uFog > 0.) {
      // Lamps spread in fog.
      vec3 spread, none;
      clearRoom(at, .11, spread, none);
      inside = mix(inside, spread, .55 * uFog) + spread * .20 * uFog;
    }
    // The roof is glass too, so the sun fills the white room with its own light.
    inside = inside * uLamps * mix(1., uLamps, uDay) + sky * (uShade + uSunlight * .45 * max(uFrom.y, 0.));
  }
  return glazed(inside * (1. + .8 * torch.w * exp(-dot(near, near) * .04)), p, d, pixel);
}

// ---------------------------------------------------------------- openings and the ground

// What is behind a tall window: offices, some lit and some dark. at runs from 0
// to 1 across the window and counts up it in offices.
vec3 study(float bay, vec2 at, float pixel) {
  float unit = floor(at.y), which = hash(vec2(bay, unit + 2.));
  vec3 lamps, sky;
  office(vec2(at.x, at.y - unit), which * 7.3, pixel, lamps, sky);
  return lamps * uLamps * mix(1., uLamps, uDay) * smoothstep(.40, .55, which + .35 * noise(vec2(bay * 3.1 + unit, uTime * .02))) + sky * uShade;
}

// A tall window in the wall, 1.1 m wide and 9 m high. w and h are where the
// ray meets the opening. It is set back, so its sides and head show.
vec3 tallWindow(vec3 p, vec3 d, float w, float h, float bay, float pixel) {
  const float WIDE = 1.1, HIGH = 9., BACK = .30;
  float a = d.z / d.x + 1e-5, b = d.y / d.x + 1e-5, side = (a > 0. ? WIDE - w : -w) / a, end = (b > 0. ? HIGH - h : -h) / b, in_ = min(min(side, end), BACK);
  float deep = in_ / BACK, sun = sunlit(p.z, p.y);
  vec3 v = normalize(d), warm = vec3(1., .60, .30) * uLamps * .05;
  if (in_ < BACK) {
    vec3 n = side < end ? vec3(0., 0., -sign(a)) : vec3(0., -sign(b), 0.);
    if (side >= end && b < 0.) return aluminium(vec3(0., 1., 0.), p) * .8;
    return CLAY * (uShade * (.80 - .45 * deep) * (side < end ? 1. : .45) + uSunlight * max(dot(n, uFrom), 0.) * sun * smoothstep(.9, .3, deep) + warm + uShade * vec3(.3, .22, .15) * uDay);
  }
  float z = w + a * BACK, y = h + b * BACK, wide = pixel / max(v.x, .2), q = min(z, WIDE - z), cross_ = (fract(y / 2.25 + .5) - .5) * 2.25;
  vec2 lean = (vec2(hash(vec2(bay, floor(y / 2.25))), hash(vec2(bay + 9., floor(y / 2.25)))) - .5) * .012;
  float k = 1. - abs(v.x), shine = .16 + .8 * k * k * k * k * k;
  vec3 c = mix(study(bay, vec2(z / WIDE, y / 2.25), pixel) * vec3(.88, .97, .95), behindUs(p, reflect(v, normalize(vec3(-1., lean))), pixel) * vec3(.86, .97, 1.), shine);
  c *= 1. - .35 * smoothstep(.16, .06, q) - .3 * smoothstep(.5, .0, HIGH - y);
  // Pale frames stand a hand's width before the glass, with their own shaded side.
  vec3 pale = aluminium(vec3(-1., 0., 0.), p) * (.72 + .28 * smoothstep(HIGH, HIGH - .6, y));
  float turn = .05 * a;
  c = mix(c, pale * .42, max(within(z, WIDE - .07 - max(turn, 0.), WIDE, wide), within(cross_, -.022 - max(-.05 * b, 0.), .022 + max(.05 * b, 0.), pixel)));
  c = mix(c, pale, max(max(within(q, -1., .055, wide), within(cross_, -.022, .022, pixel)), max(within(HIGH - y, -1., .06, pixel), within(y, -1., .06, pixel))));
  if (uSettled > 0.) {
    // It heaps up on the sill, which is as deep as the wall.
    if (y < 1.) c = ledge(c + warm, vec3(-1., 0., 0.), (y - .06) * .35, bay * 3.1, q, pixel * .35);
    else c = ledge(c, vec3(-1., 0., 0.), cross_ - .022, p.z + 30., q, pixel);
  }
  return c;
}

// The underside of the building: smooth panels with a few small lamps.
vec3 soffit(vec3 p, float pixel) {
  vec2 q = vec2(p.x - FIRST, p.z), g = vec2(mod(q.x, PANE) - .5 * PANE, p.z - 1.55);
  float spot = length(g), edge = min(min(p.x, p.z), 3.), wide = pixel * 5.;
  vec3 c = vec3(.62, .57, .50) * ((uShade * .34 + uSunlight * .16 * max(uFrom.y, 0.)) * vec3(1., .92, .80) * (.55 + .45 * exp(-edge * .5)) * mix(.8, 1., uDay)
    + vec3(1., .66, .36) * uLamps * uLamps * (.10 + .34 * exp(-spot * spot * 1.1)));
  c *= 1. - .30 * max(within(abs(g.x) - .5 * PANE, -.02, .02, wide), within(p.z - 1.55, -.012, .012, wide));
  c += vec3(1.5, 1.1, .68) * uLamps * smoothstep(.10 + pixel, .06, spot);
  return mix(c, aluminium(vec3(0., -1., 0.), p) * .7, within(edge, -1., .10, wide));
}

// The ground floor, set back and glazed, seen at a point x along it and y up from the paving.
vec3 groundFloor(float x, float y, vec3 v, vec3 n, float pixel) {
  float k = 1. - abs(dot(v, n)), shine = .10 + .8 * k * k * k * k * k, wide = pixel / max(1. - k, .12);
  vec3 c = mix(vec3(1., .66, .36), vec3(.8, .74, .62), uDay) * mix(1., uLamps * .5, uDay) * (.10 + .30 * smoothstep(.5, 4.4, y)) * (.85 + .15 * hash(floor(x / 1.85)));
  c = mix(c + uShade * uDay * .05, uShade * mix(vec3(.17, .195, .165), vec3(.46), smoothstep(-.3, .5, y - 1.9 - 1.5 * noise(vec2(x * .55, 2.)))) + uSunlight * vec3(.040, .045, .025), shine);
  vec3 pale = uShade * .42 + vec3(.02, .015, .01) * uLamps;
  c = mix(c, pale, max(within((fract(x / 1.85) - .5) * 1.85, -.03, .03, wide), within(y - 3.2, -.03, .03, pixel)));
  c = mix(c, uShade * vec3(.34, .33, .31) * (.8 + .2 * smoothstep(0., .7, y)) + vec3(.02, .013, .007) * uLamps, within(y, -1., .75, pixel)) * (1. - .5 * smoothstep(3.6, 4.4, y));
  // Snow has blown up against its foot.
  if (uSettled > 0. && y < .5) c = mix(c, snowColor(normalize(n + vec3(0., 1., 0.))) * .92 + WARM * uLamps * uLamps * .10, within(y, -1., uSettled * (.05 + .30 * noise(vec2(x * .45, 6.)) * noise(vec2(x * 1.9, 2.))), pixel + .02));
  return c;
}

// Stone paving in the courtyard, lit by the ground floor at night, wet in the rain and white after snow.
vec3 paving(vec3 p, vec3 v, float pixel) {
  float flat_ = pixel / max(abs(v.y), .02), row = floor(p.z / .62), x = p.x + .55 * mod(row, 2.);
  float each = hash(vec2(floor(x / 1.24), row)), fade = smoothstep(1.2, .3, flat_), from = max(max(-p.x + 2., -p.z + 2.6), 0.);
  vec3 lit = uShade * (.42 + .58 * smoothstep(0., 5., max(-p.x, -p.z) + 1.)) + uSunlight * max(uFrom.y, 0.) * smoothstep(6., 7., max(-p.x, -p.z) - uShadow * .5);
  lit += vec3(1., .60, .30) * uLamps * uLamps * .75 / (1. + from * from * .035);
  vec3 c = vec3(.215, .22, .23) * lit * (1. + fade * .16 * (each - .5));
  c *= 1. - .35 * max(within((fract(p.z / .62) - .5) * .62, -.006, .006, flat_), within((fract(x / 1.24) - .5) * 1.24, -.006, .006, flat_));
  float k = 1. - abs(v.y);
  vec3 over = softSky(vec3(v.x, .3, v.z)) + vec3(.10, .06, .03) * uLamps;
  c = mix(c, over, .03 * k * k * k);
  if (uSettled > 0.) c = whiteGround(c, p, lit - uShade);
  if (uRain > 0.) c = wetStone(c, p, v, pixel);
  return c;
}

// ---------------------------------------------------------------- the whole view

// The parts of the view a ray can meet. AIR is open sky.
const int AIR = 0, FAR_WING = 1, WALL = 2, CLEAR_END = 3, FROSTED = 4, SOFFIT = 5, SHOPFRONT = 6, FLANK = 7, PAVING = 8, SNOW_END = 9, SNOW_SIDE = 10;

// Whether a point so far over a roof edge is still in the building or the snow on it.
bool under(float over, float x) { return over < 0. || uSettled > 0. && over < .53 && over < bank(x); }

float seen = 0.;                            // how far the rays through this pixel went
vec3 look(vec3 o, vec3 d, float px) {
  // First find what the ray meets, so only that is drawn.
  int what = AIR;
  float t = 1e4, s = (WING - o.x) / d.x;
  vec3 p, c, v = normalize(d);
  // The far wing behind the frosted side.
  if (s > 0.) { p = o + d * s; if (under(p.y - CREST, p.z) && p.y > GROUND && p.z > -14.) { t = s; what = p.y < CREST ? FAR_WING : SNOW_END; } }
  // The terracotta wall beside the glass.
  s = (.15 - o.x) / d.x;
  if (s > 0. && s < t) { p = o + d * s; if (p.z > DEEP && p.y > LOW && under(p.y - ROOF, p.z)) { t = s; what = p.y < ROOF ? WALL : SNOW_END; } }
  // The glass box: the clear end, the frosted side and the underside.
  s = -o.x / d.x;
  if (s > 0. && s < t) { p = o + d * s; if (p.z > 0. && p.z < DEEP && p.y > LOW && under(p.y - TOP, p.z)) { t = s; what = p.y < TOP ? CLEAR_END : SNOW_END; } }
  s = -o.z / d.z;
  if (s > 0. && s < t) { p = o + d * s; if (p.x > 0. && p.x < LONG && p.y > LOW && under(p.y - TOP, -p.x)) { t = s; what = p.y < TOP ? FROSTED : SNOW_SIDE; } }
  s = (LOW - o.y) / d.y;
  if (s > 0. && s < t) { p = o + d * s; if (p.x > 0. && p.x < LONG && p.z > 0.) { t = s; what = SOFFIT; } }
  // Low in the picture, mostly behind the words: the ground floor and the paving.
  if (d.y < .25) {
    s = (2.6 - o.z) / d.z;
    if (s > 0. && s < t) { p = o + d * s; if (p.x > 2. && p.x < LONG && p.y > GROUND && p.y < LOW) { t = s; what = SHOPFRONT; } }
    s = (2. - o.x) / d.x;
    if (s > 0. && s < t) { p = o + d * s; if (p.z > 2.6 && p.y > GROUND && p.y < LOW) { t = s; what = FLANK; } }
    s = (GROUND - o.y) / d.y;
    if (s > 0. && s < t) { t = s; what = PAVING; }
  }
  p = o + d * t;
  float pixel = t * px;
  if (what == AIR) {
    c = sky(d);
    if (uMoon.z > 0. || uAge >= 0.) {
      vec2 at = vec2(dot(d, vec3(-.7901, 0., .6130)), d.y) * 1.601 / dot(d, vec3(.6130, 0., .7901));
      if (uMoon.z > 0.) c += moonlight(at, 1. / frame.z);
      if (uAge >= 0.) c += shootingStar(at, 1. / frame.z) * (1. - veil);
    }
  } else if (what == FROSTED) c = frosted(p, d, pixel);
  else if (what == CLEAR_END) c = clearEnd(p, d, pixel);
  else if (what == FAR_WING) c = terracotta(o, d, px, WING, CREST);
  else if (what == WALL) {
    float u = p.z - 7.8, bay = floor(u / 2.1), w = u - bay * 2.1, h = p.y - 4.;
    c = u > 0. && w < 1.1 && h > 0. && h < 9. ? tallWindow(p, d, w, h, bay, pixel) : terracotta(o, d, px, .15, ROOF);
  }
  else if (what == SOFFIT) c = soffit(p, pixel);
  else if (what == SHOPFRONT) c = groundFloor(p.x, p.y - GROUND, v, vec3(0., 0., -1.), pixel);
  else if (what == FLANK) c = groundFloor(p.z, p.y - GROUND, v, vec3(-1., 0., 0.), pixel);
  else if (what == PAVING) c = paving(p, v, pixel);
  else if (what == SNOW_SIDE) c = heap(vec3(0., 0., -1.), p.y - TOP, bank(-p.x), p.x);
  else c = heap(vec3(-1., 0., 0.), p.y - (p.x > LONG ? CREST : p.z < DEEP ? TOP : ROOF), bank(p.z), p.z);
  if (uFog + uRain + uSnow > 0.) {
    // Thick air takes what is further away first.
    float far = min(t, 95.) * length(d);
    if (uRain > 0. && what == AIR) c = mix(c, uBright * 1.05 + WARM * uLamps * (1. - uDay) * .25, spray(o, d, px));
    c = mix(c, airColor(v.y), haze(far, o.y + .5 * d.y * min(t, 95.)) * (what == AIR ? mix(smoothstep(.55, .05, v.y) * .7, 1., min(uFog * 1.6, 1.)) : 1.));
    seen += far;
  }
  return c;
}

void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  // The part under the frosted glass is blurred anyway, so one sample is enough there.
  int samples = (uUpright ? at.y < .3 : at.x < .47) ? 1 : uSamples;
  float px = 1. / (frame.z * lens.x);
  vec3 c = vec3(0.);
  bool thick = uFog + uRain + uSnow > 0.;
  vec2 across_ = ((gl_FragCoord.xy - frame.xy) / frame.z + lens.yz) / lens.x;
  vec3 way = ahead + right * across_.x + vec3(0., across_.y, 0.);
  if (uFog > 0.) drifting(eye, way);
  for (int k = 0; k < samples; k++) {
    vec2 q = gl_FragCoord.xy - .5 + vec2(fract(float(k) * .618 + .5), (float(k) + .5) / float(samples));
    q = (q - frame.xy) / frame.z;
    vec3 s = look(eye, (ahead * lens.x + right * (q.x + lens.y) + vec3(0., q.y + lens.z, 0.)) / lens.x, px);
    c += s / (1. + .30 * max(s.r, max(s.g, s.b)));
  }
  c /= float(samples);
  if (thick) {
    seen /= float(samples);
    vec3 glow = halos(eye, normalize(way), seen);
    c += glow / (1. + .30 * max(c.r, c.g)) * (1. - .5 * c);
    if (uRain + uSnow > 0.) c = throughFall(c, eye, way, across_, vec2(dot(eye, right), eye.y), px, seen / length(way), uUpright ? at.y < .25 : at.x < .45);
  }
  if (!uUpright) c *= mix(mix(.76, 1., uDay), 1., smoothstep(.38, .50, at.x));      // a little darker behind the words
  color = vec4(finish(c, uDay) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
