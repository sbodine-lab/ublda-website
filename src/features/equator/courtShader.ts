/* The courtyard of the Ross School of Business from the Garden Walk, for the
   opening of the home page. The court was modelled in metres from photographs,
   plans and a laser scan and rendered in Blender Cycles (see
   docs/design/equator/ross-court.md), once for each light it can stand in: an
   even white sky, the sun in the morning, at midday and in the afternoon, and
   its own lamps. The drawing adds them up in the strength and color of this
   hour, so the building looks like a photograph under any sky.
   On top go the things that live: the sky and what the glass mirrors of it,
   people behind the glass, rain, snow and fog. The big oak is a picture of its
   own, so it moves against the building as the camera does.
   The pictures are laid over the big shapes of the court, so the camera can
   leave the place they were taken from. On the way in to the frosted glass they
   give way to pictures from half way, and those to pictures from right before it.
   One unit is a metre. x runs west along the frosted side from its corner, z
   north along the terracotta and y up from the photographer's eye. */

import { FALLING } from "./glsl/falling";
import { NOISE } from "./glsl/noise";
import { PASSERS } from "./glsl/passers";
import { PEOPLE } from "./glsl/people";
import { ROOMS } from "./glsl/rooms";
import { MOON, SKY, STAR } from "./glsl/sky";
import { TONE } from "./glsl/tone";
import { WEATHER } from "./glsl/weather";

export { courtPictures as ART } from "./courtPictures";

/** Dots the drawing may have on sharp screens. It reads pictures, so it can
    afford more of them than one that works everything out. */
export const MOST_PIXELS = 4_200_000;

// The three cameras of the renders: on the walk, half way in and at the glass. A
// direction is FORWARD * lens + SIDEWAYS * (q.x + shift) + up * (q.y + shift),
// with q a place on the picture plane.
const PLANE = `
const vec3 EYE = vec3(-28.1, 0., -10.84), AHEAD = vec3(.61289, 0., .79017), RIGHT = vec3(-.79017, 0., .61289), LENS = vec3(.95, -.373, .33);
const vec3 EYES[3] = vec3[3](EYE, vec3(-9.55, 5.15, -8.17), vec3(9., 10.3, -5.5));
const vec3 FORWARD[3] = vec3[3](AHEAD, vec3(.49227, 0., .87044), vec3(.09983, 0., .99500));
const vec3 SIDEWAYS[3] = vec3[3](RIGHT, vec3(-.87044, 0., .49227), vec3(-.99500, 0., .09983));
const vec3 LENSES[3] = vec3[3](LENS, vec3(.976, -.276, .165), vec3(1.05, 0., 0.));
`;

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer, uStill;             // uStill: top and height of the still, upright
uniform float uTime, uDive, uTouch, uLamps;
uniform vec3 uMoon;
uniform bool uUpright;
flat out vec3 eye, ahead, right, frame, lens;   // frame: centre and size of the picture. lens: length and shift
flat out vec3 moon;                             // where it stands in the picture, and its size
flat out vec4 lamp, torch;                      // a light that drifts by itself and one that follows the pointer
${PLANE}
vec3 aim(vec2 q) { return ahead * lens.x + right * (q.x + lens.y) + vec3(0., q.y + lens.z, 0.); }
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  float s = (uTime - 20.) * .05, go = smoothstep(0., 1., uDive), turn = smoothstep(.25, 1., uDive);
  // Scrolling glides along the frosted side, then turns to face it.
  eye = mix(EYE, vec3(9., 10.3, -5.5), go) + vec3(.24 * sin(s), .10 * sin(s * .7), 0.) * (1. - .7 * go);
  float yaw = mix(.6597, .10, turn);
  ahead = vec3(sin(yaw), 0., cos(yaw));
  right = vec3(-cos(yaw), 0., sin(yaw));
  lens = mix(LENS, vec3(1.05, 0., 0.), vec3(turn, turn, go));
  // Upright, court.css puts Ross on top of the words. The still it sizes shows 2.5 of the picture plane.
  float size = uUpright ? uStill.y / 2.5 : max(uRes.y, uRes.x * .4286);
  frame = vec3(uUpright ? vec2(.5 * uRes.x, uRes.y - uStill.x - 1.05 * size) : vec2(.75, .5) * uRes, size);
  // The moon comes up behind the terracotta and the oak and crosses over the glass corner.
  float high = min((uRes.y - frame.y) / size - .09, .60), x = mix(.17, -.13, uMoon.x);
  moon = vec3(vec2(x, mix(.12, high, uMoon.y)) + LENS.yz, uUpright ? .019 : .0165);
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
uniform float uTime, uDive, uLate;                              // uLate: 1 once the pictures for the way in are here
uniform vec3 uSunlight, uShade;                                 // light of the sun and of the open sky
uniform float uDay, uShadow, uLamps;                            // daylight, height of the shadow across the courtyard, lit rooms
uniform float uFog, uSettled;                                   // fog, and snow on the ground
uniform bool uUpright;
uniform sampler2D uBySky, uBySun, uByLamps, uMask, uWaySky, uWaySun, uWayLamps, uWayMask;
flat in vec3 eye, ahead, right, frame, lens;
flat in vec4 lamp, torch;
out vec4 color;

