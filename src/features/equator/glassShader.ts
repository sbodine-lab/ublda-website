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
uniform float uFog, uSettled;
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
const vec3 CLAY = vec3(.290, .072, .027);
${NOISE}${SKY}${MOON}${STAR}${FALLING}${PEOPLE}${ROOMS}${TONE}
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
  // Light bounces between the pleats and comes back redder, so their shadows stay warm.
  vec3 fa = clay * (la + (pleated ? clay * lb * (.3 + .6 * depth.x) : vec3(0.))), fb = clay * (lb + (pleated ? clay * la * (.3 + .6 * depth.y) : vec3(0.)));
  // A satin sheen, stronger at a glancing angle and in the rain.
  vec3 air = softSky(vec3(v.x, .35, -v.z)) * open * (1. + 5. * uRain);
  vec2 edge = 1. - clamp(vec2(dot(a, v), dot(b, v)), 0., 1.);
  edge *= edge;
  edge = .018 + .22 * edge * edge * (1. - .5 * depth);
  vec3 c = mix(fb + air * edge.y, fa + air * edge.x, share) * (1. - .34 * uRain);
  // The side of the rib faces the glass box.
  float rib = RIB * max(slant, 0.);
  c = mix(c, clay * 1.1 * (uShade * open + uSunlight * max(-uFrom.z, 0.) * sun + back + glow + (lb - uShade * open) * .3), within(m, 0., rib, wide));
  c *= 1. - .22 * smoothstep(.05, .0, MODULE - m) - .45 * within(u, 0., .004, wide) * step(.5, tile) + (1.3 - .5 * uDay) * within(m, rib, rib + .016, wide);
  // Thin joints between the courses, with a little light on the edge below.
  float joint = (y - course - .5) * COURSE;
  joint -= sign(joint) * .5 * COURSE;
  c *= 1. - .72 * within(joint, -.006, .006, pixel) + .22 * within(joint, -.020, -.006, pixel);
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
// blurs more along the wall, by wide. The last number is how much the people
// and tables take away.
vec4 behind(vec3 p, vec3 d, float wide, float pixel) {
  if (p.y < LOWER) return vec4(.02, .03, .04, 0.);
  bool hall = p.y > HALL;
  float base = hall ? HALL : LOWER, soft = max(.03 + wide * .35, pixel);
  // Facing the glass you look right in. From down the courtyard only what is near it shows.
  vec2 slope = d.xy / max(d.z, .05) * mix(.15, 1., smoothstep(.35, .9, uDive)), q = p.xy + slope * 3.05;
  // The dark floor is polished and mirrors the wall.
  vec3 c = q.y > base ? hallWall(q, soft) : hallWall(vec2(q.x, 2. * base - q.y), soft + .25) * .30 + .012;
  float covered = 0.;
  if (!hall || p.y < HALL + 3.2) for (int i = 0; i < 4; i++) {
    // Four streams: two brisk, one with the wheelchairs and one that takes its time.
    float f = float(i), id = f * 3.7 + base * 2.3, way = i == 0 || i == 3 ? 1. : -1., pace = i == 1 ? 1.12 : i == 3 ? .92 : 1.32;
    float span = 13. + 2.6 * f, far = 1.7 + .32 * f, walked = pace * uTime + hash(id + 4.) * span;
    vec2 at = p.xy + slope * far - vec2(0., base);
    float lap = (at.x * way - walked) / span, turn = floor(lap), x = (lap - turn - .5) * span;
    float pick = hash(id + turn * 1.7);
    int who = i == 1 ? 4 + int(pick * 2.99) : i == 3 ? (pick < .4 ? 7 : pick < .7 ? 5 : 4) : int(pick * 3.99);
    if (abs(x) > PERSON[who].z + soft) continue;
    vec4 one = person(who, walked, vec2(x, at.y), max(soft, .035));
    c = mix(c, one.rgb * vec3(.95, .82, .70), one.a);
    covered = max(covered, one.a);
  }
  vec4 near = hallTables(p.xy + slope * .9, soft);
  c = mix(c, near.rgb, near.a);
  covered = max(covered, near.a);
  // The slab between the two rooms.
  c = mix(c, vec3(.02, .024, .028), hall ? smoothstep(.10, .0, p.y - HALL) : smoothstep(.55, .42, HALL - p.y));
  // The light that follows the pointer wakes the lamps behind the glass near it.
  vec3 by = vec3(torch.xy - p.xy, max(torch.z, 0.));
  c *= 1. + mix(1.5, .35, uDive) * torch.w * exp(-dot(by, by) * .035);
  return vec4(c, covered);
}

