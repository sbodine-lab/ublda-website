/* The Winter Garden inside Ross, looking south along the hall, under the sky
   outside. It is modelled and rendered in Blender in two layers: the room, and
   the columns, fins and blades that stand in it. The pictures hold how much each
   kind of light reaches every point, so the hour and the weather color them here.
   The room is laid back onto its own floor, walls and roof, which lets the eye
   move through it as the page scrolls. Lengths are in metres: x runs west, y up
   and z south, away from the eye. docs/design/equator/about.md has the rest. */

import type { Art } from "./art";
import { NOISE } from "./glsl/noise";
import { MOON, SKY, STAR } from "./glsl/sky";
import { TONE } from "./glsl/tone";
import { UPRIGHT } from "./sky/upright";

const upright = () => matchMedia(UPRIGHT).matches;
const picture = (name: string, file: string): Art => ({
  name,
  get file() { return `garden-${file}${upright() ? "-portrait" : ""}`; },
  shrinks: true,
});

export const ART: Art[] = [
  picture("uRoomDay", "shell-day"),
  picture("uRoomLamps", "shell-lamps"),
  picture("uRoomMasks", "shell-masks"),
  picture("uTallDay", "tall-day"),
  picture("uTallLamps", "tall-lamps"),
  picture("uTallMasks", "tall-masks"),
];

export const SHARE = (wide: number, tall: number, upright: boolean) => {
  const [w, h, dots] = upright ? [0.4, 0.56, 960] : [0.88, 0.55, 1200];
  return tall / (2 * Math.min(h, (w * tall) / wide)) / dots;
};

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uDive, uDay, uCover, uRain, uSnow, uFog;
uniform vec3 uFrom, uMoon, uHorizon, uZenith, uGlow, uShade, uSunlight, uBright, uDim;
uniform bool uUpright;
out vec2 at;                                 // where we look: right and up, one metre ahead
flat out float pixel;                        // how much of that a pixel spans
flat out vec3 eye, moon;                     // moon: its place and size
flat out vec3 daylight, noon, late, lamps;   // each light in the room
flat out float open;                         // how far the camera opens for the sky
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
// The hue of a light at another strength. Eyes get used to a tint, so some of it goes.
vec3 hue(vec3 c, float strength, float keep) { return strength * mix(vec3(1.), c / max(luma(c), 1e-4), keep); }
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.;
  gl_Position = vec4(p, 0., 1.);
  float aspect = uRes.x / uRes.y;
  // How much of the hall a window shows. The still pictures are cut the same way.
  vec4 view = uUpright ? vec4(-.03, .42, .40, .56) : vec4(0., .37, .88, .55);
  vec2 size = aspect > view.z / view.w ? vec2(view.z, view.z / aspect) : vec2(view.w * aspect, view.w);
  view.y += (view.w - size.y) * .25;
  // The eye walks forward while the page scrolls, and sways a little by itself.
  float k = uDive * uDive * (3. - 2. * uDive) * .5 + uDive * .5;
  vec2 lean = vec2(sin(uTime * .19), sin(uTime * .26)) * .03 + (uPointer - vec2(.8, .5)) * vec2(.35, .12);
  // A narrow window starts further back, so it sees as much of the hall.
  eye = (uUpright ? mix(vec3(-.9, 1.6, -.6), vec3(-.4, 1.9, 3.8), k) : mix(vec3(0., 1.6, 2.), vec3(.3, 1.9, 6.6), k)) + vec3(lean, 0.);
  at = view.xy + p * size;
  pixel = 2. * size.y / uRes.y;

  // uFrom has x to the west and z to the north. By night it isn't the sun.
  float height = uDay < .06 ? mix(-12., -4., smoothstep(.0, .06, uDay)) : degrees(asin(clamp(uFrom.y, 0., 1.)));
  float low = smoothstep(-4., 2., height), up = smoothstep(2., 14., height), top = smoothstep(14., 40., height);
  float grey = max(smoothstep(.6, 1., uCover), uFog), wet = max(uRain, max(uSnow * .3, uFog * .3));
  float early = low * (1. - up), dim = grey * early;
  open = mix(mix(.8, .95, low), 1.6, up) * (1. - .2 * grey * uDay) * (1. + 1.2 * dim);
  vec3 cloud = .5 * (uDim + uBright);
  vec3 over = .55 * uZenith + .45 * uHorizon + .5 * uShade + cloud * (.1 + .6 * uCover);
  float strength = mix(mix(mix(.02, .12, smoothstep(-12., -4., height)), 1.1, low), 2.4, up) * (1. - .1 * grey) * (1. - .22 * wet) * (1. + .6 * dim);
  daylight = hue(over, strength, mix(.7, .38, uDay));
  // The east wing hides the morning sun. It comes in high at noon and low from the west.
  float bearing = degrees(atan(-uFrom.x, uFrom.z));              // 0 north, 90 east, so west is negative
  if (bearing < 0.) bearing += 360.;
  float day = step(.06, uDay);
  noon = hue(uSunlight, luma(uSunlight), .7) * 1.1 * day * smoothstep(26., 42., height) * smoothstep(130., 165., bearing) * smoothstep(262., 222., bearing);
  late = hue(uSunlight, luma(uSunlight), .75) * 1.5 * day * smoothstep(188., 222., bearing) * smoothstep(-1., 3., height) * smoothstep(50., 34., height);
  // Warm lamps by day and a whiter light once they are all there is.
  lamps = mix(vec3(.93, 1., 1.1), vec3(1.), max(low, .3)) * (mix(mix(1.05, .5, low), .30, up) + .12 * grey * uDay + .15 * dim);
  // The moon stands where it is, over the south end of the hall, while the roof is under it.
  float climb = radians(60. * pow(uMoon.y, 1. / .7)), east = 1. - 2. * uMoon.x, side = east / max(cos(climb), .05);
  float ahead = sqrt(max(1. - side * side, 0.)) * cos(climb);
  moon = vec3(-east / max(ahead, .05), sin(climb) / max(ahead, .05), .017);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uRoomDay, uRoomLamps, uRoomMasks, uTallDay, uTallLamps, uTallMasks;