const float LOW = 2.8, TOP = 17.2, LONG = 43., DEEP = 3.15, ROOF = 16.2;   // the glass box and the terracotta roof
const float LOWER = 3.85, HALL = 8.65;                                     // floors: a room below, and the study hall up to the glass roof
const float EARTH = -2.05;                                                 // the lawn and the paths
// The middle of the photographed clouds is the middle of the view.
#define SKY_AHEAD vec2(.859, .511)
#define SKY_HAND -1.
// Right before the lens a flake would be a white blot on the building.
#define SNOW_UP_TO 5
#define COLUMNS_SHOWN
${PLANE}${NOISE}${SKY}${MOON}${STAR}${FALLING}${WEATHER}${PEOPLE}${PASSERS}${ROOMS}${TONE}
// How much sun gets past the roofs across the courtyard, which step up and
// down. Low sun only clears them for the top of the wall, and the edge of the
// shadow is soft once the sun is at the horizon. x is along the wall.
float sunlit(float x, float y) {
  float soft = .30 + 4. * smoothstep(.06, .0, uFrom.y);
  float f = fract(x * .058 + .167), s = soft * .03;
  return smoothstep(-soft, soft, y - uShadow - 1.7 * (smoothstep(.55 - s, .55 + s, f) - smoothstep(1. - 2. * s, 1., f)));
}
// The sky without its clouds, as satin surfaces blur it.
vec3 softSky(vec3 v) {
  float near = max(dot(v, uFrom), 0.);
  return mix(mix(uHorizon, uZenith, smoothstep(.0, .72, v.y)), mix(uDim, uBright, .6), min(1.1 * uCover, .9)) + uGlow * .45 * near * near * near;
}
// The number of the tall window that starts before z along the terracotta, or -1,
// and how far past its edge that is. After the third stands a wider pier.
float windowAt(float z, out float past) {
  float bay = z > 13.9 ? floor((z - 19.6) / 2.) : floor((z - 7.8) / 2.1);
  past = z > 13.9 ? z - 19.6 - bay * 2. : z - 7.8 - bay * 2.1;
  return bay < 0. || z > 13.9 && bay > 5. ? -1. : z > 13.9 ? bay + 3. : bay;
}

// ---------------------------------------------------------------- the pictures

// Those from the walk hold the court on top and the oak below it at half the
// size. Wide ones begin with a narrow strip that is squeezed, for what lies far
// to the left behind the words. Their mask has three grey pictures above each
// other: what hides the sky, what the oak hides, and how much open sky the glass
// mirrors. Those for the way in hold the view from half way on top and the one
// at the end below it, and their mask has the same in its red and its green.
const vec2 COURT = vec2(-.66, -.56), COURT_TALL = vec2(-.64, -.56), TREE = vec2(-.26, -.56);
const float UNIT = 1600., UNIT_TALL = 1000., STRIP = 160.;
const vec2 WIDE = vec2(2240., 2320.), TALL = vec2(1280., 1450.), MASK = vec2(2240., 3872.), MASK_TALL = vec2(1280., 2420.);
const vec2 WAY = vec2(-.66, -.5), WAY_TALL = vec2(-.5, -.5), WAY_WIDE = vec2(1386., 1100.), WAY_HIGH = vec2(800., 1040.);
const float WAY_UNIT = 1100., WAY_UNIT_TALL = 800.;
const float LAMPS = 1.5;                                        // what a full dot stands for in the pictures of the lamps