// ---------------------------------------------------------------- what the glass mirrors

// Treetops in the courtyard, at a point across and up from the paving: how
// much of it they cover, and in y how much light their leaves catch.
vec2 treetops(vec2 q, float high, float px) {
  float big = noise(q * vec2(.19, .26) + 3.), limb = noise(mat2(.8, .6, -.6, .8) * q * .95), twig = noise(mat2(.5, .87, -.87, .5) * q * 3.1), leaf = noise(mat2(.94, .34, -.34, .94) * q * 9.3);
  float near = smoothstep(.16, .03, px), thick = (high - q.y) * .42 + 2.6 * (big - .42) + 1.2 * (limb - .5) + near * (.7 * (twig - .5) + .5 * (leaf - .5));
  return vec2(smoothstep(-.10 - px, .10 + px, thick), smoothstep(.25, .95, .35 * limb + .65 * mix(.45, .35 * twig + .65 * leaf, near) + .10 * near) * (.4 + .8 * limb));
}
// The color of those leaves. Snow dusts them.
vec3 foliage(float light) { return uShade * mix(vec3(.040, .054, .034) * (.4 + 1.4 * light), vec3(.09 + .55 * light * light), uSettled) + uSunlight * vec3(.21, .25, .11) * light * light * mix(.35, 1., smoothstep(.0, .3, uFrom.y)) + vec3(.004, .003, .002) * uLamps; }

// What the clear end and the tall windows mirror: the trees behind the viewer, and the sky over them.
vec3 behindUs(vec3 p, vec3 r, float pixel) {
  float t = 23. / max(-r.x, .05);
  vec2 trees = treetops(vec2(p.z + r.z * t, p.y + r.y * t - GROUND), 15.6, pixel * 1.8);
  vec3 c = foliage(trees.y);
  return trees.x > .99 ? c : mix(sky(r) * mix(1.5, 1., uDay), c, trees.x);
}

// What the frosted side mirrors: the far wing, the low parking structure
// across the walk, treetops before them and the sky above. The sharp picture comes
// back and the blurred one goes in soft.
vec3 across(vec3 p, vec3 r, float pixel, out vec3 soft) {
  float t = (WING - p.x) / max(r.x, .001), up = 21. / max(-r.z, .02);
  bool wing = r.z * t > -21.;
  if (!wing) t = up;
  vec3 q = p + r * t;
  float u = wing ? -q.z : q.x, block = floor(u / 13.);
  float roof = wing ? CREST : 9. + 3. * step(.55, hash(block + 4.)), over = q.y - roof;
  vec3 lit = uShade * .85 + uSunlight * max(dot(wing ? vec3(-1., 0., 0.) : vec3(0., 0., 1.), uFrom), 0.) * sunlit(u, q.y);
  vec3 wall = lit * (.9 + .2 * hash(floor(u / .89))) * (wing ? CLAY * .28 + vec3(.044, .056, .060) : vec3(.18, .18, .18));
  soft = mix(wall, softSky(r), smoothstep(-2.4, 2.4, over));
  float s = .06 + pixel * 2.5;
  if (over < 6.) {
    vec2 trees = treetops(vec2(u, q.y - GROUND), wing ? 9. : 12., pixel * 2.5);
    wall = mix(wall, foliage(trees.y), trees.x);
  }
  return over < -s ? wall : mix(wall, sky(r) * mix(1.5, 1., uDay), smoothstep(-s, s, over));
}

// ---------------------------------------------------------------- the glass box