uniform float uTime, uDay, uRain, uSnow, uFog, uSettled;
uniform bool uUpright;
in vec2 at;
flat in float pixel, open;
flat in vec3 eye, daylight, noon, late, lamps;
out vec4 color;
${NOISE}${SKY}${MOON}${STAR}${TONE}
const vec3 FROM = vec3(0., 1.6, 2.);                              // where the pictures were taken
const float ROOF = 15.17, BAY = 5.1, TABLES = 23.;
float per;                                                        // dots of a picture in one unit of the view
float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

// Where a point of the room is in the pictures, and which sharpness suits it.
vec2 seen(vec3 p) { return (p.xy - FROM.xy) / (p.z - FROM.z); }
vec2 on(vec2 q) { return uUpright ? vec2((q.x + .58) / 1.16, (q.y + .2) / 1.6) : vec2((q.x + .95) / 1.9, (q.y + .2) / 1.6); }
float level(vec3 p) { return log2(pixel * (p.z - eye.z) / (p.z - FROM.z) * per) - .35; }
float mask(sampler2D masks, vec2 uv, float which, float l) { return textureLod(masks, vec2((clamp(uv.x, .002, .998) + which) / 3., uv.y), l).r; }
vec3 lit(sampler2D day, sampler2D lamp, sampler2D masks, vec2 uv, float l) {
  vec3 d = textureLod(day, uv, l).rgb, w = textureLod(lamp, uv, l - .4).rgb;
  d *= d * .5;
  float a = mask(masks, uv, 1., l), b = mask(masks, uv, 2., l);
  return d * daylight + d / max(luma(d), .003) * (a * a * noon + b * b * late) * 3. + w * w * .8 * lamps;
}

// The room behind everything that stands in it: how far along the ray it is.
float room(vec3 d) {
  float t = (39.2 - eye.z) / d.z;
  if (d.y < 0.) t = min(t, -eye.y / d.y);
  else t = min(t, (14.6 - eye.y) / max(d.y, 1e-4));
  // The tables stand up from the floor.
  float tables = (TABLES - eye.z) / d.z, y = eye.y + tables * d.y;
  if (y < 1.1 && y > 0. && abs(eye.x + tables * d.x - .2) < 3.9) t = min(t, tables);
  if (d.x < 0.) return min(t, (-10.55 - eye.x) / d.x);
  // On the west side a gallery stands out from the wall below it and the one above.
  float x = max(d.x, 1e-4), gallery = (5.75 - eye.x) / x;
  y = eye.y + gallery * d.y;
  if (y > 4.5 && y < 6.4) return min(t, gallery);
  return min(t, ((y > 6.4 ? 7.05 : 8.35) - eye.x) / x);
}

// What stands in the hall, from the nearest to the farthest, laid over c.
vec4 held;                                                        // color so far, and what still shows through
void stand(vec3 p) {
  vec2 uv = on(seen(p));
  if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return;
  float l = max(level(p), 0.), a = mask(uTallMasks, uv, 0., l);
  if (a < .004) return;
  held.rgb += held.a * lit(uTallDay, uTallLamps, uTallMasks, uv, l);
  held.a *= 1. - a;
}
void standing(vec3 d) {
  held = vec4(0., 0., 0., 1.);
  // The glass fins stand in one row on the right.
  float fins = d.x > 0. ? (4.45 - eye.x) / d.x : 1e5;
  vec3 fin = eye + d * fins;
  if (fin.z < 8.2 || fin.z > 38.4 || fin.y > 10.9) fins = 1e5;
  for (int i = 2; i < 8; i++) {
    float z = float(i) * BAY, t = z - eye.z;
    if (t > .3) {
      if (fins < t) { stand(fin); fins = 1e5; }
      vec3 p = eye + d * t;
      // A column has the picture to itself up to half way to its neighbors.
      float u = seen(p).x, far = z - FROM.z;
      if (u > -2.225 * (1. / far + 1. / (far - BAY)) && u < -2.225 * (1. / far + 1. / (far + BAY))) stand(p);
    }
    // A curved blade hangs in the middle of each bay.
    z += 2.5; t = z - eye.z;
    if (t > .3) {
      if (fins < t) { stand(fin); fins = 1e5; }
      vec3 p = eye + d * t;
      // It keeps to its own band, and its two wires go up from there.
      float up = p.y - 14.16 + .595 * p.x;
      if (p.x > .2 && p.x < 4.42 && up > -1.05 && (up < .42 || p.y < 14.9 && min(abs(p.x - .587), abs(p.x - 4.1)) < .06)) stand(p);
    }
    if (held.a < .01) return;
  }
  if (fins < 1e4) stand(fin);
}