// The same light on one dot: from an even sky, the sun and the lamps. Then
// whether the dot is solid or sky, and how much of the open sky it mirrors.
struct Dot { vec3 sky, sun, lamps; float solid, shine; };
vec3 light(sampler2D from, vec2 uv, float level) { return pow(textureLod(from, uv, level).rgb, vec3(2.2)); }
float mask(vec2 at, float level) { return textureLod(uMask, at / (uUpright ? MASK_TALL : MASK), level).r; }
// Where a camera saw a point that lies this way from it, as on its picture plane.
vec2 shot(int from, vec3 r) { return vec2(dot(r, SIDEWAYS[from]), r.y) / max(dot(r, FORWARD[from]), .01) * LENSES[from].x - LENSES[from].yz; }

Dot blend(Dot a, Dot b, float k) { return Dot(mix(a.sky, b.sky, k), mix(a.sun, b.sun, k), mix(a.lamps, b.lamps, k), mix(a.solid, b.solid, k), mix(a.shine, b.shine, k)); }

Dot fromWalk(vec2 q, float level) {
  // Below its edge lie only the words. The ground goes on there as its mirror image, out of focus.
  float below = COURT.y - q.y;
  if (below > 0.) { q.y = COURT.y + .11 * (1. - exp(-below / .11)); level = max(level, min(1. + 14. * below, 5.)); }
  vec2 at = uUpright ? (q - COURT_TALL) * UNIT_TALL : vec2(q.x < COURT.x ? (q.x - COURT.x) * STRIP / .70 + STRIP : (q.x - COURT.x) * UNIT + STRIP, (q.y - COURT.y) * UNIT);
  // Past its left edge, far behind the words on the widest screens, it goes on in a soft mirror.
  if (at.x < 0.) { level = max(level, min(-at.x * .06, 3.5)); at.x = -at.x; }
  at = clamp(at, vec2(.5 * exp2(level)), (uUpright ? vec2(1280., 960.) : vec2(2240., 1536.)) - .5 * exp2(level));
  vec2 uv = (at + vec2(0., uUpright ? 490. : 784.)) / (uUpright ? TALL : WIDE);
  // Only twigs reach its top, and above it is open sky.
  return Dot(light(uBySky, uv, level), light(uBySun, uv, level), light(uByLamps, uv, level) * LAMPS,
    mask(at + vec2(0., uUpright ? 1460. : 2336.), level) * smoothstep(.395, .355, q.y), mask(at * .5, max(level - 1., 0.)));
}
// How much the pictures for the way in have to say about this place. They fade out at their edges.
float shows(vec2 q) {
  vec2 low = q - (uUpright ? WAY_TALL : WAY), high = (uUpright ? vec2(.5, .8) : vec2(.60, .5)) - q;
  return clamp((min(min(low.x, low.y), min(high.x, high.y)) - .002) / .05, 0., 1.);
}
Dot onTheWay(int from, vec2 q, float level) {
  vec2 size = uUpright ? WAY_HIGH : WAY_WIDE, at = clamp((q - (uUpright ? WAY_TALL : WAY)) * (uUpright ? WAY_UNIT_TALL : WAY_UNIT), vec2(.5 * exp2(level)), size - .5 * exp2(level));
  vec2 uv = (at + vec2(0., from == 1 ? size.y : 0.)) / (size * vec2(1., 2.)), masks = textureLod(uWayMask, uv, level).rg;
  return Dot(light(uWaySky, uv, level), light(uWaySun, uv, level), light(uWayLamps, uv, level) * LAMPS, masks.x, masks.y);
}

// ---------------------------------------------------------------- the shapes under them

