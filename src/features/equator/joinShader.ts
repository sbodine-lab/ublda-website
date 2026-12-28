/* The corner of the Ross School of Business behind the Join page: Blau Hall,
   where East University meets the Monroe mall. The building was modelled in
   metres from photographs and a laser scan and rendered in Blender Cycles, once
   by its lamps and once under an even white sky. The drawing mixes the two for
   the hour, so it is always the same time and weather here as on the home page.
   On top go the things that live: the sky over Ann Arbor, rooms that brighten
   and dim, and people walking behind the glass, as shadows. A third picture
   says how much of each dot is sky, where snow would lie and where the morning
   sun falls.
   One unit is a metre. x runs along the glass side, y up and z into the
   building, with the corner of the lower walls at zero. The glass side faces
   north and the end faces east, so x runs west and z south. */

import type { Art } from "./art";
import { FALLING } from "./glsl/falling";
import { NOISE } from "./glsl/noise";
import { PEOPLE } from "./glsl/people";
import { MOON, SKY, STAR } from "./glsl/sky";
import { TONE } from "./glsl/tone";
import { UPRIGHT } from "./sky/upright";

// Upright screens have their own pictures. These are looked up every time, so
// the drawing sends for the others when a phone is turned.
const upright = () => matchMedia(UPRIGHT).matches;
const lit = (by: "Lamps" | "Sky"): Art => ({
  get name() { return `u${by}${upright() ? "Tall" : "Wide"}`; },
  get file() { return `ross-join-${by.toLowerCase()}${upright() ? "-portrait" : ""}`; },
  shrinks: true,
});

export const ART: Art[] = [
  lit("Lamps"),
  lit("Sky"),
  { name: "uMask", file: "ross-join-mask", shrinks: true },
  { name: "uPeople", file: "people", shrinks: true, grey: true },
];

export const SHARE = (wide: number, tall: number, upright: boolean) =>
  Math.max(wide / (upright ? 1170 : 2400), tall / (upright ? 1977 : 1152));

// The picture plane: a direction is AHEAD * LENS + RIGHT * q.x + up * (q.y + LIFT).
// UNIT dots of any picture make one unit of q, and q is zero at WIDE_AT and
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
uniform float uTime, uDive;
flat out vec3 frame;                       // the dot where q is zero, and the dots in one unit of q
flat out vec3 near;                        // the same for the building, once the camera has moved closer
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
  // The camera drifts towards the glass box and back, and goes on closer as
  // the page scrolls. The sky is too far away to grow with the building.
  vec2 box = uUpright ? vec2(.02, .33) : vec2(-.03, .27);
  float closer = 1. + .028 * (1. - cos((uTime - 24.) * .11)) + .30 * uDive * uDive * (3. - 2. * uDive);
  near = vec3(frame.xy + box * frame.z * (1. - closer), frame.z * closer);
  finger = (uPointer * uRes - near.xy) / near.z;
  // The moon keeps to the open sky between the words and the building.
  float rim = min(.5 * uRes.x / frame.z - .05, .45);
  moon = uUpright ? vec3(-rim + .04 * uMoon.x, mix(.39, .445, uMoon.y), .015) : vec3(mix(-.58, -.42, uMoon.x), mix(.08, .37, uMoon.y), .0135);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
// The panes cover half of the picture, so the rest has to show the snow.
#define SNOWFALL min(uSnow * 2.4 + .06, 1.)
// Right before the lens a flake would be a white blot on the building.
#define SNOW_UP_TO 5
uniform vec2 uRes;
uniform float uTime, uTouch, uFog, uSettled;
uniform vec3 uSunlight, uShade;                                 // light of the sun and of the open sky
uniform float uDay, uShadow, uLamps;                            // daylight, height of the shadow across the street, lit rooms
uniform bool uUpright;
uniform sampler2D uLampsWide, uLampsTall, uSkyWide, uSkyTall, uMask;
flat in vec3 frame, near;
flat in vec2 finger;
out vec4 color;
// The middle of the photographed clouds stands a little left of the building.
#define SKY_AHEAD vec2(0.342, -0.940)
#define SKY_HAND -1.
${PLANE}${NOISE}${SKY}${MOON}${STAR}${FALLING}${PEOPLE}${TONE}
const float START = 24.;                                        // the second the still shows
// The glass box: where it begins, how wide its panes are, and the floors of its two storeys.
const float BOX_X = -.9, BOX_Z = 1.5, BOX_BACK = 6.9, BOX_LOW = 17.4, BOX_TOP = 25., PANE = 1.1875, LOWER = 18.55, UPPER = 22.46;
const float GROUND = -1.2;

