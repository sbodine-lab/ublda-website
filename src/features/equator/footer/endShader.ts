/* The 6th floor gallery at Ross, seen from a seat inside it: a rendered room and
   a rendered Ann Arbor under the sky that glsl/sky.ts draws. The pictures hold
   how much each kind of light reaches every point, so the hour and the weather
   color them here. The lengths are in the flat units of endView.ts, and on the
   glass in metres. */

import { FALLING } from "../glsl/falling";
import { NOISE } from "../glsl/noise";
import { MOON, SKY, STAR } from "../glsl/sky";
import { TONE } from "../glsl/tone";

export const VERTEX = `#version 300 es
precision highp float;
uniform vec4 uView;                             // middle of the view and half its size
uniform vec3 uMoonAt;
out vec2 at;                                    // where we look
flat out vec3 moon;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.;
  gl_Position = vec4(p, 0., 1.);
  at = uView.xy + p * uView.zw;
  moon = uMoonAt;
}`;

/** Puts the four gray tiles of a mask picture into one texture. */
export const PACK = `#version 300 es
precision highp float;
uniform sampler2D uTile[4];
out vec4 color;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  color = vec4(texelFetch(uTile[0], p, 0).r, texelFetch(uTile[1], p, 0).r, texelFetch(uTile[2], p, 0).r, texelFetch(uTile[3], p, 0).r);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uRoomDay, uRoomLamps, uRoomMasks, uCityDay, uCityNight, uCityMasks, uFilm, uTrail;
uniform vec4 uRoom, uPeople, uCity;                             // left, right, bottom and top of the pictures
uniform vec4 uCard;                                             // left, right, bottom and top of the card over the picture, in pixels
uniform vec4 uWords;                                            // middle and half size of the words, in pixels
uniform vec4 uWhole;                                            // the whole room, which the trail in the mist is laid out on
uniform vec2 uShift;                                            // how far the room has moved in front of the view
uniform float uTime, uPixel, uSharp;                            // seconds, size of a pixel, sharpness level of the city
uniform float uInk, uSoft, uMost;                               // 1 for dark words, 0 for white ones, how softly their place ends and how light it may be
uniform float uFilmOn, uWiped, uDay, uOpen, uLamp, uNight, uHaze, uGrey, uFog, uSettled, uTurned;
uniform vec3 uWest, uTop, uLow, uHigh, uAir, uFront, uBack, uSunAt, uSunlight;
in vec2 at;
out vec4 color;
${NOISE}${SKY}${MOON}${STAR}${FALLING}${TONE}
const vec3 LUMA = vec3(.2126, .7152, .0722);
float luma(vec3 c) { return dot(c, LUMA); }
vec3 square(vec3 c) { return c * c; }
vec2 within(vec2 p, vec4 r) { return vec2(p.x - r.x, r.w - p.y) / vec2(r.y - r.x, r.w - r.z); }

// ---------------------------------------------------------------- on the glass

// The point of the glass we look through: metres along it and up from the
// floor, then how many metres a pixel covers. The glass stands 4.95 m west of
// the eye and the panes are .9 m wide.
vec3 pane(vec2 p) {
  vec2 way = vec2(.4067 + .9135 * p.x, .9135 - .4067 * p.x);    // north and west
  float far = 4.95 / max(way.y, .05), up = 1.25 + far * p.y;
  if (up < 5.57) return vec3(far * way.x, up, far * uPixel);
  far = 4.2 / p.y;                                              // the glass roof
  return vec3(far * way.x, 9. + far * way.y, far * uPixel);
}

// Rain on it: how far the drops bend the view at p, how clear the glass is
// there (the rest is misted) and how dark the edge of a drop is. A drop is a
// small lens with the whole view in it, upside down.
float spark;                                                    // light of the room in a drop
// Lays one drop over the rest: l is the place in it, 1 at the rim.
void lens(inout vec4 all, vec2 l, vec2 whole, float seen, float shine) {
  float d = length(l), on = smoothstep(1., .72, d) * seen;
  all = mix(all, vec4(whole - l * .30, 1., smoothstep(.45, 1., d)), on);
  // The lamps behind us show as a point high up and a thin rim low down.
  spark = mix(spark, shine * max(smoothstep(.32, .08, length(l - vec2(.30, .38))), .55 * smoothstep(.55, .85, d) * smoothstep(-.35, -.9, l.y)), on);
}
vec4 wet(vec3 g, vec2 p) {
  spark = 0.;
  vec2 whole = vec2(0., .02 - p.y * .8);
  vec4 all = vec4(0.);
  // Beads that gather, grow and let go.
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .115 : .062;
    vec2 q = g.xy / size + float(i) * vec2(7.3, 3.1), id = floor(q);
    float a = hash(id), b = hash(id + 17.3), age = fract(uTime * (.02 + .05 * b) + a * 17.);
    if (hash(id + 5.7) > .25 + .55 * uRain) continue;
    float r = (.10 + .24 * b * b) * smoothstep(0., .5, age) * smoothstep(1., .97, age);
    vec2 l = (fract(q) - .5 - .5 * (vec2(hash(id + 3.1), hash(id + 9.7)) - .5)) / max(r, .01);
    l.y *= .86 - .12 * step(0., l.y);
    lens(all, l, whole, smoothstep(.35, 1.1, r * size / g.z), .25 + .75 * b);
  }
  // Drops that run down in crooked tracks and wipe the mist off as they go.
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .19 : .12, f = float(i);
    float lane = floor(g.x / size + f * .37), a = hash(lane + f * 40.), b = hash(lane * 1.7 + 8.);
    if (a > .20 + .60 * uRain) continue;
    // It waits, runs and waits again. It never climbs.
    float t = uTime * (.05 + .07 * b) + a * 9., fall = t + .09 * sin(t * 6.28) + .02 * sin(t * 18.8 + 2.), y = g.y / 2.6 + fall;
    float bend = .62 * (noise(vec2(g.y * 2.1, a * 90.)) - .5) + .22 * (noise(vec2(g.y * 8., a * 50.)) - .5);
    float metres = (fract(g.x / size + f * .37) - .5 - bend) * size, up = fract(y) * 2.6;      // from the drop
    float wide = .010 + .010 * b, seen = smoothstep(.35, 1.1, wide / g.z), age = up / 2.6;
    // Behind it the glass is clear for a while, with a few small drops left over.
    float w = wide * mix(.75, .35, age), track = smoothstep(w, w * .3, abs(metres)) * step(.02, up) * smoothstep(.55, .05, age) * seen;
    all = mix(all, vec4(-metres / w * .05, 0., 1., .35 * metres * metres / (w * w)), track);
    float each = floor(g.y / .055), c = hash(each + lane * 7.);
    if (c > .45 && up > .06) lens(all, vec2(metres - (c - .7) * w, (fract(g.y / .055) - .5) * .055) / (wide * (.9 * c - .15)), whole, seen * smoothstep(.95, .6, age), .5 * c);
    lens(all, vec2(metres, (up - .02) * .7) / wide, whole, seen, 1.);
  }
  return all;
}

// Frost that grows in from the corners of a pane, and snow on the ledge
// outside: how much covers the glass, and how much of that is snow.
vec2 frozen(vec3 g) {
  if (g.y > 9.) return vec2(.35 * uSettled * smoothstep(.35, .75, noise(g.xy * vec2(1.3, .8))), 1.);   // snow on the roof
  float along = fract((g.x + .78) / .9) * .9, low = g.y > 3.55 ? 3.60 : .45, high = g.y > 3.55 ? 5.45 : 3.50;
  vec2 edge = vec2(min(along, .9 - along), min(g.y - low, high - g.y));
  float each = hash(floor((g.x + .78) / .9) * 3.1 + low), soft = g.z * 1.5;
  float deep = low + uSettled * (.025 + .085 * noise(vec2(g.x * 1.6, low)) + .02 * noise(vec2(g.x * 9., 4.)) + .06 * smoothstep(.16, .0, edge.x));
  float snow = smoothstep(deep + soft, deep - soft, g.y);
  float fern = .55 * noise(g.xy * 16. + each * 30.) + .30 * noise(g.yx * 41.) + .15 * noise(g.xy * 97.);
  float reach = max(edge.x - .06, 0.) * 2.1 + max(edge.y - .05, 0.) * 1.15 + edge.x * max(edge.y, 0.) * 6.;
  float frost = smoothstep(.62, .0, reach + (fern - .45) * 1.3 - .16 * each) * (.35 + .65 * max(uSettled, uSnow)) * step(.01, uSnow + uSettled);
  return vec2(max(frost * .75 * smoothstep(.15, .95, fern + .35 * frost), snow), snow);
}

// ---------------------------------------------------------------- outside

vec3 outside(vec2 p, float blur) {
  vec3 d = vec3(p, 1.), c = vec3(0.);
  // Low down everything is seen through more air.
  vec3 far = mix(uHorizon + uGlow * .35 * pow(max(dot(normalize(d), uFrom), 0.), 4.), mix(uDim, uBright, .62), uGrey) * uOpen;
  float open = 1.;                                              // how much of the sky the town leaves
  vec2 uv = within(p, uCity);
  uv.y = min(uv.y, .995);
  if (uv.y > -.02) {
    float level = uSharp + blur;
    vec4 s = textureLod(uCityMasks, uv, level);
    s.r *= smoothstep(-.02, .0, uv.y);
    open = 1. - s.r;
    if (s.r > .003) {
      vec3 day = square(textureLod(uCityDay, uv, level).rgb) * .6, night = square(textureLod(uCityNight, uv, level).rgb) * 2.;
      float l = max(luma(day), .002);
      if (uTurned > 0.) {
        // October: each tree turns gold or rust in its own time.
        float green = smoothstep(.02, .30, (day.g - max(day.r, day.b)) / l), kind = noise(p * vec2(38., 24.) + 3.);
        day = mix(day, l * mix(vec3(2.1, .62, .16), vec3(1.75, .95, .16), smoothstep(.3, .6, kind)) * 1.15, green * uTurned * smoothstep(.12, .3, kind));
      }
      c = day * uAir + day / l * (s.g * s.g * uFront + s.b * s.b * uBack) * 3.;
      float haze = 1. - pow(max(1. - s.a, .002), uHaze);
      c = mix(c, far * s.r, haze) + night * vec3(1.15, .93, .70) * uNight * mix(1., .35, haze);
    }
  }
  if (open < .004) return c;
  vec3 above = sky(d) * uOpen;
  if (uFog > 0.) above = mix(above, far, uFog * exp(-max(p.y, 0.) * 2.2));
  if (uSunAt.z > 0.) {
    float d = length(p - uSunAt.xy);
    above += uSunlight * uSunAt.z * (9. * smoothstep(.0175, .0130, d) * pow(1. - veil, 1.5) + 1.3 * exp(-d * 24.) * (1. - .7 * veil));
  }
  if (uMoon.z > 0.) above += moonlight(p, uPixel);
  if (uAge >= 0.) above += shootingStar(p, uPixel) * (1. - veil);
  return c + above * open;
}

// ---------------------------------------------------------------- the room

vec3 inside(vec3 day, vec3 lamps, vec3 sun) {                   // sun: low sun, share from the west, high sun
  day = square(day) * .5;
  float l = luma(day);
  return day * mix(uTop, uWest, sun.y) + day / max(l, .003) * (sun.x * sun.x * uLow + sun.z * sun.z * uHigh) * 3. + square(lamps) * .4 * uLamp;
}

void main() {
  // Nothing is drawn where the card hides it.
  if (gl_FragCoord.x > uCard.x && gl_FragCoord.x < uCard.y && gl_FragCoord.y > uCard.z && gl_FragCoord.y < uCard.w) { color = vec4(.5, .5, .5, 1.); return; }
  vec2 q = at + uShift;
  // Under the card the view goes past the floor, which folds back on itself.
  if (q.y < uRoom.z) q.y = uRoom.z + .05 - abs(mod(uRoom.z - q.y, .1) - .05);
  vec2 uv = within(q, uRoom);
  vec4 m = texture(uRoomMasks, uv, -.3);
  m.g *= mix(.6, 1., m.r);                                      // the sunlit wall behind us shows less in the glass
  vec3 c = inside(texture(uRoomDay, uv, -.3).rgb, texture(uRoomLamps, uv, -.3).rgb, vec3(m.g, m.b, m.a));
  float cover = m.r;
  if (uFilmOn > 0.) {
    // The people move in their own part of the picture. Nobody comes nearer to its
    // edges than this, so it fades out there.
    vec2 f = within(q, uPeople);
    float on = uFilmOn * smoothstep(.0, .036, min(q.x - uPeople.x, uPeople.y - q.x)) * smoothstep(.0, .07, q.y - uPeople.z) * smoothstep(.0, .014, uPeople.w - q.y);
    if (on > 0.) {
      f = vec2(clamp(f.x, .003, .997) * .5, f.y * .4);
      vec2 r = vec2(f.x + .5, f.y);
      vec3 b = inside(textureLod(uFilm, f, 0.).rgb, textureLod(uFilm, r, 0.).rgb,
        vec3(textureLod(uFilm, r + vec2(0., .4), 0.).g, textureLod(uFilm, vec2(f.x, .8 + f.y * .5), 0.).g, textureLod(uFilm, vec2(r.x, .8 + f.y * .5), 0.).g));
      c = mix(c, b, on);
      cover = mix(cover, textureLod(uFilm, f + vec2(0., .4), 0.).g, on);
    }
  }
  float clear = smoothstep(.985, .96, cover) * (1. - cover);
  if (clear > .002) {
    vec2 p = at;
    vec3 g = vec3(0.);
    vec2 ice = vec2(0.);
    vec4 drop = vec4(0.);
    float blur = .6 * uFog, mist = max(uRain, .55 * uSnow);
    if (uWiped > 0.) mist *= 1. - smoothstep(.0, .55, texture(uTrail, within(q, uWhole)).r);
    if (uRain + uSnow + uSettled > 0.) g = pane(q);
    if (uRain > 0.) {
      drop = wet(g, at);
      if (mist < uRain) { float some = smoothstep(.0, .8, mist / uRain); drop *= some; spark *= some; }   // wiped off
      p += drop.xy;
    }
    if (uSnow + uSettled > 0.) {
      ice = frozen(g);
      blur += 4. * ice.x;
    }
    blur += mist * 2.6 * (1. - drop.z);
    vec3 o = outside(p, blur);
    vec3 air = mix(uHorizon, mix(uDim, uBright, .5), uGrey) * uOpen;
    if (uRain + uSnow > 0.) {
      float a = 0.;
      if (uRain > 0.) for (int i = 0; i < 3; i++) { float t = max(RAIN_AT[i], 5.5); a = max(a, rainSheet(i, at * t, uPixel * t, uDrift * 5. - uTime * 2.5)); }
      if (uSnow > 0.) for (int i = 0; i < 4; i++) { float t = max(SNOW_AT[i], 5.5); a = max(a, .92 * snowSheet(i, at * t, uPixel * t, uDrift * 1.6 - uTime * 1.35)); }
      // Flakes are white against the town and gray against a bright sky.
      vec3 flake = mix(uBright * uOpen * .9 + mix(.20, .06, uDay), uDim * uOpen * .62, uDay * smoothstep(.55, .95, luma(o) / luma(uBright * uOpen)));
      o = mix(o, uSnow > uRain ? flake : air * .8 + .05, a * (1. - ice.x) * (uSnow > uRain ? 1. : .55 * (1. - drop.z)));
    }
    o = mix(o, air, mist * .28 * (1. - drop.z));                // mist catches the light of the sky
    if (uRain > 0.) {
      // Drops have a dark edge and a bright spot.
      o *= 1. - .5 * drop.w * drop.w;
      o += (vec3(1., .74, .46) * uLamp * .20 + uBright * uOpen * .12) * spark;
    }
    if (ice.x > 0.) o = mix(o, mix(uAir, uBright * uOpen, .35 + .3 * ice.x) + vec3(.08, .077, .074) * uLamp * (1. - .8 * ice.y), ice.x * mix(.85, .96, ice.y));
    c += o * clear;
  }
  // Low sun spills over the frames around it.
  if (uSunAt.z > 0.) { float d = length(at - uSunAt.xy); c += uSunlight * uSunAt.z * (.14 * exp(-d * 10.) + .05 * exp(-d * 2.5)); }
  vec3 t = finish(c, uDay);
  // Behind the words, frames that are too dark or too light come closer to the
  // sky between them. The sky itself stays as it is.
  vec2 off = max(abs(gl_FragCoord.xy - uWords.xy) - uWords.zw, 0.) / uSoft;
  float words = exp(-3. * dot(off, off));
  if (words > .004) {
    float l = dot(t, vec3(.25, .65, .10));
    float want = uInk > .5 ? max(l, .64 + (l - .64) * .17) : min(l, uMost + (l - uMost) * .16);
    t = uInk > .5 ? t + (want - l) * words : t * mix(1., want / max(l, .01), words);
  }
  color = vec4(t + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
