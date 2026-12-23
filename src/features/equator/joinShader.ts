/* The corner of the Ross School of Business behind the Join page: Blau Hall,
   where East University meets the Monroe mall, always at night. The building
   was modelled in metres from photographs and a laser scan and rendered in
   Blender Cycles. That render is the still, and the drawing reads the very same
   file, so nothing can jump when it takes over. On top go the things that live:
   the sky and the weather over Ann Arbor, rooms that brighten and dim, and
   people walking behind the glass. A small second picture says how much of each
   dot is sky and where snow would lie.
   One unit is a metre. x runs along the glass side, y up and z into the
   building, with the corner of the lower walls at zero. */

import type { Art } from "./art";
import { FALLING } from "./glsl/falling";
import { NOISE } from "./glsl/noise";
import { PEOPLE } from "./glsl/people";
import { MOON, SKY, STAR } from "./glsl/sky";
import { TONE } from "./glsl/tone";
import { UPRIGHT } from "./sky/upright";

// Upright screens have their own still. These two are looked up every time, so
// the drawing sends for the other one when a phone is turned.
const upright = () => matchMedia(UPRIGHT).matches;

export const ART: Art[] = [
  {
    get name() { return upright() ? "uTall" : "uWide"; },
    get file() { return upright() ? "ross-join-portrait" : "ross-join"; },
    shrinks: true,
  },
  { name: "uMask", file: "ross-join-mask" },
  { name: "uPeople", file: "people", shrinks: true },
];

// The picture plane: a direction is AHEAD * LENS + RIGHT * q.x + up * (q.y + LIFT).
// UNIT dots of either still make one unit of q, and q is zero at WIDE_AT and
// TALL_AT, counted from the left and from the bottom.
const PLANE = `
const vec3 EYE = vec3(-16.5, 3.306, -23.), AHEAD = vec3(.65938, 0., .75181), RIGHT = vec3(.75181, 0., -.65938);
const float LENS = .95, LIFT = .255, UNIT = 1152.;
const vec2 WIDE = vec2(2400., 1152.), WIDE_AT = vec2(1884., 576.), TALL = vec2(1170., 1977.), TALL_AT = vec2(585., 1227.);
`;

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform bool uUpright;
uniform vec3 uMoon;
flat out vec3 frame;                       // the dot where q is zero, and the dots in one unit of q
flat out vec3 moon;                        // where it stands, and its size
flat out vec2 finger;                      // the pointer
${PLANE}
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  // The same as object-fit: cover with the object-position in grain.css.
  vec2 size = uUpright ? TALL : WIDE, hold = uUpright ? vec2(.5, 1.) : vec2(.785, .5);
  float k = max(uRes.x / size.x, uRes.y / size.y);
  frame = vec3((uRes - size * k) * hold + (uUpright ? TALL_AT : WIDE_AT) * k, UNIT * k);
  finger = (uPointer * uRes - frame.xy) / frame.z;
  // The moon keeps to the open sky between the words and the building.
  float rim = min(.5 * uRes.x / frame.z - .05, .45);
  moon = uUpright ? vec3(-rim + .04 * uMoon.x, mix(.39, .445, uMoon.y), .015) : vec3(mix(-.58, -.42, uMoon.x), mix(.08, .37, uMoon.y), .0135);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uTouch, uFog, uSettled;
uniform bool uUpright;
uniform sampler2D uWide, uTall, uMask;
flat in vec3 frame;
flat in vec2 finger;
out vec4 color;
${PLANE}${NOISE}${SKY}${MOON}${STAR}${FALLING}${PEOPLE}${TONE}
const float START = 24.;                                        // the second the still shows
// The glass box: where it begins, how wide its panes are, and the floors of its two storeys.
const float BOX_X = -.9, BOX_Z = 1.5, PANE = 1.1875, LOWER = 18.55, UPPER = 22.46;
const float GROUND = -1.2;