// The big shapes of the court. The pictures are laid over them, so they move as
// the building would when the camera does. OUT is whatever lies beyond the court.
const int OUT = 0, CLAY_WALL = 1, END = 2, SIDE = 3, UNDER = 4, STREET = 5, STREET_SIDE = 6, TERRACE = 7, FLOOR = 8;
float face(vec3 o, vec3 d, out int what) {
  float t = 1e4, s = (.15 - o.x) / d.x;
  what = OUT;
  // Each goes on a little over its roof, for the coping, the rail and the snow.
  vec3 p = o + d * s;
  if (s > 0. && p.z > DEEP && p.z < 35. && p.y > 2.5 && p.y < ROOF + .75) { t = s; what = CLAY_WALL; }
  s = -o.x / d.x;
  p = o + d * s;
  if (s > 0. && s < t && p.z > 0. && p.z < DEEP + .1 && p.y > LOW && p.y < TOP + .35) { t = s; what = END; }
  s = -o.z / d.z;
  p = o + d * s;
  if (s > 0. && s < t && p.x > 0. && p.x < LONG && p.y > LOW && p.y < TOP + .35) { t = s; what = SIDE; }
  if (d.y > .16) return t;
  s = (LOW - o.y) / d.y;
  p = o + d * s;
  if (s > 0. && s < t && p.x > 0. && p.x < LONG && p.z > 0. && p.z < 3.5) { t = s; what = UNDER; }
  // It goes up behind the terracotta a little, or a ray could slip through between them.
  s = (.45 - o.x) / d.x;
  p = o + d * s;
  if (s > 0. && s < t && p.z > 3.42 && p.z < 35. && p.y > EARTH && p.y < 2.7) { t = s; what = STREET; }
  s = (3.42 - o.z) / d.z;
  p = o + d * s;
  if (s > 0. && s < t && p.x > .45 && p.x < LONG && p.y > EARTH && p.y < LOW) { t = s; what = STREET_SIDE; }
  s = (.34 - o.z) / d.z;
  p = o + d * s;
  if (s > 0. && s < t && p.x > 1.2 && p.x < 30. && p.y > EARTH && p.y < -.53) { t = s; what = TERRACE; }
  s = (EARTH - o.y) / d.y;
  if (s > 0. && s < t) { t = s; what = FLOOR; }
  return t;
}

// A point of the court as one of the three cameras saw it. ok says how well it did.
Dot from(int camera, vec3 p, int what, float near, out float ok) {
  vec3 r = p - EYES[camera];
  vec2 q = shot(camera, r);
  // Over a roof the camera may have seen the building where there is only what
  // lies behind it by now. The nearest of that is right above. Where the
  // building goes on further up, this camera has nothing to say.
  bool hidden = what == OUT;
  if (hidden) for (int i = 0; i < 6; i++) {
    int first;
    face(EYES[camera], FORWARD[camera] * LENSES[camera].x + SIDEWAYS[camera] * (q.x + LENSES[camera].y) + vec3(0., q.y + LENSES[camera].z, 0.), first);
    if (first == OUT || first == FLOOR) { hidden = false; break; }
    q.y += .012;
  }
  ok = camera == 0 ? 1. : hidden ? 0. : shows(q);
  // From half way, higher up, the glass box hides much of what is under it, and its rim a little more.
  int before;
  if (camera == 1 && what != OUT && p.y < LOW && face(EYES[1], r + vec3(0., .3, 0.), before) < .985) ok = 0.;
  float unit = camera == 0 ? (uUpright ? UNIT_TALL : UNIT) : uUpright ? WAY_UNIT_TALL : WAY_UNIT;
  float level = max(log2(unit / frame.z * near / length(r)) - .25, 0.);
  Dot c;
  if (camera == 0) c = fromWalk(q, level);
  else c = onTheWay(camera, q, level);
  return c;
}

// ---------------------------------------------------------------- light

// Lamps dim and come up again over a minute or so, each room in its own time.
float mood(float id) {
  float pace = .07 + .07 * hash(id + .3), turn = 6.28 * hash(id + .7);
  return 1. + .16 * (sin(uTime * pace + turn) - sin(20. * pace + turn));
}
// Adds the three lights up in their strength and color of this hour.
vec3 lit(Dot c, float sun, float lamps) {
  return c.sky * uShade * mix(.9, 1.22, uDay) + c.sun * uSunlight * 1.75 * sun + c.lamps * vec3(1.16, .90, .74) * 4.4 * uLamps * mix(1., uLamps, .6 * uDay) * lamps;
}

// People are about as deep as they are wide. Someone seen along a wall of glass
// covers more of it than a flat picture of them would, the more so the flatter
// the line of sight. slant is how far that runs along the glass for each metre in.
float seenFrom(float slant) { return min(1. + .42 * abs(slant), 3.2); }