// Calm rain on the glass roof. Each drop lands, spreads in a ring and is gone.
vec3 landed(vec2 g, float px) {
  vec3 all = vec3(0.);                                            // how the ring bends the view, and its light
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .62 : .41;
    vec2 q = g / size + float(i) * 7.3, id = floor(q);
    float a = hash(id), age = fract(uTime * (.16 + .1 * a) + a * 31.);
    if (hash(id + 5.7 + floor(uTime * (.16 + .1 * a) + a * 31.)) > .25 + .5 * uRain) continue;
    vec2 l = (fract(q) - .5 - .3 * (vec2(hash(id + 3.1), hash(id + 9.7)) - .5)) * size;
    float r = length(l), ring = r - .19 * age, wide = max(.022, px);
    float wave = min(1.6 * exp(-ring * ring / (wide * wide)), 1.) * (1. - age) * (1. - age) * smoothstep(.0, .06, age);
    all += vec3(l / max(r, .01) * ring / wide, 1.) * wave;
  }
  return all;
}

vec3 above(vec3 d) {
  float t = (ROOF - eye.y) / max(d.y, .02);
  vec3 g = eye + d * t;
  vec3 way = d;
  vec3 drop = vec3(0.);
  if (uRain > 0.) {
    float px = pixel * t;
    drop = landed(g.xz, px * 1.5) * smoothstep(46., 22., g.z);
    // A thin film of water runs off the glass and stirs what is behind it.
    float film_ = noise(vec2(g.x * 3.1, g.z * .9 - uTime * .35)) - .5;
    way.xy += (drop.xy * .10 + vec2(film_ * .05, 0.)) * uRain;
  }
  vec3 c = sky(way) * open;
  if (uFog > 0.) c = mix(c, mix(uHorizon, mix(uDim, uBright, .6), .7) * open, uFog * .75);
  if (uMoon.z > 0.) c += moonlight(at, pixel);
  if (uAge >= 0.) c += shootingStar(at, pixel) * (1. - veil);
  if (uRain > 0.) c = c * (1. - .42 * drop.z * uRain) + uBright * open * .22 * max(drop.y, 0.) * uRain;
  if (uSettled + uSnow > 0.) {
    // Snow has blown up against one bar of every pane and lets the light of the sky through.
    float row = floor(g.z / 1.7), along = 1. - fract(g.z / 1.7), pane = floor(g.x / 1.42), soft = .035 + pixel * t;
    float deep = (.10 + .42 * noise(vec2(g.x * .8, row * 3.7)) + .22 * hash(vec2(pane, row)) + .12 * noise(vec2(g.x * 3.7, row * 9.1)) + .10 * noise(g.xz * 11.) + .05 * noise(g.xz * 29.)) * max(uSettled, .4 * uSnow) * .95;
    float lies = smoothstep(deep + soft, deep - soft, along), thick = smoothstep(.0, .5, deep - along);
    c = mix(c, mix(uDim, uBright, .62 - .25 * thick) * open * .8 + lamps * .045, lies * (.8 + .16 * thick));
    // A little of it still comes down past the glass.
    if (uSnow > 0.) c = mix(c, uBright * open * .9 + .03, .5 * uSnow * smoothstep(.80, .9, noise(vec2(g.x * 7., g.z * 7. + uTime * 1.1)) * .7 + .3 * noise(g.xz * 3. + uTime * .3)));
  }
  return c;
}

void main() {
  per = float(textureSize(uRoomDay, 0).x) / (uUpright ? 1.16 : 1.9);
  vec3 d = vec3(at, 1.);
  standing(d);
  vec3 c = held.rgb;
  if (held.a > .01) {
    vec3 p = eye + d * room(d);
    vec2 uv = clamp(on(seen(p)), .001, .999);
    float l = max(level(p), 0.), a = mask(uRoomMasks, uv, 0., l);
    vec3 r = lit(uRoomDay, uRoomLamps, uRoomMasks, uv, l);
    if (a < .985) {
      // Only the roof is open. A gap in the picture anywhere else is filled in.
      if (p.y > 13.5) r += above(d) * (1. - a);
      else r /= max(a, .2);
    }
    c += r * held.a;
  }
  color = vec4(finish(c, uDay) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