vec3 bright(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }     // from the color of a dot to light, near enough
vec3 dot_(vec3 c) { return pow(max(c, 0.), vec3(1. / 2.2)); }

// The still at q. level picks a smaller, softer copy.
vec3 still(vec2 q, float level) {
  return uUpright ? textureLod(uTall, (q * UNIT + TALL_AT) / TALL, level).rgb : textureLod(uWide, (q * UNIT + WIDE_AT) / WIDE, level).rgb;
}
// Three grey pictures at half size stand above each other in one: from the top
// down how much of a dot is sky, how much is ground or a ledge where snow lies,
// and how brightly the lamps light that.
float mask(vec2 q, float row) {
  vec2 at = clamp((q * UNIT + vec2(1884., 576.)) / vec2(2472., 1296.), .001, .999);
  return textureLod(uMask, vec2(at.x, (row + at.y) / 3.), 0.).r;
}
// What the page's film makes of light, as in every live picture of Ross.
vec3 shown(vec3 c) { return finish(c / (1. + .30 * max(c.r, max(c.g, c.b))), 0.); }

// Small sharp stars. Most are faint, and low ones drown in the air.
vec3 stars(vec2 q, float h, float px) {
  vec3 c = vec3(0.);
  for (int i = 0; i < 2; i++) {
    float f = float(i), many = 13. + 17. * f;
    vec2 g = q * many + 7.3 * f, id = floor(g), at = .12 + .76 * vec2(hash(id + 1.7 + f), hash(id + 5.1 + f));
    float pick = hash(id + 11. * f), some = f == 0. ? .30 : .42;
    if (pick > some) continue;
    float size = pick / some, big = 1. - size, away = length(g - id - at) / many;
    float wide = max(px * .62, .00042 + .00030 * big * big), twinkle = 1. + .16 * sin(uTime * (.9 + 1.7 * hash(id + 3.)) + size * 60.) * hash(id + 8.);
    c += mix(vec3(1., .86, .70), vec3(.74, .86, 1.), hash(id + 2.)) * exp(-away * away / (wide * wide)) * (.05 + .95 * big * big * big * big) * (f == 0. ? 1. : .34) * twinkle;
  }
  return c * smoothstep(.05, .42, h) * .95;
}

// Which room of the glass box a point x lies in, on either floor. The walls
// stand every 7.2 m, and the corner room is its own size.
float roomAt(float x, bool upstairs) { float from = upstairs ? 5.1 : 7.5; return x < from ? 0. : 1. + floor((x - from) / 7.2); }

// Lamps dim and come up again over a minute or so, each room in its own time.
float mood(float id) {
  float pace = .07 + .07 * hash(id + .3), turn = 6.28 * hash(id + .7);
  return 1. + .17 * (sin(uTime * pace + turn) - sin(START * pace + turn));
}
// How bright the rooms are behind the glass that a ray meets, next to the still.
float lamps(vec3 d) {
  float s = (BOX_Z - EYE.z) / d.z, end = d.x > 0. ? (BOX_X - EYE.x) / d.x : 0.;
  vec3 p = EYE + d * max(s, end);
  if (d.x > 0. && p.y > 18.6 && p.y < 25. && p.z < 6.9) return mood(roomAt(p.x, p.y > 22.3) + (p.y > 22.3 ? 40. : 20.));
  p = EYE + d * ((3.8 - EYE.z) / d.z);
  if (p.x > 9. && p.y > 10.9 && p.y < 17.4) return mood(floor((p.x - 9. + (p.y > 14.1 ? 2.4 : 0.)) / 4.8) + (p.y > 14.1 ? 80. : 60.));
  return 1.;
}