vec3 frosted(vec3 p, vec3 d, float pixel) {
  vec3 v = normalize(d);
  vec2 at = vec2((p.x - FIRST) / PANE, (TOP - p.y) / ROW), cell = floor(at), uv = at - cell, rim = (.5 - abs(uv - .5)) * vec2(PANE, ROW);
  float face = abs(v.z), wide = pixel / max(face, .1), each = hash(cell);
  // Rain running down the glass bends what is behind it.
  float run = uRain > 0. ? (noise(vec2(p.x * 7., p.y * .9 + uTime * .8)) - .5) * .22 * uRain : 0.;
  vec4 inside = behind(p + vec3(run, 0., 0.), d, .22 * (1. / max(face, .15) - 1.), pixel);
  // The light from inside falls off towards the frame round each pane.
  float fall = (1. - mix(.40, .10, uDay) * exp(-rim.y * 7.)) * (1. - mix(.30, .07, uDay) * exp(-rim.x * 5.));
  vec3 c = inside.rgb * mix(1., uLamps, uDay) * fall * mix(vec3(.90, .92, .95), vec3(1.08, 1.05, 1.02), each);
  // By day the print on the glass is a satin white, with whoever is behind it as a soft shadow.
  float grey = dot(uShade, vec3(.3, .5, .2)), sun = max(-uFrom.z, 0.) * sunlit(p.x, p.y);
  vec3 near = vec3(torch.xy - p.xy, max(torch.z, 0.)), day = mix(uShade, vec3(grey), .45) * vec3(.93, 1., 1.) * .70 + uSunlight * .50 * sun;
  day += (uShade * .10 + uSunlight * .07 * max(uFrom.y, 0.)) * vec3(1., .88, .74) * exp(-(p.y - LOW) * .16);
  day += (uSunlight * .5 + .12) * torch.w * exp(-dot(near, near) * .03);
  day *= .955 + .07 * each + .07 * (noise(vec2(p.x * .55, p.y * .11)) - .5) + .03 * smoothstep(.009, .003, pixel) * sin(p.y * 251.);
  // Straight on you see further in between the printed lines.
  float open = smoothstep(.55, 1., face);
  c = c * (1. + uDay * open * 1.6) + day * uDay * fall * (1. - .42 * open) * (1. - mix(.45, .72, open) * inside.a);
  // No two panes stand quite in one plane, and each is a little bowed, so what they mirror steps from one to the next.
  vec2 lean = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - .5) * vec2(.016, .014) + (uv - .5) * vec2(.0022, -.0044) + run * vec2(.05, .02);
  vec3 r = reflect(v, normalize(vec3(lean, -1.))), soft, sharp = across(p, r, pixel, soft);
  float k = 1. - face, shine = .11 + .87 * k * k * k * k;
  c = mix(c, mix(soft, sharp, .35 + .45 * k) * vec3(.96, 1., 1.02), shine);
  // Dark joints with a hairline of light on the edge below or beside them.
  float x = (uv.x - step(.5, uv.x)) * PANE, y = (uv.y - step(.5, uv.y)) * ROW;
  vec3 pale = aluminium(vec3(0., 0., -1.), p) * .82, dark = vec3(.006, .008, .010) + uShade * uDay * .07;
  c = mix(c, pale * .9, max(within(x, .013, .024, wide), within(y, .014, .023, pixel)) * .7);
  c = mix(c, dark, max(within(x, -.013, .013, wide), within(y, -.014, .014, pixel)));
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
    clearRoom(parallax(p, d), pixel, inside, sky);
    inside = inside * uLamps * mix(1., uLamps, uDay) + sky * uShade;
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
  return mix(c, uShade * vec3(.34, .33, .31) * (.8 + .2 * smoothstep(0., .7, y)) + vec3(.02, .013, .007) * uLamps, within(y, -1., .75, pixel)) * (1. - .5 * smoothstep(3.6, 4.4, y));
}

// Stone paving in the courtyard, lit by the ground floor at night, wet in the rain and white after snow.
vec3 paving(vec3 p, vec3 v, float pixel) {
  float flat_ = pixel / max(abs(v.y), .02), row = floor(p.z / .62), x = p.x + .55 * mod(row, 2.);
  float each = hash(vec2(floor(x / 1.24), row)), fade = smoothstep(1.2, .3, flat_), from = max(max(-p.x + 2., -p.z + 2.6), 0.);
  vec3 lit = uShade * (.42 + .58 * smoothstep(0., 5., max(-p.x, -p.z) + 1.)) + uSunlight * max(uFrom.y, 0.) * smoothstep(6., 7., max(-p.x, -p.z) - uShadow * .5);
  lit += vec3(1., .60, .30) * uLamps * uLamps * .75 / (1. + from * from * .035);
  vec3 c = vec3(.215, .22, .23) * lit * (1. + fade * .16 * (each - .5));
  c *= 1. - .35 * max(within((fract(p.z / .62) - .5) * .62, -.006, .006, flat_), within((fract(x / 1.24) - .5) * 1.24, -.006, .006, flat_));
  c = mix(c, uShade * 1.5 + lit * .3, min(uSettled * .92, 1.));
  float k = 1. - abs(v.y);
  return mix(c * (1. - .4 * uRain), softSky(vec3(v.x, .3, v.z)) + vec3(.10, .06, .03) * uLamps, (.03 + .5 * uRain) * k * k * k);
}

