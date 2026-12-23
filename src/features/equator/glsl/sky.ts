/* The sky over Ann Arbor. HeroScene.tsx fills these uniforms from sky/light.ts. */

/** Needs NOISE. `sky(d)` is the color of the sky in a direction, y up. */
export const SKY = `
uniform vec3 uZenith, uHorizon, uGlow, uBright, uDim;           // sky overhead, low down and round the sun, clouds lit and shaded
uniform vec3 uFrom;                                             // the way to the sun, or to the moon at night
uniform float uCover, uDrift;                                   // cloud, and how far the wind has blown it
float veil;                     // how much cloud the last look at the sky met
vec3 sky(vec3 d) {
  vec3 v = normalize(d);
  float h = v.y, near = max(dot(v, uFrom), 0.);
  vec3 c = mix(uHorizon, uZenith, smoothstep(.0, .72, h));
  c += uGlow * (.5 * pow(near, 4.) + .7 * pow(near, 40.)) * (1. - .7 * smoothstep(.0, .9, h));
  // Cloud, from a thin high veil to a closed sky.
  vec2 q = v.xz / (max(h, 0.) + .22) * mat2(.8, -.6, .6, .8) * vec2(1.1, 2.6) + uDrift * vec2(.007, .0035), sunward = uFrom.xz * .35;
  q += .5 * (noise(q * .8 + 4.) - .5);
  float n = 0., m = 0., a = .46;
  for (int i = 0; i < 6; i++) {
    n += a * noise(q);
    if (i < 3) m += a * noise(q + sunward);
    q = mat2(1.62, 1.24, -1.24, 1.62) * q + 3.1;
    sunward *= 2.04;
    a *= .52;
  }
  float edge = mix(.66, .12, uCover), cloud = smoothstep(edge - .10, edge + .24, n) * smoothstep(-.05, .3, h + .3 * uCover);
  veil = cloud;
  if (cloud < .004) return c;
  // The side towards the sun is lit, the thick middle is not.
  float lit = clamp(.70 + 2.4 * (n - m - .06) - .45 * smoothstep(edge + .1, edge + .6, n), 0., 1.);
  return mix(c, mix(uDim, uBright, lit) + uGlow * .35 * pow(near, 6.), cloud * .92);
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
  // The air glows round it, and thin cloud in front more so.
  vec3 c = mix(tint, vec3(.62, .80, 1.), .6) * full * (.10 * exp(-far * .55) + .035 * exp(-far * .13)) * (1. + 1.6 * veil * (1. - veil)) * (1. - .75 * veil) * smoothstep(1., .7, uCover);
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