// People crossing the glass box, half a metre behind the panes, where nothing
// but the bars between them stands in front. From down here the edge of the
// floor hides their feet.
vec4 walkers(vec3 d, float px) {
  const float BEHIND = .55;
  float slope = d.x / d.z, s = (BOX_Z - EYE.z) / d.z;
  vec3 g = EYE + d * s;
  bool upstairs = g.y > 22.3;
  float base = upstairs ? UPPER : LOWER, x = g.x + slope * BEHIND, y = g.y + d.y / d.z * BEHIND - base;
  if (g.x < BOX_X || g.y < base + .10 || y > 2.) return vec4(0.);
  float pixel = s * px, bar = (fract((g.x - BOX_X) / PANE + .5) - .5) * PANE, clear = 1. - smoothstep(-.03 - pixel, -.03 + pixel, bar) * smoothstep(.03 + slope * .14 + pixel, .03 + slope * .14 - pixel, bar);
  vec4 c = vec4(0.);
  for (int i = 0; i < 3; i++) {
    float f = float(i) + (upstairs ? 3. : 0.), way = i == 1 ? -1. : 1.;
    int who = i == 0 ? (upstairs ? 3 : 1) : i == 1 ? (upstairs ? 7 : 5) : (upstairs ? 2 : 0);
    float walked = PERSON[who].y * .94 * (uTime - START), at = mod((f == 0. ? -6. : f == 1. ? 27. : f == 2. ? 21. : f == 3. ? 12. : f == 4. ? 44. : -9.) + way * walked + 4., 60.) - 4.;
    float along = (x - at) * way;
    if (abs(along) > PERSON[who].z + .05) continue;
    vec4 one = person(who, walked, vec2(along, y), max(.02, pixel));
    c = mix(c, vec4(one.rgb, 1.), one.a);
  }
  // Nobody is there in the still, so they come into view with the drawing.
  // The lines printed on the glass veil them, most of all close to the floor.
  return vec4(c.rgb * vec3(1.25, .93, .62), c.a * clear * (.84 - .40 * smoothstep(1.1, 0., g.y - base)) * smoothstep(START + .3, START + 2.5, uTime));
}

// Blue that the still has from a clear evening turns grey under clouds.
vec3 clouded(vec3 l) {
  return mix(l, dot(l, vec3(.3, .5, .2)) * vec3(.92, 1., 1.16), .7 * smoothstep(.55, .95, uCover) * smoothstep(.35, .7, (l.b - l.r) / (l.b + .004)));
}

// The building in the wet paving at a point where the ray meets the ground.
vec3 mirrored(vec3 p, vec3 d) {
  // Damp stone smears what it mirrors upright, and every slab lies a little differently.
  vec2 rough = vec2(noise(p.xz * vec2(1.7, 2.6)), noise(p.xz * vec2(4.1, 2.3) + 9.)) - .5;
  d = vec3(d.x + rough.x * .022, -d.y + rough.y * .06 + .010 * sin(uTime * 2.1 + p.x * 5.) * rough.x, d.z);
  float s = max(-p.x / max(d.x, .01), -p.z / d.z);
  vec3 v = p + d * s - EYE;
  float far = dot(v, AHEAD);
  vec2 q = vec2(dot(v, RIGHT), v.y) / far * LENS - vec2(0., LIFT);
  return s > 0. && d.x > .05 ? clouded(bright(still(clamp(q, vec2(-1.6, -.45), vec2(.43, .55)), 4.))) : uHorizon * .3;
}