// The building at q by its own lamps, and by a white sky. The pictures are kept
// as (light / scale) ^ (1 / 2.2). level picks a smaller, softer copy.
vec2 place(vec2 q) { return uUpright ? (q * UNIT + TALL_AT) / TALL : (q * UNIT + WIDE_AT) / WIDE; }
// A light copy (lighter.ts) has fewer dots. Levels are counted from the full
// picture, and the copy begins at this one.
float least;
vec3 byLamps(vec2 q, float level) { vec2 at = place(q); level -= least; return pow(uUpright ? textureLod(uLampsTall, at, level).rgb : textureLod(uLampsWide, at, level).rgb, vec3(2.2)) * 3.; }
vec3 bySky(vec2 q, float level) { vec2 at = place(q); level -= least; return pow(uUpright ? textureLod(uSkyTall, at, level).rgb : textureLod(uSkyWide, at, level).rgb, vec3(2.2)); }
// Four grey pictures at half size stand above each other in one: from the top
// down how much of a dot is sky, how much is ground or a ledge where snow lies,
// how brightly the lamps light that, and how much more the morning sun lights a
// place than the sky does.
float mask(vec2 q, float row, float level) {
  vec2 at = clamp((q * UNIT + vec2(1884., 576.)) / vec2(2472., 1296.), .001, .999);
  return textureLod(uMask, vec2(at.x, (row + at.y) / 4.), level - least).r;
}
// The sky in a direction. Its sun moves by the compass, with z to the north.
vec3 air(vec3 d) { return sky(vec3(d.xy, -d.z)); }
// What the page's film makes of light, as in every live picture of Ross.
vec3 shown(vec3 c) { return finish(c / (1. + .30 * max(c.r, max(c.g, c.b))), uDay); }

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
// but the bars between them stands in front. As on the home page they are few,
// slow and only faint shadows on the lit glass, and this is how dark. From down
// here the edge of the floor hides their feet.
float walkers(vec3 d, float px) {
  const float BEHIND = .55;
  float slope = d.x / d.z, s = (BOX_Z - EYE.z) / d.z;
  vec3 g = EYE + d * s;
  bool upstairs = g.y > 22.3;
  float base = upstairs ? UPPER : LOWER, x = g.x + slope * BEHIND, y = g.y + d.y / d.z * BEHIND - base;
  if (g.x < BOX_X || g.y < base + .10 || y > 2.) return 0.;
  float pixel = s * px, bar = (fract((g.x - BOX_X) / PANE + .5) - .5) * PANE, clear = 1. - smoothstep(-.03 - pixel, -.03 + pixel, bar) * smoothstep(.03 + slope * .14 + pixel, .03 + slope * .14 - pixel, bar);
  float dark = 0.;
  for (int i = 0; i < 2; i++) {
    float f = float(i) + (upstairs ? 3. : 0.), way = i == 1 ? -1. : 1.;
    int who = i == 0 ? (upstairs ? 3 : 1) : (upstairs ? 7 : 5);
    float walked = PERSON[who].y * .52 * (uTime - START), at = mod((f == 0. ? -4. : f == 1. ? 27. : f == 3. ? 12. : 40.) + way * walked + 4., 60.) - 4.;
    float along = (x - at) * way;
    if (abs(along) > PERSON[who].z + .16) continue;
    dark = max(dark, person(who, walked, vec2(along, y), max(.06, pixel)));
  }
  // Nobody is there in the still, so they come into view with the drawing.
  // The lines printed on the glass veil them, most of all close to the floor.
  return dark * clear * (.60 - .18 * smoothstep(1.1, 0., g.y - base)) * smoothstep(START + .3, START + 2.5, uTime);
}