// Tables, the people at them and people going by behind the frosted side, as
// shadows on it: how much light they take at p, where the ray d meets the glass.
float shadows(vec3 p, vec3 d, float pixel, float close) {
  if (p.y < LOWER || p.y > TOP) return 0.;
  bool hall = p.y > HALL;
  float base = hall ? HALL : LOWER, soft = max(.032 + .035 * (length(d) / max(d.z, .15) - 1.), pixel);
  // Facing the glass you look right in. From down the courtyard only what is near it shows.
  vec2 slope = d.xy / max(d.z, .05) * mix(.15, 1., smoothstep(.35, .9, uDive));
  float dark = passers(p.xy - vec2(0., base), slope, seenFrom(d.x / d.z), base, soft);
  if (close > 0.) {
    vec2 q = p.xy + slope * .9 - vec2(0., base);
    float deep = max(-q.y, 0.);
    if (q.y < 2.) dark = max(dark, .93 * close * hallTables(vec2(q.x, base + abs(q.y)), max(soft, .04) + min(deep, .04) + .12 * deep));
  }
  // The slab between the two rooms hides whatever is behind it.
  return dark * (1. - (hall ? smoothstep(.10, .0, p.y - HALL) : max(smoothstep(.55, .42, HALL - p.y), smoothstep(.08, .0, p.y - LOWER))));
}

