/* The tall windows of the 6th floor gallery at Ross, seen from close by: rendered
   frames and a rendered Ann Arbor under the sky that glsl/sky.ts draws. The pictures hold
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
uniform float uTime, uPassing;
out vec2 at;                                    // where we look
flat out vec3 moon;
flat out float sunny;                           // how much of the sun the passing clouds let in
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.;
  gl_Position = vec4(p, 0., 1.);
  at = uView.xy + p * uView.zw;
  moon = uMoonAt;
  sunny = 1. - .6 * uPassing * smoothstep(.1, 1.2, sin(uTime * .13) + .6 * sin(uTime * .057 + 2.));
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
uniform sampler2D uRoomDay, uRoomLamps, uRoomMasks, uCityDay, uCityNight, uCityMasks, uTrail, uLedge;
uniform vec4 uRoom, uCity, uLedgeAt;                            // left, right, bottom and top of the pictures
uniform float uPiled;                                           // whether the snow on the sill is loaded
uniform vec4 uCard;                                             // left, right, bottom and top of the card over the picture, in pixels
uniform vec4 uWords;                                            // middle and half size of the words, in pixels
uniform vec4 uWhole;                                            // the whole room, which the trail in the mist is laid out on
uniform vec2 uShift;                                            // how far the room has moved in front of the view
uniform float uTime, uPixel, uSharp;                            // seconds, size of a pixel, sharpness level of the full pictures at which these begin
uniform float uInk, uSoft, uMost;                               // 1 for dark words, 0 for white ones, how softly their place ends and how light it may be
uniform float uWiped, uDay, uOpen, uLamp, uNight, uHaze, uGrey, uFog, uSettled, uTurned;
uniform float uPassing;                                         // whether clouds pass in front of the sun
uniform vec3 uWest, uTop, uLow, uHigh, uAir, uFront, uBack, uSunAt, uSunlight;
uniform vec4 uView;                                           // middle of the view and half its size
in vec2 at;
flat in float sunny;
out vec4 color;
${NOISE}${SKY}${MOON}${STAR}${FALLING}${TONE}
const vec3 LUMA = vec3(.2126, .7152, .0722);
float luma(vec3 c) { return dot(c, LUMA); }
vec3 square(vec3 c) { return c * c; }
vec2 within(vec2 p, vec4 r) { return vec2(p.x - r.x, r.w - p.y) / vec2(r.y - r.x, r.w - r.z); }

// ---------------------------------------------------------------- on the glass

// The point of the glass we look through: metres along it and up from the
// floor, then how many metres a pixel covers. The glass stands 1.3 m west of
// the eye and the panes are .9 m wide.
vec3 pane(vec2 p) {
  vec2 way = vec2(.6157 + .7880 * p.x, .7880 - .6157 * p.x);    // north and west
  float far = 1.3 / max(way.y, .05), up = .76 + far * p.y;
  if (up < 5.57) return vec3(.19 + far * way.x, up, far * uPixel);
  far = 4.81 / p.y;                                             // the glass roof
  return vec3(.19 + far * way.x, 9. + far * way.y, far * uPixel);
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
  // Beads that gather, grow and let go: many of a millimetre or two, few larger ones, none quite round.
  for (int i = 0; i < 3; i++) {
    float size = i == 0 ? .034 : i == 1 ? .019 : .0105;
    vec2 q = g.xy / size + float(i) * vec2(7.3, 3.1);
    q.x += 7. * hash(vec2(floor(q.y), size));                   // no drops in columns
    vec2 id = floor(q);
    float a = hash(id), b = hash(id + 17.3), age = fract(uTime * (.02 + .05 * b) + a * 17.);
    if (hash(id + 5.7) > .25 + .55 * uRain) continue;
    float r = (.09 + .23 * b * b * b) * smoothstep(0., .5, age) * smoothstep(1., .97, age);
    vec2 l = (fract(q) - .5 - .5 * (vec2(hash(id + 3.1), hash(id + 9.7)) - .5)) / max(r, .01);
    l.y *= .92 - .22 * a - .12 * step(0., l.y);
    l *= 1.25 - .5 * noise(l * 1.4 + id * 5.3);
    lens(all, l, whole, smoothstep(.35, 1.1, r * size / g.z), .25 + .75 * b);
  }
  // Drops that run down in crooked tracks and wipe the mist off as they go.
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .085 : .055, f = float(i);
    float lane = floor(g.x / size + f * .37), a = hash(lane + f * 40.), b = hash(lane * 1.7 + 8.);
    if (a > .20 + .60 * uRain) continue;
    // It waits, runs and waits again. It never climbs.
    float t = uTime * (.05 + .07 * b) + a * 9., fall = t + .09 * sin(t * 6.28) + .02 * sin(t * 18.8 + 2.), y = g.y / 1.5 + fall;
    float bend = .62 * (noise(vec2(g.y * 4., a * 90.)) - .5) + .22 * (noise(vec2(g.y * 15., a * 50.)) - .5);
    float metres = (fract(g.x / size + f * .37) - .5 - bend) * size, up = fract(y) * 1.5;      // from the drop
    float wide = .0030 + .0032 * b, seen = smoothstep(.35, 1.1, wide / g.z), age = up / 1.5;
    // Behind it the glass is clear for a while, with a few small drops left over.
    float w = wide * mix(.75, .35, age), track = smoothstep(w, w * .3, abs(metres)) * step(.01, up) * smoothstep(.55, .05, age) * seen;
    all = mix(all, vec4(-metres / w * .03, 0., 1., .25 * metres * metres / (w * w)), track * .8);
    float each = floor(g.y / .026), c = hash(each + lane * 7.);
    if (c > .45 && up > .03) lens(all, vec2(metres - (c - .7) * w, (fract(g.y / .026) - .5) * .026) / (wide * (.9 * c - .15)), whole, seen * smoothstep(.95, .6, age), .5 * c);
    lens(all, vec2(metres, (up - .01) * .7) / wide, whole, seen, 1.);
  }
  return all;
}

// Where warm air meets cold panes they mist over a little, low in the corners.
float chill(vec3 g) {
  if (g.y > 9.) return 0.;
  float along = fract((g.x + .78) / .9) * .9, side = min(along, .9 - along), low = g.y > 3.55 ? 3.60 : .42;
  float reach = max(side - .03, 0.) * 3.4 + max(g.y - low - .03, 0.) * 2.2 + side * max(g.y - low, 0.) * 7.;
  return smoothstep(.75, .0, reach + .45 * (noise(g.xy * 9.) - .5));
}

// Dust and old drops on the outside of the panes. They show where light falls on them.
float dusty(vec3 g) {
  vec2 q = g.xy * vec2(1., .55);
  float film = smoothstep(.35, .9, noise(q * 3.1 + 4.) * .6 + noise(q * 11.) * .4);
  float runs = smoothstep(.55, .95, noise(vec2(g.x * 46., g.y * 1.1))) * smoothstep(.3, .8, noise(g.xy * vec2(3., .8) + 9.));
  return .5 * film + .5 * runs;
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
    float level = max(log2(uPixel * float(textureSize(uCityDay, 0).x) / (uCity.y - uCity.x)) - .5, 0.) + blur;
    vec4 s = textureLod(uCityMasks, uv, level);
    s.r *= smoothstep(-.02, .0, uv.y);
    open = 1. - s.r;
    if (s.r > .003) {
      vec3 day = square(textureLod(uCityDay, uv, level).rgb) * .6, night = square(textureLod(uCityNight, uv, level).rgb) * 2.;
      float l = max(luma(day), .002);
      day = mix(day, l * vec3(1.06, 1., .92), .55 * smoothstep(.10, .45, s.a));       // colors fade with distance
      if (uTurned > 0.) {
        // October: each tree turns gold or rust in its own time.
        float green = smoothstep(.02, .30, (day.g - max(day.r, day.b)) / l), kind = noise(p * vec2(38., 24.) + 3.);
        day = mix(day, l * mix(vec3(2.1, .62, .16), vec3(1.75, .95, .16), smoothstep(.3, .6, kind)) * 1.15, green * uTurned * smoothstep(.12, .3, kind));
      }
      // The shadows of the clouds drift over the town.
      float lit = uPassing > 0. ? mix(1., smoothstep(.34, .62, noise(vec2(p.x * 3.1 - uTime * .035, p.y * 13. + 7.))), uPassing) : 1.;
      c = day * uAir + day / l * (s.g * s.g * uFront + s.b * s.b * uBack) * 3. * lit;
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
  return day * mix(uTop, uWest, sun.y) + day / max(l, .003) * (sun.x * sun.x * uLow + sun.z * sun.z * uHigh) * 3. * sunny + square(lamps) * .4 * uLamp;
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
  float clear = smoothstep(.985, .96, cover) * (1. - cover);
  if (clear > .002) {
    vec2 p = at;
    vec3 g = pane(q);
    vec4 drop = vec4(0.);
    float blur = .6 * uFog, mist = max(uRain, uSnow > .02 ? (.25 + .5 * uSnow) * chill(g) : 0.);
    if (uWiped > 0.) mist *= 1. - smoothstep(.0, .55, texture(uTrail, within(q, uWhole)).r);
    if (uRain > 0.) {
      drop = wet(g, at);
      if (mist < uRain) { float some = smoothstep(.0, .8, mist / uRain); drop *= some; spark *= some; }   // wiped off
      p += drop.xy;
    }
    float roof = g.y > 9. ? uSettled * .5 * smoothstep(.3, .7, noise(g.xy * vec2(1.3, .8))) : 0.;
    blur += mist * 1.7 * (1. - drop.z) + 2.6 * step(.05, abs(drop.y)) * drop.z + 4. * roof;     // a drop shrinks the whole view
    vec3 o = outside(p, blur);
    vec3 air = mix(uHorizon, mix(uDim, uBright, .5), uGrey) * uOpen;
    if (uRain + uSnow > 0.) {
      float a = 0.;
      if (uRain > 0.) for (int i = 0; i < 3; i++) { float t = RAIN_AT[i]; a = max(a, rainSheet(i, at * t, uPixel * t, uDrift * 5. - uTime * 2.5)); }
      if (uSnow > 0.) for (int i = 0; i < 4; i++) { float t = SNOW_AT[i]; a = max(a, .92 * snowSheet(i, at * t, uPixel * t, uDrift * 1.6 - uTime * 1.35)); }
      // Flakes are white against the town and gray against a bright sky.
      vec3 flake = mix(uBright * uOpen * .9 + mix(.20, .06, uDay), uDim * uOpen * .62, uDay * smoothstep(.55, .95, luma(o) / luma(uBright * uOpen)));
      o = mix(o, uSnow > uRain ? flake : air * .8 + .05, a * (uSnow > uRain ? 1. : .55 * (1. - drop.z)));
    }
    o = mix(o, air, mist * .20 * (1. - drop.z));                // mist catches the light of the sky
    if (uRain > 0.) {
      // Drops have a dark edge and a bright spot.
      o *= 1. - .5 * drop.w * drop.w;
      o += (vec3(1., .74, .46) * uLamp * .20 + uBright * uOpen * .12) * spark;
    } else {
      o = mix(o, air + uSunlight * (.12 * uDay + .5 * uSunAt.z), (.035 * uDay + .05 * uSunAt.z) * dusty(g));
    }
    if (roof > 0.) o = mix(o, mix(uAir, uBright * uOpen, .5), roof);
    // The snow on the sill outside and what stuck to the glass, as rendered: it is lit from beyond.
    if (uPiled > 0. && uSettled > .01 && q.y < uLedgeAt.w && q.y > uLedgeAt.z) {
      vec2 l = within(q, uLedgeAt);
      vec4 s = texture(uLedge, l, -.5);
      float on = s.r * smoothstep(.0, .5, uSettled) * smoothstep(uLedgeAt.w, uLedgeAt.w - .06, q.y);
      on *= mix(.45, 1., smoothstep(.25, .6, textureLod(uLedge, l, 5. - uSharp).r));     // crumbs are thin
      if (on > .003) {
        // Light that has gone through snow comes out a little blue. Crumbs on the glass are no brighter than the sky behind them.
        vec3 body = square(vec3(s.g)) * uAir * 1.12 + (s.b * s.b * uBack + s.a * s.a * uFront) * 3. * sunny;
        body = mix(body, luma(body) * vec3(.90, 1.01, 1.16), .75 - .55 * uSunAt.z) / max(s.r, .05);
        body *= min(1., 1.15 * luma(air) / max(luma(body), .001));
        o = mix(o, mix(body, air, .22) + vec3(.045, .037, .029) * uLamp, on);
      }
    }
    c += o * clear;
  }
  // A lens and an eye both let bright panes spill a little light over the dark frames beside them.
  float glare = .6 * (1. - textureLod(uRoomMasks, uv, 5. - uSharp).r) + .4 * (1. - textureLod(uRoomMasks, uv, 7. - uSharp).r);
  c += mix(uHorizon, mix(uDim, uBright, .6), max(uGrey, .3)) * uOpen * glare * .035 * cover;
  // Low sun spills over the frames around it.
  if (uSunAt.z > 0.) { float d = length(at - uSunAt.xy); c += uSunlight * uSunAt.z * (.14 * exp(-d * 10.) + .05 * exp(-d * 2.5)); }
  // Light falls off a little towards the corners of a lens.
  vec2 corner = at - uView.xy;
  c *= 1. - .16 * smoothstep(.1, 1.6, dot(corner, corner) / dot(uView.zw, uView.zw) * 1.6);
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
  // Fine grain, as film and sensors have. It is strongest in the middle tones.
  float grain = hash(gl_FragCoord.xy + 61. * fract(uTime * 7.3)) + hash(gl_FragCoord.yx + 17. * fract(uTime * 5.1)) - 1.;
  float tone = dot(t, vec3(.25, .65, .10));
  color = vec4(t + grain * (.004 + .040 * tone * (1. - tone)), 1.);
}`;