// What the glass box mirrors at a point the ray d meets, and how much of it: the
// real sky, clouds and all, in the place of the white one it was rendered under.
vec3 mirrorOf(vec3 d) {
  float s = (BOX_Z - EYE.z) / d.z, end = (BOX_X - EYE.x) / d.x;
  bool side = s > end;
  vec3 p = EYE + d * max(s, end);
  if (d.x <= 0. || p.y < BOX_LOW || p.y > BOX_TOP || (!side && p.z > BOX_BACK)) return vec3(0.);
  // No two panes stand quite in one plane.
  float pane = floor(((side ? p.x : p.z + 40.) - BOX_X) / PANE), row = p.y < 18.6 ? 0. : p.y < 22.36 ? 1. : 2.;
  vec3 v = normalize(d), r = side ? vec3(v.xy, -v.z) : vec3(-v.x, v.yz);
  r.xy += (vec2(hash(vec2(pane, row)), hash(vec2(pane, row + 5.))) - .5) * vec2(.030, .022);
  float k = 1. - abs(side ? v.z : v.x);
  return (air(r) - uShade * 1.6) * (.12 + .75 * pow(k, 4.2));
}

// The light of the building at q, seen along d: its lamps, the sky and the sun.
// gain turns the lamps up or down.
vec3 building(vec2 q, vec3 d, float level, float gain) {
  vec3 lamps = byLamps(q, level), sky = bySky(q, level);
  // Lamps turned down go warmer.
  if (abs(gain - 1.) > .001) lamps = lamps * pow(vec3(gain), vec3(.85, 1.12, 1.3)) / (1. + max(gain - 1., 0.) * lamps);
  vec3 c = lamps * uLamps * mix(1., uLamps, uDay) + sky * uShade * 1.6;
  // In the morning the sun comes down the street onto the end of the building.
  float morning = uDay * smoothstep(-.02, .35, -uFrom.x);
  if (morning > 0.) {
    float m = mask(q, 0., 0.), y = d.x > 0. ? max(EYE.y - d.y / d.x * EYE.x, GROUND) : GROUND;
    c += sky * m * m * 4. * uSunlight * 1.25 * morning * smoothstep(-1.5, 1.5, y - uShadow);
  }
  return c;
}

// The building in the wet paving at a point where the ray meets the ground.
vec3 mirrored(vec3 p, vec3 d) {
  // Damp stone smears what it mirrors upright, and every slab lies a little differently.
  vec2 rough = vec2(noise(p.xz * vec2(1.7, 2.6)), noise(p.xz * vec2(4.1, 2.3) + 9.)) - .5;
  d = vec3(d.x + rough.x * .022, -d.y + rough.y * .06 + .010 * sin(uTime * 2.1 + p.x * 5.) * rough.x, d.z);
  // It meets the building, or else the houses down the street.
  float s = max(-p.x / max(d.x, .001), -p.z / d.z);
  if (p.z + d.z * s > 40.) s = (95. - p.z) / d.z;
  vec3 v = p + d * s - EYE;
  vec2 q = clamp(vec2(dot(v, RIGHT), v.y) / dot(v, AHEAD) * LENS - vec2(0., LIFT), vec2(-1.6, -.45), vec2(.43, .55));
  return mix(byLamps(q, 4.) * uLamps + bySky(q, 4.) * uShade * 1.6, uHorizon * mix(.3, .7, uDay), mask(q, 3., 3.));
}

