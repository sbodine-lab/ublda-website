/* The sky over Ann Arbor. HeroScene.tsx fills these uniforms from sky/light.ts
   and sky/plates.ts. */

/** Needs NOISE. `sky(d)` is the color of the sky in a direction, y up.
    The clear air is worked out from the hour. The clouds are photographs, which
    sky/plates.ts picks and puts in uClouds. Each spans 120 degrees across, or
    72 for upright screens, from the horizon up to 60 degrees. Past its edges it
    goes on in a mirror. A drawing says which way the middle of the picture is
    with SKY_AHEAD (x and z) before this, and puts it left to right with a
    SKY_HAND of 1 or -1. A SKY_NEAR under 1 brings clouds from higher up down
    into the picture, for a view that sees little of the sky. */
export const SKY = `
#ifndef SKY_AHEAD
#define SKY_AHEAD vec2(0., 1.)
#endif
#ifndef SKY_HAND
#define SKY_HAND 1.
#endif
#ifndef SKY_NEAR
#define SKY_NEAR 1.
#endif
uniform vec3 uZenith, uHorizon, uGlow, uBright, uDim;           // sky overhead, low down and round the sun, clouds lit and shaded
uniform vec3 uFrom;                                             // the way to the sun, or to the moon at night
uniform float uCover, uDrift;                                   // cloud, and how far the wind has blown it
uniform float uForming;                                         // 0 while a new photograph starts to show over the one before it, else 1
uniform float uAcross;                                          // how many degrees they span
uniform sampler2D uClouds, uCloudsWas;
uniform vec3 uKey[5], uKeyWas[5];                               // see keyOf in sky/photos.ts
float veil;                     // how much cloud the last look at the sky met

// A place in the photograph for a place on the flat layer the clouds move in.
const float CURVE = .12;                                        // the layer bends down to the horizon
vec2 seenAt(vec2 p, float round) {
  float r = length(p), up = acos(clamp(CURVE * r / sqrt(1. + r * r), 0., 1.)) - atan(r);
  // Past its edges the photograph is a little narrower, so both ways round meet behind us.
  float wide = uAcross > 0. ? uAcross : 120., spans = 180. / wide, x = degrees(atan(p.x, p.y)) / wide + .11 - .11 * cos(round * 2.4), side = max(abs(x) - .5, 0.);
  x += sign(x) * side * ((floor(spans) + .5) / (spans - .5) - 1.);
  return clamp(1. - abs(1. - vec2(mod(x + .5, 2.), up * .95493)), .0005, .9995);
}

// The clouds at a dot of a photograph: their light, and how much of the sky they
// hide. How far the dot is from the ramp that stands for clear sky says which.
vec4 cut(vec3 e, float y, vec3 of[5]) {
  if (of[4].x == 0.) return vec4(pow(e, vec3(2.2)), 1.);
  vec3 key = mix(of[1], of[0], exp(-y * 4.2857)), off = e - key;
  // The smallest differences are only traces of how the file was packed.
  float far = length(off), a = clamp((far - .02) * of[4].x, 0., 1.);
  return vec4(pow(key + off * smoothstep(.012, .045, far), vec3(2.2)) - (1. - a) * pow(key, vec3(2.2)), a);
}

// The same clouds in the light of this hour. Most of the contrast stays that of
// the photograph, or soft clouds would turn into cut paper.
float light(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }
vec4 relit(vec4 c, vec3 of[5]) {
  vec3 up = uBright / of[2], down = uDim / of[3];
  float ratio = pow(light(up) / light(down), .62), low = log2(light(of[3])), high = log2(light(of[2]));
  float bright = log2(max(light(c.rgb) / max(c.a, .15), .001));
  return vec4(c.rgb * mix(down * pow(ratio, .55), up * pow(ratio, -.45), smoothstep(-.5, .5, (bright - .5 * (low + high)) / max(high - low, 1.4))), c.a);
}

vec3 sky(vec3 d) {
  vec3 v = normalize(d);
  float h = max(v.y, 0.), near = max(dot(v, uFrom), 0.);
  // Blue stays low in the sky much longer than red does. Low down the air is thick and pale.
  vec3 c = mix(uZenith, uHorizon, exp(-h * vec3(6.4, 4.9, 2.9)));
  c += uGlow * (.5 * pow(near, 4.) + .7 * pow(near, 40.)) * (1. - .7 * smoothstep(.0, .9, h));

  // The wind blows the clouds along their layer, so they slow down towards the
  // horizon. A photograph can't go on for ever: after a while another part of it
  // takes over, further back. Each part of the sky does that at its own time and
  // slowly, so it looks like clouds that melt away and form.
  vec2 p = vec2(dot(v.xz, vec2(SKY_AHEAD.y, -SKY_AHEAD.x)) * SKY_HAND, dot(v.xz, SKY_AHEAD)) / (h + CURVE) * SKY_NEAR;
  float turn = .5 + (uDrift - 35.) / 600. + .11 * sin(p.x * 2.3 + 1.7) * cos(p.y * 1.4 + .4), one = fract(turn), two = fract(turn + .5);
  const vec2 WIND = vec2(1., -.12);
  vec2 a = seenAt(p - WIND * (one - .5), floor(turn)), b = seenAt(p - WIND * (two - .5), floor(turn + .5) + .5);
  float k = 1. - abs(2. * one - 1.);
  // Mostly only one of the two is there to see, and then only that one is read.
  vec4 first = vec4(0.), second = vec4(0.);
  if (k > .3) first = cut(textureLod(uClouds, a, 0.).rgb, a.y, uKey);
  if (k < .7) second = cut(textureLod(uClouds, b, 0.).rgb, b.y, uKey);
  vec4 clouds = relit(mix(second, first, smoothstep(.4, .6, k + .1 * (first.a - second.a))), uKey);
  if (uForming < 1.) {
    first = second = vec4(0.);
    if (k > .3) first = cut(textureLod(uCloudsWas, a, 0.).rgb, a.y, uKeyWas);
    if (k < .7) second = cut(textureLod(uCloudsWas, b, 0.).rgb, b.y, uKeyWas);
    clouds = mix(relit(mix(second, first, smoothstep(.4, .6, k + .1 * (first.a - second.a))), uKeyWas), clouds, uForming);
  }
  // With less cloud than in the photograph its thin places open first.
  float thin = 1. - smoothstep(.02, .28, uCover), left = max(clouds.a - thin, 0.) / max(1. - thin, .001);
  clouds *= clouds.a > .001 ? left / clouds.a * (1. - thin * thin) : 0.;
  // Thin edges pass on the light from a sun behind them, and far clouds fade into the air.
  clouds.rgb += clouds.a * uGlow * pow(near, 6.) * (.15 + .5 * (1. - clouds.a));
  clouds *= 1. - .45 * exp(-h * 14.);
  veil = clouds.a;
  return c * (1. - clouds.a) + clouds.rgb;
}
`;