float far = 0.;                                                 // how far the ray through this pixel went
vec3 court(vec3 o, vec3 d, float px) {
  int what;
  vec3 v = normalize(d), c = vec3(0.);
  float t = face(o, d, what);
  // The walls round the court stand on its ground.
  float edge = min((35. - o.z) / max(d.z, .01), (45.7 - o.x) / max(d.x, .01));
  if (what == OUT || what == FLOOR && t > edge) { t = edge; what = OUT; }
  vec3 p = o + d * t;
  float pixel = t * px, wet = min(uRain * 2., 1.);
  // Close by, rain on the glass bends what is behind it.
  vec4 drop = vec4(0.);
  vec2 bent = vec2(0.);
  if (uRain > 0. && what == SIDE && pixel < .012) {
    drop = beads(p.xy, pixel);
    bent = vec2((threads(p.xy, pixel * .7) - .3) * wet * .05 * smoothstep(.012, .006, pixel) - drop.x * .16, -drop.y * .16);
  }

  // The way in goes from one picture to the next.
  float first = smoothstep(.14, .38, uDive) * uLate, last = smoothstep(.60, .80, uDive) * uLate, k = last > 0. ? last : first, okA = 1., okB = 0.;
  int a = last > 0. ? 1 : 0;
  // What stands behind the terracotta only comes up over its roof on the way. It would show through the sky.
  if (a == 0 && what == OUT && o.x < 0. && o.z - d.z * o.x / max(d.x, .01) > DEEP) k *= smoothstep(.50, .60, uDive);
  vec3 at = p + vec3(bent, 0.);
  Dot is, next;
  if (k > 0.) next = from(a + 1, at, what, t * length(d), okB);
  if (k * okB < 1.) {
    is = from(a, at, what, t * length(d), okA);
    // What neither shows is far off to the side, and the first picture has at least something there.
    if (okA < 1. && okB < 1.) { float any; is = blend(from(0, at, what, t * length(d), any), is, okA); okA = 1.; }
    k = okB * mix(1., k, okA);
  }
  if (k >= 1.) is = next;
  else if (k > 0.) is = blend(is, next, k);
  float solid = smoothstep(.02, .98, is.solid);
  if (solid < 1.) {
    vec3 back = sky(d);
    // Round sunrise and sunset the air is rosy low down on every side.
    back *= mix(vec3(1.), vec3(1.42, 1.04, .84), smoothstep(.16, .0, abs(uFrom.y - .02)) * exp(-max(v.y, 0.) * 2.4));
    back = mix(vec3(dot(back, vec3(.2126, .7152, .0722))), back, 1. - .15 * uDay);
    if (uMoon.z > 0. || uAge >= 0.) {
      vec2 m = vec2(dot(d, RIGHT), d.y) * LENS.x / dot(d, AHEAD);
      if (uMoon.z > 0.) back += moonlight(m, 1. / frame.z);
      if (uAge >= 0.) back += shootingStar(m - vec2(.507, -.36), 1. / frame.z) * (1. - veil);
    }
    c = back * (1. - solid);
  }
  if (solid > 0.) {
    // Low sun only clears the roofs across the courtyard for the top of the walls.
    float sun = what == OUT ? 1. : mix(1., sunlit(.3 * p.x + p.z, p.y), smoothstep(.24, .14, uFrom.y)), lamps = 1., dark = 0.;
    vec3 near = torch.xyz - p;
    float by = torch.w * exp(-dot(near, near) * .035);
    if (what == SIDE) {
      dark = shadows(at, d, pixel, a == 1 ? 1. : k);
      lamps = mood(floor((p.x - 2.33) / 7.4) + (p.y > HALL ? 40. : 20.)) * (1. + 1.2 * by);
    } else if (what == STREET || what == STREET_SIDE) {
      float slant = what == STREET ? d.z / d.x : d.x / d.z;
      dark = passers((what == STREET ? p.zy : p.xy) + vec2(0., .65), vec2(slant, 0.) * .5, seenFrom(slant), 3.1, max(.03, pixel)) * step(-.6, p.y);
      // They walk behind the red pier, never across it.
      dark *= smoothstep(2.4, 1.7, is.sky.r / max(is.sky.b, .001));
      lamps = 1. + .8 * by;
    } else if (what == CLAY_WALL) {
      float past, bay = windowAt(p.z, past);
      if (bay > -.5 && past < 1.1) lamps = mood(bay * 3. + step(8.3, p.y)) * (1. + .8 * by);
    } else if (what == END) lamps = mood(p.y > HALL ? 7.3 : 9.1) * (1. + .8 * by);
    // High sun on the frosted glass is silver.
    if (what == SIDE) is.sun *= mix(vec3(1.), vec3(.76, .86, 1.), smoothstep(.10, .35, uFrom.y) * uDay);
    // Out in the snow the lamps' light fades and turns cold away from the building.
    float cold = what == FLOOR ? uSettled * (1. - uDay) : 0.;
    if (cold > 0.) lamps *= 1. - .40 * cold * smoothstep(7., 22., length(p.xz - vec2(2., 3.)));
    vec3 l = lit(is, sun, lamps) * (1. - dark * mix(.93, .66, uDay));
    if (cold > 0.) l *= mix(vec3(1.), vec3(.84, .96, 1.22), cold);
    // The lights that drift and follow the pointer.
    if (what > OUT && what < FLOOR) for (int i = 0; i < 2; i++) {
      vec4 one = i == 0 ? lamp : torch;
      if (one.w < .01) continue;
      vec3 to = one.xyz - p;
      float away = dot(to, to), facing = max(what == SIDE || what == STREET_SIDE ? -to.z : -to.x, 0.) / sqrt(away);
      l += is.sky * mix(vec3(1.5, 1., .55), vec3(2.2, 1.7, 1.1), uDay) * (i == 0 ? 2.2 : 5.) * one.w * facing / (4. + away);
    }
    // Glass mirrors the sky that is over it now.
    if (what > OUT && what != UNDER && what < FLOOR && is.shine > .012)
      l += sky(reflect(v, what == SIDE || what == STREET_SIDE ? vec3(0., 0., -1.) : vec3(-1., 0., 0.))) * is.shine * mix(1.4, 1., uDay);
    // People at the clear end are shadows without a color too, whatever the glass mirrors.
    if (what == END && p.y > HALL && p.y < HALL + 2.4) { float grey = dot(l, vec3(.2126, .7152, .0722)); l = mix(vec3(grey) * .7, l, smoothstep(.06, .22, grey)); }
    if (uRain > 0.) {
      if (what == CLAY_WALL) l *= mix(vec3(1.), vec3(.74, .68, .66), wet * step(LOW, p.y));
      // The walk, the path along the building and the terrace are stone. The rest is grass and ivy.
      else if (what == FLOOR && (p.z < -6.4 || p.x > -2.7 && (p.x < .4 || p.z > -1.3))) l = wetStone(l, p, v, pixel);
      else if (what == FLOOR) l *= 1. - .25 * wet;
      if (drop.z > 0.) {
        // A drop is dark round its rim. It catches the sky at the top and gathers what it sees at the bottom.
        float rim = dot(drop.xy, drop.xy);
        l *= 1. - .50 * rim * rim * drop.z * (1. - .6 * drop.w);
        l += (uBright * .40 + .01) * smoothstep(.34, .10, length(drop.xy - vec2(-.25, .42))) * drop.z * (1. - drop.w) + l * .8 * smoothstep(.2, .9, -drop.y) * drop.z;
      }
    }
    c += l * solid;
  }
  // The gaps over a roof are as open as the sky past the whole court.
  bool thick = uFog + uRain + uSnow > 0., open = solid < .5;
  if (open) t = 95.;
  far = min(t, 95.) * length(d);
  if (thick) c = mix(c, airColor(v.y), haze(far, o.y + .5 * d.y * min(t, 95.)) * (open ? mix(smoothstep(.55, .05, v.y) * .7, 1., min(uFog * 1.6, 1.)) : 1.));

  // The oak stands in front, on a sheet of its own through its trunk.
  t = dot(vec3(-12.7, 0., 8.) - o, AHEAD) / dot(d, AHEAD);
  if (t > .5) {
    vec2 q = shot(0, o + d * t - EYE);
    // Its twigs stir a little, more in the wind and further out.
    float loose = smoothstep(-.12, .30, q.y) + .5 * smoothstep(.10, .40, abs(q.x - .36));
    q += loose * (.0007 + .0022 * uWind) * vec2(sin(uTime * 1.1 + q.x * 9. + q.y * 5.) + .6 * sin(uTime * 2.3 + q.y * 23. + q.x * 17.), .5 * sin(uTime * 1.4 + q.x * 15.));
    vec2 g = q - TREE;
    if (g.x > .001 && g.x < .919 && g.y > .001 && g.y < .979) {
      float unit = uUpright ? UNIT_TALL : UNIT, level = max(log2(unit / frame.z * t / 24.3) - .25, 0.);
      // Thin twigs are only partly in a dot, and would fade away against a bright sky.
      float cover = 1. - pow(1. - clamp(1.02 * mask(g * unit + vec2(0., uUpright ? 480. : 768.), level) - .02, 0., 1.), 1.7);
      if (cover > 0.) {
        vec2 uv = g * unit * .5 / (uUpright ? TALL : WIDE);
        level = max(level - 1., 0.);
        Dot tree = Dot(light(uBySky, uv, level), light(uBySun, uv, level), light(uByLamps, uv, level) * LAMPS, 1., 0.);
        vec3 oak = mix(vec3(1.), vec3(.88, .97, 1.14), uSettled * (1. - uDay)) * lit(tree, mix(1., smoothstep(-2.5, 2.5, q.y * 24. + 8. - uShadow), smoothstep(.24, .14, uFrom.y)), 1.) * mix(1., .72, wet * step(uSettled, .3));
        // The small trees stand nearer than the oak does, always before what is behind them.
        if (thick) { float to = min(t * length(d), .9 * far); oak = mix(oak, airColor(v.y), haze(to, o.y + .5 * v.y * to)); }
        // Right before the lens it would be a blur, so it is gone by then.
        cover *= smoothstep(4., 9., t);
        c = mix(c, oak, cover);
        far = mix(far, min(far, t * length(d)), cover);
      }
    }
  }
  return c;
}

void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  float px = 1. / (frame.z * lens.x);
  vec2 across_ = ((gl_FragCoord.xy - frame.xy) / frame.z + lens.yz) / lens.x;
  vec3 way = ahead + right * across_.x + vec3(0., across_.y, 0.);
  if (uFog > 0.) drifting(eye, way);
  vec3 c = court(eye, way, px);
  c /= 1. + .30 * max(c.r, max(c.g, c.b));
  if (uFog + uRain + uSnow > 0.) {
    vec3 glow = halos(eye, normalize(way), far);
    c += glow / (1. + .30 * max(c.r, c.g)) * (1. - .5 * c);
    // Where the page lies over the picture blurred, only the near flakes still show.
    if (uRain + uSnow > 0.) c = throughFall(c, eye, way, across_, vec2(dot(eye, right), eye.y), px, far / length(way), uUpright ? at.y < .25 : at.x < .45);
  }
  if (!uUpright) c *= mix(mix(.76, 1., uDay), 1., smoothstep(.38, .50, at.x));      // a little darker behind the words
  color = vec4(finish(c, uDay) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
