/** Needs NOISE and uTime. `falling(p)` is how much rain or snow covers a
    point, with p in heights of the picture. */
export const FALLING = `
uniform float uRain, uSnow, uWind;
// Rain as thin slanting lines and snow as soft flakes, in layers of depth. p is
// in heights of the picture.
float falling(vec2 p) {
  float a = 0.;
  if (uRain > 0.) for (int i = 0; i < 4; i++) {
    float f = float(i), size = 26. + 24. * f;
    vec2 q = p * size;
    q.x += q.y * (.03 + .20 * uWind);
    float lane = floor(q.x), y = q.y * .20 + uTime * (8.6 - .4 * f) + hash(lane + f * 31.) * 40., drop = fract(y);
    float some = step(hash(vec2(lane, floor(y)) + f * 7.), .08 + .34 * uRain);
    a += some * smoothstep(.0, .42, drop) * smoothstep(.50, .42, drop) * smoothstep(.07 + .05 * f, .0, abs(fract(q.x) - .5)) * (.34 - .06 * f);
  }
  if (uSnow > 0.) for (int i = 0; i < 6; i++) {
    float f = float(i), size = 9. + 6. * f + 1.1 * f * f, fall = size * (.21 - .022 * f);
    vec2 q = p * size + vec2(uTime * fall * (.12 + 1.5 * uWind) + .30 * sin(uTime * .45 + f * 2.1 + p.y * 3.), uTime * fall), cell = floor(q);
    float r = hash(cell + f * 17.), big = mix(.035, .11, pow(hash(cell + 3.7 + f), 2.));
    vec2 at = .2 + .6 * vec2(hash(cell + 9.1), hash(cell + 5.3)) + .1 * vec2(sin(uTime * .9 + r * 40.), 0.);
    a = max(a, step(r, (.10 + .10 * f) * (.35 + .75 * uSnow)) * smoothstep(big, big * .1 * f - big * .2, length(fract(q) - at)) * mix(.30, .75, min(f / 4., 1.)) * mix(.55, 1., hash(cell + 7.9)));
  }
  return a;
}
`;