void main() {
  vec2 q = (gl_FragCoord.xy - frame.xy) / frame.z;
  vec3 d = AHEAD * LENS + RIGHT * q.x + vec3(0., q.y + LIFT, 0.);
  float px = 1. / (frame.z * LENS), h = d.y / length(d);
  float open = mask(q, 2.), bare = uRain + uSettled > 0. ? mask(q, 1.) : 0.;
  // Drawn a little smaller than it is, the still needs a slightly softer copy.
  vec3 c = still(q, max(log2(UNIT / frame.z) - .35, 0.));
  vec3 haze = mix(uHorizon, uBright, .4);
  // What the still has behind the building: a clear night without its stars and
  // clouds. Then the light from the windows that hangs in the air. Fog and
  // falling snow catch far more of it.
  vec3 plain = shown(mix(vec3(.006, .015, .050), vec3(.038, .078, .150), exp(-max(h, 0.) * vec3(7., 5.6, 3.5)))), halo = max(bright(still(q, 6.5)) - bright(plain), 0.) * vec3(1.14, .91, .82);

  if (open < .98) {
    vec3 l = bright((c - open * plain) / (1. - open));
    float near = uTouch * exp(-dot(q - finger, q - finger) * 22.);
    float inside = smoothstep(.02, .16, l.g), gain = mix(1., lamps(d), inside) * (1. + near * (.22 + .55 * inside));
    // Lamps turned down go warmer.
    if (abs(gain - 1.) > .001) l = l * pow(vec3(gain), vec3(.85, 1.12, 1.3)) / (1. + max(gain - 1., 0.) * l);
    if (uTime > START + .3 && open < .02 && d.x > 0.) { vec4 who = walkers(d, px); l = mix(l, who.rgb, who.a); }
    l = clouded(l);
    // The ground lies in front of the building and its plinth.
    float t = d.y < -.001 ? (GROUND - EYE.y) / d.y : 1e4, wall = d.x > 0. ? max((-6.5 - EYE.x) / d.x, (-5. - EYE.z) / d.z) : 1e4;
    if (uRain > 0. && t < min(wall, 90.)) {
      vec3 p = EYE + d * t;
      float k = 1. - abs(h), pool = .45 + .55 * smoothstep(.35, .65, noise(p.xz * .4));
      l = mix(l, l * .5 + mirrored(p, d) * pool * (.10 + .80 * k * k * k), uRain * bare * smoothstep(90., 50., t));
    }
    if (uFog > 0.) {
      float corner = d.x > 0. ? max(-EYE.x / d.x, -EYE.z / d.z) : 1e4, far = min(min(corner, t), 110.) * length(d);
      l = mix(l, bright(shown(haze)) + halo * .9, 1. - exp(-far * .015 * uFog));
    }
    c = dot_(l);
  }
  if (open > .004) {
    vec3 air = sky(d);
    if (veil < .97 && uFog < .5) air += stars(q, h, 1. / frame.z) * pow(1. - veil, 3.) * smoothstep(1., .7, uCover);
    if (uMoon.z > 0.) air += moonlight(q, 1. / frame.z);
    if (uAge >= 0.) air += shootingStar(q + vec2(-.42, .69), 1. / frame.z) * (1. - veil);
    air = shown(mix(air, haze, .8 * uFog) + halo * (.06 + .50 * uFog + .20 * uSnow + .12 * uRain));
    c = mix(c, air, smoothstep(.0, .985, open));
  }
  // Snow that has settled stands a little above the ledges, so it goes over the
  // sky too. On the ground it is trodden thin in places.
  if (uSettled > 0. && bare > .02) {
    float v = mask(q, 0.), t = d.y < -.001 ? (GROUND - EYE.y) / d.y : 0., far = t > 0. ? min(t, 90.) : 40.;
    vec3 p = EYE + d * t, l = mix(vec3(.030, .046, .078), vec3(1., .74, .50), v) * (.35 + .75 * v) + uBright * (t > 0. ? .55 : 1.7);
    float thin = t > 0. ? .45 * smoothstep(.62, .30, .6 * noise(p.xz * vec2(.32, .55)) + .4 * noise(p.xz * 1.3)) * smoothstep(75., 25., t) : 0.;
    l = mix(l, bright(shown(haze)), 1. - exp(-far * .015 * uFog));
    c = mix(c, dot_(l), bare * (1. - thin) * smoothstep(0., .5, uSettled));
  }
  if (uRain + uSnow > 0.) {
    vec3 l = bright(c);
    c = dot_(mix(l, l * .6 + (uSnow > uRain ? uBright * .7 + .17 : uHorizon * .4 + .05) + halo * .35, falling(q)));
  }
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