/** Needs SKY. `moonlight(p, pixel)` is what the moon adds at a point of the
    picture. The vertex shader sets where it stands. */
export const MOON = `
uniform vec3 uMoon, uMoonSun, uMoonFace;                        // see sky/light.ts
flat in vec3 moon;                                              // its place and size
// The seas on the moon's near side, by their real places: right, up, size and depth.
const vec4 SEAS[11] = vec4[](
  vec4(-.23, .54, .34, 1.), vec4(.26, .47, .21, 1.), vec4(.50, .15, .26, 1.), vec4(.75, -.13, .19, .9), vec4(.55, -.26, .10, .8), vec4(.82, .29, .11, 1.),
  vec4(-.76, .28, .32, .9), vec4(-.62, .00, .28, .8), vec4(-.57, -.41, .12, .9), vec4(-.27, -.36, .23, .8), vec4(-.34, .02, .22, .7));

// What the moon adds to the sky behind the building.
vec3 moonlight(vec2 p, float pixel) {
  vec2 m = (p - moon.xy) / moon.z;
  float far = length(m), open = (1. - .85 * smoothstep(0., 1., veil)) * smoothstep(1., .9, uCover), full = uMoonFace.z;
  vec3 tint = mix(vec3(1., .66, .36), vec3(1., .95, .86), smoothstep(.15, .55, uMoon.y));
  // The air glows round it, and cloud close to it passes its light on.
  float thin = veil * (1. - .6 * veil);
  vec3 c = mix(tint, vec3(.62, .80, 1.), .6) * full * (.10 * exp(-far * .55) + .035 * exp(-far * .13)) * (1. - .75 * veil);
  c += mix(tint, vec3(.72, .86, 1.), .45) * full * thin * (.34 * exp(-far * .45) + .05 * exp(-far * .16));
  c *= smoothstep(1., .85, uCover);
  float soft = pixel / moon.z;
  if (far < 1. + soft) {
    vec3 n = vec3(m, sqrt(max(1. - far * far, 0.)));
    float lit = dot(n, uMoonSun), light = 1.;
    vec2 q = vec2(m.x * uMoonFace.y - m.y * uMoonFace.x, dot(m, uMoonFace.xy));
    vec2 shore = q + .20 * vec2(noise(q * 4.5 + 7.), noise(q * 4.5 + 31.)) - .10;
    for (int i = 0; i < 11; i++) light *= 1. - SEAS[i].w * .62 * smoothstep(1.45, .45, length(shore - SEAS[i].xy) / SEAS[i].z);
    float face = .16 + .78 * max(light, .26) + .05 * noise(q * 9.) + .10 * smoothstep(.16, .0, length(q - vec2(-.14, -.68)));
    // The rest of the face is faintly lit by the earth.
    lit = smoothstep(-.02, .10, lit) * pow(clamp(lit, .0, 1.), .30) + .007 * (1. - full);
    c += tint * face * lit * 1.45 * open * smoothstep(1. + soft, 1. - soft, far);
  }
  return c * uMoon.z;
}
`;

/** `shootingStar(p, pixel)`, for when uAge is 0 or more. */
export const STAR = `
uniform vec4 uPath;                                             // where it starts and ends
uniform float uAge;                                             // seconds since it appeared, or less than 0
const float FLIGHT = .75;                                       // seconds it takes
// A bright point with a thin trail that fades behind it.
vec3 shootingStar(vec2 p, float pixel) {
  vec2 way = uPath.zw - uPath.xy, from = p - uPath.xy;
  float far = length(way), k = dot(from, way) / (far * far), off = (from.x * way.y - from.y * way.x) / far;
  float head = uAge / FLIGHT, wide = max(.0010, pixel * .7), since = uAge - k * FLIGHT, front = (k - head) * far;
  float trail = since < 0. || k < 0. ? 0. : smoothstep(.0, .5, k) * smoothstep(1., .8, k) * exp(-since * 8.) * exp(-off * off / (wide * wide * mix(1.2, .4, min(since * 4., 1.))));
  float point = smoothstep(.0, .4, head) * smoothstep(1., .85, head) * exp(-(off * off + front * front) / (wide * wide * 1.5));
  return vec3(.86, .94, 1.) * (1.3 * trail + 1.6 * point);
}
`;