// ---------------------------------------------------------------- the whole view

// Snow lying along a roof edge: how deep it is, and its color.
float bank(float x) { return uSettled * (.05 + .10 * noise(vec2(x * .45, 3.)) + .02 * noise(vec2(x * 3., 8.))); }
vec3 drift(vec3 n) { return mix(vec3(dot(uShade, vec3(.3, .5, .2))), uShade, .35) * mix(1.5, 1.9, uDay) + uSunlight * .8 * max(dot(n, uFrom), 0.) + vec3(.022, .028, .038); }

// The parts of the view a ray can meet. AIR is open sky.
const int AIR = 0, FAR_WING = 1, WALL = 2, CLEAR_END = 3, FROSTED = 4, SOFFIT = 5, SHOPFRONT = 6, FLANK = 7, PAVING = 8, SNOW_END = 9, SNOW_SIDE = 10;

vec3 look(vec3 o, vec3 d, float px) {
  // First find what the ray meets, so only that is drawn.
  int what = AIR;
  float t = 1e4, s = (WING - o.x) / d.x;
  vec3 p, c, v = normalize(d);
  // The far wing behind the frosted side.
  if (s > 0.) { p = o + d * s; if (p.y < CREST && p.y > GROUND && p.z > -14.) { t = s; what = FAR_WING; } }
  // The terracotta wall beside the glass.
  s = (.15 - o.x) / d.x;
  if (s > 0. && s < t) { p = o + d * s; if (p.z > DEEP && p.y > LOW && p.y < ROOF + bank(p.z)) { t = s; what = p.y < ROOF ? WALL : SNOW_END; } }
  // The glass box: the clear end, the frosted side and the underside.
  s = -o.x / d.x;
  if (s > 0. && s < t) { p = o + d * s; if (p.z > 0. && p.z < DEEP && p.y > LOW && p.y < TOP + bank(p.z)) { t = s; what = p.y < TOP ? CLEAR_END : SNOW_END; } }
  s = -o.z / d.z;
  if (s > 0. && s < t) { p = o + d * s; if (p.x > 0. && p.x < LONG && p.y > LOW && p.y < TOP + bank(-p.x)) { t = s; what = p.y < TOP ? FROSTED : SNOW_SIDE; } }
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
  else c = drift(what == SNOW_END ? vec3(-1., 0., 0.) : vec3(0., 0., -1.));
  // Fog takes what is further away first.
  if (uFog > 0.) c = mix(c, mix(uHorizon, uBright, .4), (1. - exp(-min(t, 90.) * length(d) * .012 * uFog)));
  return c;
}

void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  // The part under the frosted glass is blurred anyway, so one sample is enough there.
  int samples = (uUpright ? at.y < .3 : at.x < .47) ? 1 : uSamples;
  float px = 1. / (frame.z * lens.x);
  vec3 c = vec3(0.);
  for (int k = 0; k < samples; k++) {
    vec2 q = gl_FragCoord.xy - .5 + vec2(fract(float(k) * .618 + .5), (float(k) + .5) / float(samples));
    q = (q - frame.xy) / frame.z;
    vec3 s = look(eye, (ahead * lens.x + right * (q.x + lens.y) + vec3(0., q.y + lens.z, 0.)) / lens.x, px);
    c += s / (1. + .30 * max(s.r, max(s.g, s.b)));
  }
  c /= float(samples);
  if (uRain + uSnow > 0.) {
    float a = falling((gl_FragCoord.xy - frame.xy) / frame.z);
    c = mix(c, c * .6 + (uSnow > uRain ? uBright * .9 + mix(.24, .10, uDay) : uHorizon * .5 + .08), a);
  }
  if (!uUpright) c *= mix(mix(.76, 1., uDay), 1., smoothstep(.38, .50, at.x));      // a little darker behind the words
  color = vec4(finish(c, uDay) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
