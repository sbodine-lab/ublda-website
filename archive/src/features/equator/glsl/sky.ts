/* The sky over Ann Arbor. HeroScene.tsx fills these uniforms from sky/light.ts. */

/** Needs NOISE, and in uClouds the picture that sky/plates.ts picks, repeating
    from side to side. `sky(d)` is the color of the sky in a direction, y up.
    The clouds were computed in three dimensions and are seen from the ground
    all the way round, as the same third three times over. From the bottom up a
    picture holds how sunlight from any side falls on the low clouds, how thick
    a higher layer behind them is, and how thick the low clouds are. */
export const SKY = `
uniform vec3 uZenith, uHorizon, uGlow, uBright, uDim;           // sky overhead, low down and round the sun, clouds lit and shaded
uniform vec3 uFrom;                                             // the way to the sun, or to the moon at night
uniform float uCover, uDrift;                                   // cloud, and how far the wind has blown it
uniform float uForming;                                         // 0 while one picture of clouds gives way to the next, else 1
uniform sampler2D uClouds;
float veil;                     // how much cloud the last look at the sky met
// Adds up the three lights in the picture for a sun in a given direction. Fitted by plates.py.
const mat4 SUN = mat4(vec4(-0.003, 1.518, -1.139, -0.127), vec4(0.046, 2.848, -2.156, -0.340), vec4(0.755, -2.867, 1.891, 0.527), vec4(0.146, -0.785, 0.915, -0.097));
const mat4 SUN2 = mat4(vec4(0.082, 0.059, 0.831, -0.182), vec4(0.107, 0.273, -0.702, 0.164), vec4(-0.124, -0.171, -0.128, 0.011), vec4(-0.009, -0.023, 0.003, -0.002));
const vec4 OPEN = vec4(0.351, 0.691, -0.042, 0.141);
const vec3 LITS = vec3(0., 192., 1344.) / 1344., HIGHS = vec3(224., 448., 1344.) / 1344., LOWS = vec3(704., 640., 1344.) / 1344.;   // where each part starts and how tall it is
// Part of the picture: u in thirds of a turn, v from the horizon up. Clouds are soft and mostly drawn larger than life, so
// the sharpest level does, and the seam of atan can't show.
vec3 plate(vec3 part, vec2 at) { return textureLod(uClouds, vec2(at.x, part.x + part.y * clamp(min(at.y, 2. - at.y), .002, .998)), 0.).rgb; }

vec3 sky(vec3 d) {
  vec3 v = normalize(d);
  float h = max(v.y, 0.), near = max(dot(v, uFrom), 0.);
  // Blue stays low in the sky much longer than red does. Low down the air is thick and pale.
  vec3 c = mix(uZenith, uHorizon, exp(-h * vec3(7., 5.6, 3.5)));
  c += uGlow * (.5 * pow(near, 4.) + .7 * pow(near, 40.)) * (1. - .7 * smoothstep(.0, .9, h));

  // Each kind of sky thins out before the next takes over.
  bool fair = uCover < .5, closed = uCover > .82;
  float full = fair ? uCover / .5 : closed ? (uCover - .82) / .18 : (uCover - .5) / .32;
  vec2 at = vec2(atan(v.z, v.x) / 6.283185 * 3., log(1. + h) / .59884);
  vec2 start = fair ? vec2(.12, .14) : closed ? vec2(.54, .54) : vec2(.24, .13);   // what the view shows first
  float haze = exp(-h * 9.);

  // The high layer, slower because it is further away.
  float power = fair ? 1.333 : 2.5, low = smoothstep(-.01, .11, v.y);
  float high = plate(HIGHS, vec2(at.x + start.y + uDrift * .00022, at.y)).r;
  float a = (1. - pow(1. - high, power)) * low * uForming * (closed ? 1. : fair ? .10 + .30 * full : .24);
  veil = a;
  vec3 lit = mix(uDim, uBright, closed ? 2.3 - 2.1 * high : .75) + uGlow * .5 * pow(near, 5.);
  c = mix(c, mix(lit, c, haze * .6), a);

  // The low clouds. Where there are to be fewer, the thin places open first.
  at.x += start.x + uDrift * .00045;
  float thick = plate(LOWS, at).r;
  // A band of the same picture again, much smaller, frays the edges and roughens what is lit.
  float fine = thick < .01 ? 0. : plate(fair ? LOWS : LITS, vec2(at.x * 5., .32 + .5 * abs(fract(at.y * (fair ? 7. : 3.4) + .13) * 2. - 1.))).g - (fair ? .3 : .5);
  // Heaped clouds are crisper still at their edges. This is drawn on a flat base and turns with the wind.
  if (!fair && thick > .01) {
    float turn = uDrift * .00045 * 2.094395;
    vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * v.xz / (h + .35) * 75.;
    float crisp = noise(q) + .6 * noise(q * 2.3 + 7.) - .8;
    thick += crisp * (closed ? .10 : .22) * smoothstep(.0, .25, thick) * smoothstep(.75, .3, thick);
    fine += crisp * .22;
  }
  thick += fine * .22 * smoothstep(.0, .25, thick) * smoothstep(1., .5, thick);
  float open = fair ? .75 * (1. - full) * (1. - full) : .22 * (1. - full);
  thick = max(thick * smoothstep(-.001, 2.5 * open, thick), 0.);
  a = (1. - pow(1. - min(thick, 1.), power)) * low * uForming;
  if (a < .001) return c;
  veil = 1. - (1. - veil) * (1. - a);
  // The sun as this piece of cloud has it: to its right, up and beyond it.
  vec2 ahead = normalize(v.xz + 1e-6);
  vec3 s = vec3(dot(uFrom.xz, vec2(-ahead.y, ahead.x)), uFrom.y, dot(uFrom.xz, ahead));
  vec4 m = vec4(plate(LITS, at), 1.);
  float sun = dot(m, vec4(1., s.y, s.y * s.y, s.z) * SUN + vec4(s.z * s.z, s.z * s.y, s.x, s.x * s.y) * SUN2), air = dot(m, OPEN) + fine * .08;
  sun = clamp(sun + fine * .15, 0., 1.);
  sun *= sun * (1.7 - .7 * sun);
  lit = closed ? mix(uDim * .45, uBright, clamp(air * 2.1 - 1.05, 0., 1.) * (1. - .60 * thick)) : uDim * (.35 + .8 * air) * (1. - .6 * sun) + uBright * sun * (1.05 - .25 * thick);
  // Thin edges pass on the light from a sun behind them.
  lit += uGlow * pow(near, 6.) * (.25 + .9 * (1. - thick));
  return mix(c, mix(lit, c, haze * .85), a);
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
  float far = length(m), open = pow(1. - veil, 1.4) * smoothstep(1., .9, uCover), full = uMoonFace.z;
  vec3 tint = mix(vec3(1., .66, .36), vec3(1., .95, .86), smoothstep(.15, .55, uMoon.y));
  // The air glows round it. Thin cloud and the edges of thick cloud pass its light on and shine far more.
  float thin = 4. * veil * (1. - veil);
  vec3 c = mix(tint, vec3(.62, .80, 1.), .6) * full * (.10 * exp(-far * .55) + .035 * exp(-far * .13)) * (1. - .75 * veil);
  c += mix(tint, vec3(.72, .86, 1.), .45) * full * thin * (.22 * exp(-far * .38) + .075 * exp(-far * .11));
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