void main() {
  least = log2(uUpright ? TALL.x / float(textureSize(uSkyTall, 0).x) : WIDE.x / float(textureSize(uSkyWide, 0).x));
  // Where the dot is on the building, and in the air and the sky.
  vec2 q = (gl_FragCoord.xy - near.xy) / near.z, far_ = (gl_FragCoord.xy - frame.xy) / frame.z;
  vec3 d = AHEAD * LENS + RIGHT * q.x + vec3(0., q.y + LIFT, 0.), up_ = AHEAD * LENS + RIGHT * far_.x + vec3(0., far_.y + LIFT, 0.);
  float px = 1. / (near.z * LENS), h = up_.y / length(up_);
  float open = smoothstep(.0, .985, mask(q, 3., 0.)), bare = uRain + uSettled > 0. ? mask(q, 2., 0.) : 0.;
  // Drawn a little smaller than they are, the pictures need slightly softer copies.
  float level = max(log2(UNIT / near.z) - .35, 0.);
  vec3 haze = mix(uHorizon, uBright, .4), l = vec3(0.);
  // The light from the windows that hangs in the air. Fog and falling snow catch far more of it.
  vec3 halo = byLamps(q, 6.5) * (1. - mask(q, 3., 5.)) * vec3(1.14, .91, .82) * uLamps * (1. - .8 * uDay);

  if (open < .999) {
    float glow = uTouch * exp(-dot(q - finger, q - finger) * 22.), inside = smoothstep(.02, .16, byLamps(q, level).g);
    l = building(q, d, level, mix(1., lamps(d), inside) * (1. + glow * (.22 + .55 * inside)));
    if (open < .02 && d.x > 0.) {
      l = max(l + mirrorOf(d), 0.);
      if (uTime > START + .3) l *= 1. - walkers(d, px) * mix(1., .8, uDay);
    }
    // The ground lies in front of the building and its plinth.
    float t = d.y < -.001 ? (GROUND - EYE.y) / d.y : 1e4, wall = d.x > 0. ? max((-6.5 - EYE.x) / d.x, (-5. - EYE.z) / d.z) : 1e4;
    if (uRain > 0. && t < min(wall, 90.)) {
      vec3 p = EYE + d * t;
      float k = 1. - abs(d.y / length(d)), pool = .45 + .55 * smoothstep(.35, .65, noise(p.xz * .4));
      l = mix(l, l * .5 + mirrored(p, d) * pool * (.10 + .80 * k * k * k), uRain * bare * smoothstep(90., 50., t));
    }
    // By day even clear air pales the houses down the street a little.
    float corner = d.x > 0. ? max(-EYE.x / d.x, -EYE.z / d.z) : 1e4, far = min(min(corner, t), 110.) * length(d);
    l = mix(l, haze + halo * .9, 1. - exp(-far * (.015 * uFog + .0008 * uDay)));
  }
  if (open > .001) {
    vec3 up = air(up_);
    if (veil < .97 && uFog < .5 && uDay < .3) up += stars(far_, h, 1. / frame.z) * pow(1. - veil, 3.) * smoothstep(1., .7, uCover) * smoothstep(.12, .0, uDay);
    if (uMoon.z > 0.) up += moonlight(far_, 1. / frame.z);
    if (uAge >= 0.) up += shootingStar(far_ + vec2(-.42, .69), 1. / frame.z) * (1. - veil);
    l = mix(l, mix(up, haze, .8 * uFog) + halo * (.06 + .50 * uFog + .20 * uSnow + .12 * uRain), open);
  }
  // Snow that has settled stands a little above the ledges, so it goes over the
  // sky too. On the ground it is trodden thin in places.
  if (uSettled > 0. && bare > .02) {
    float v = mask(q, 1., 0.), t = d.y < -.001 ? (GROUND - EYE.y) / d.y : 0., far = t > 0. ? min(t, 90.) : 40.;
    vec3 p = EYE + d * t, white = mix(vec3(dot(uShade, vec3(.3, .5, .2))), uShade, .6);
    vec3 snow = mix(vec3(0.), vec3(1., .74, .50), v) * (.35 + .75 * v) * uLamps * (1. - .7 * uDay) + white * mix(t > 0. ? .9 : 1.6, 1.7, uDay);
    float thin = t > 0. ? .45 * smoothstep(.62, .30, .6 * noise(p.xz * vec2(.32, .55)) + .4 * noise(p.xz * 1.3)) * smoothstep(75., 25., t) : 0.;
    snow = mix(snow, haze, 1. - exp(-far * .015 * uFog));
    l = mix(l, snow, bare * (1. - thin) * smoothstep(0., .5, uSettled));
  }
  if (uRain + uSnow > 0.) {
    vec3 white = mix(vec3(dot(uShade, vec3(.3, .5, .2))), uShade, .55), drop = uHorizon * mix(.4, .5, uDay) + .05 * (1. - uDay);
    // Against a cloud a flake is the darker of the two, a soft blue-gray.
    vec3 flake = white * mix(2.2, 1.35, uDay) + .10 * (1. - uDay), against = l * vec3(.60, .66, .76);
    float pale = uDay * smoothstep(.45, 1.05, dot(l, vec3(.3, .5, .2)) / max(dot(flake, vec3(.3, .5, .2)), .01));
    l = mix(l, (uSnow > uRain ? mix(l * mix(.6, .3, uDay) + flake, against, pale) : l * mix(.6, .4, uDay) + drop) + halo * .35, falling(far_));
  }
  color = vec4(shown(l) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
