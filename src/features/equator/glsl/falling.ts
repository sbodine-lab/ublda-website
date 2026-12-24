/** Needs NOISE and uTime. `falling(p)` is how much rain or snow covers a
    point, with p in heights of the picture. A picture that knows how far away
    things are can draw the sheets of rain and snow one by one instead, each at
    its own distance and in its own light, as weather.ts does. */
export const FALLING = `
uniform float uRain, uSnow, uWind;
// 1 where sky/falls.ts lets the rain and snow fall over a picture that has stopped.
uniform float uHalted;
// How thick the snow falls. A picture with little open air can ask for more.
#ifndef SNOWFALL
#define SNOWFALL uSnow
#endif
// A picture can leave the nearest sheets of snow out.
#ifndef SNOW_UP_TO
#define SNOW_UP_TO SNOWS
#endif
// Rain and snow hang in upright sheets of air, so many metres away, the farthest first.
const int RAINS = 3, SNOWS = 6;
const float RAIN_AT[3] = float[3](26., 15., 8.5), SNOW_AT[6] = float[6](25., 15., 8.8, 4.8, 2.4, 1.);
// A random number for a cell, without a sine, since this runs once for every sheet.
float roll(vec2 cell, float id) { vec3 q = fract((cell.xyx + id * 17.3) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// One sheet of rain at p, in metres across and up. px is how many metres a pixel
// spans there. It is a calm, steady rain: drops fall at 6 m a second, well apart,
// and each draws a short thin line while the shutter is open. blown is how far
// the wind has carried the gusts, in metres.
float rainSheet(int i, vec2 p, float px, float blown) {
  if (uHalted > .5) return 0.;
  float id = float(i) + 1., lane = .36 - .06 * float(i), gap = 2.9 - .3 * float(i);
  // Gusts lean it over a little and thin it out behind them.
  p.x += p.y * (.02 + .17 * uWind + .03 * (1. + uWind) * sin(uTime * .23 + id * .8));
  float gust = .5 + .5 * sin((p.x - blown) * .27 + id * 2.);
  float x = p.x / lane, column = floor(x), y = (p.y + uTime * (5.7 + .3 * id)) / gap + 31. * roll(vec2(column, 3.), id), row = floor(y);
  float r = roll(vec2(column, row), id), some = (.22 + .74 * uRain) * min(uRain * 7., 1.) * mix(.6, 1.1, gust);
  if (r > some) return 0.;
  // More random numbers, from this one's later digits.
  float r2 = fract(r * 71.7), r3 = fract(r * 913.3), size = mix(.55, 1., r2 * r2);
  float wide = .0034 * size, blur = max(.0009, px * .55), tall = .20 + .22 * size;
  float across = abs((x - column - .5 - .8 * (r3 - .5)) * lane), along = (y - row) * gap - fract(r * 331.) * (gap - tall);
  return smoothstep(wide + blur, 0., across) * min(1.6 * wide / (.5 * wide + blur), 1.) * smoothstep(0., tall * .55, along) * smoothstep(tall, tall * .75, along) * min((some - r) * 12., 1.);
}

// Each sheet of snow is turned a little, so no rows show: the cosine and sine of 1.3 more each time.
const vec2 TURN[6] = vec2[6](vec2(.2675, .9636), vec2(-.8569, .5155), vec2(-.7259, -.6878), vec2(.4685, -.8835), vec2(.9766, .2151), vec2(.0540, .9985));

// One sheet of snow, the same way. blown is how far the wind has carried it, in
// metres. Flakes sink at about 1 m a second, sway, and turn as they go.
float snowSheet(int i, vec2 p, float px, float blown) {
  if (uHalted > .5) return 0.;
  float id = float(i) + 1., cell = i == 0 ? .24 : i == 1 ? .19 : i == 2 ? .16 : i == 3 ? .15 : i == 4 ? .18 : .27;
  float pace = .85 + .09 * id, blow = .25 + 4.8 * uWind;
  p += vec2(-blown * (.9 + .06 * id), uTime * pace);
  float s = fract(p.y * .27 + id * .32 + uTime * .05);
  p.x += 2.3 * s * (s - .5) * (s - 1.);
  mat2 turn = mat2(TURN[i].x, -TURN[i].y, TURN[i].y, TURN[i].x);
  vec2 way = turn * vec2(blow, -pace), g = turn * p / cell, at = floor(g);
  float r = roll(at, id), some = (.12 + .80 * SNOWFALL) * min(uSnow * 7., 1.) * (i > 3 ? .72 : 1.);
  if (r > some) return 0.;
  float r2 = fract(r * 71.7), r3 = fract(r * 913.3), speed = length(way), smear = max(speed - .8, 0.) * .0056;
  // Mostly small ones and a few that clung together on the way down.
  float size = mix(.0032, .0125, r3 * r3 * r3) * (i == 5 ? 1.25 : 1.) * (1. - .25 * smoothstep(1., 4., speed));
  vec2 off = (g - at - .2 - .6 * vec2(fract(r * 1571.), r2)) * cell;
  // The wind draws each one out, no two quite the same way.
  way = way / speed + (vec2(r2, fract(r * 331.)) - .5) * .5;
  float drawn = clamp(dot(off, way) / dot(way, way), -smear, smear);
  off -= way * drawn;
  float blur = max(i == 5 ? .011 : i == 4 ? .0065 : i == 3 ? .003 : .0016, px * .7), most = 1.8 * (size + blur);
  if (dot(off, off) > most * most) return 0.;
  // A flake is flat, so it narrows and widens as it turns over.
  float spin = r * 40. + uTime * (r2 - .5) * 4.;
  off = vec2(dot(off, vec2(cos(spin), sin(spin))) / (.78 + .22 * sin(uTime * (1.5 + 3. * r2) + r * 90.)), dot(off, vec2(-sin(spin), cos(spin))));
  float far = length(off);
  // It is a tangle of crystals and never quite round.
  if (i == 2 || i == 3) { float round_ = atan(off.y, off.x); far *= 1. + .09 * sin(3. * round_ + r * 90.) + .06 * sin(5. * round_ + r * 50.); }
  // Out of focus a flake is an even disc with a soft rim. In focus it is bright in the middle.
  return smoothstep(size + blur, max(size - blur, 0.) + blur * (i > 3 ? .30 : 0.), far) * min(1.6 * size * size / (size * size + blur * blur), 1.) * (.6 + .4 * r2) * size / (size + smear * .4) * (1. - .8 * drawn * drawn / (smear * smear + size * size)) * min((some - r) * 12., 1.);
}

float falling(vec2 p) {
  float a = 0., px = fwidth(p.y);
  if (uRain > 0.) for (int i = 0; i < RAINS; i++) { float m = RAIN_AT[i] / 1.6; a = max(a, .85 * rainSheet(i, p * m, px * m, uTime * (1.2 + 7. * uWind))); }
  if (uSnow > 0.) for (int i = 0; i < SNOW_UP_TO; i++) { float m = SNOW_AT[i] / 1.6; a = max(a, .9 * snowSheet(i, p * m, px * m, uTime * (.25 + 4.8 * uWind))); }
  return a;
}
`;
