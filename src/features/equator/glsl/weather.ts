/* What the weather does to the glass corner of Ross: the air in front of it,
   what lies on it and what runs down it. Every function is only worth calling
   while its weather is on, so a clear day costs nothing. */

/** Needs NOISE, SKY, FALLING, and uTime, uDive, uDay, uFog, uLamps, uShade, uSunlight and uSettled. */
export const WEATHER = `
#ifndef SNOW_UP_TO
#define SNOW_UP_TO SNOWS                    // a drawing can leave the nearest sheets out
#endif
const vec3 WARM = vec3(1., .67, .38);       // what the lit rooms throw out

// ---------------------------------------------------------------- the air

float wisps = 1., banks = 0.;               // how thick the drifting fog is along this pixel's ray, and how high it stands there
// Fog drifts in long low banks with ragged tops. Two of them, one before the glass and one beyond it.
void drifting(vec3 o, vec3 d) {
  vec2 a = (o + d * 17.).xy, b = (o + d * 46.).xy;
  float t = uDrift * .16;
  float near = noise(a * vec2(.11, .30) + vec2(-t, .05 * t)), far = noise(b * vec2(.050, .15) + vec2(-t * .8 + 9., .03 * t));
  near = .65 * near + .35 * noise(a * vec2(.27, .70) + vec2(-t * 1.5, 5. - .06 * t));
  float most = min(uFog * 1.5, 1.);
  wisps = mix(1., .34 + .60 * near + .74 * far, most);
  banks = 11. * (near + far - 1.) * most;
}
// How much of a thing the air hides when it is far metres away and the ray to it
// passes high metres up at half way. Fog is thickest low down.
float haze(float far, float high) {
  float k = far * (uRain * .0054 + uSnow * .0065);
  if (uFog > 0.) k = wisps * (k + far * uFog * (.0128 + .0166 * exp(-max(high + 1.6 - banks, 0.) * .13)));
  return 1. - exp(-k * sqrt(k));
}
vec3 softSky(vec3 v);
vec3 airColor(float up) { return mix(uHorizon, uBright, clamp(.36 + .5 * up, 0., .8)); }

// The lit rooms glow into wet air. Each lamp's light is added up along the ray, as far as it goes.
const vec4 GLOWS[4] = vec4[4](vec4(-.4, 14.2, 1.6, 1.), vec4(-.4, 6., 1.6, .7), vec4(7., 10.5, -.4, 1.), vec4(23., 10., -.4, 1.25));
vec3 halos(vec3 o, vec3 v, float far) {
  float sum = 0., thick = .34 * uFog * (1. - .82 * uDay) + (.085 * uRain + .065 * uSnow) * (1. - uDay);
  if (thick < .001) return vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec3 to = GLOWS[i].xyz - o;
    float s = dot(to, v), off = sqrt(max(dot(to, to) - s * s, 0.) + 5.);
    // Two arcs, from the lamp's foot on the ray back to the eye and on to the end, in one go.
    sum += GLOWS[i].w * atan(far * off, off * off - (far - s) * s) / off * exp(-off * .24);
  }
  return WARM * sum * uLamps * uLamps * (1. - .45 * uDive) * wisps * thick;
}

// How brightly the lit glass shines on something in the air at p.
float lampsAt(vec3 p) {
  vec3 out_ = max(vec3(-p.x, abs(p.y - 10.) - 7.2, -p.z), 0.);
  float far = dot(out_, out_);
  // The clear end is brighter than the frosted side.
  return uLamps * (p.x < 0. && p.z > 0. ? 1. : .75) / (1. + far * .032);
}

// Rain and snow in the air between the eye and what the picture shows, far
// metres away. at is where the pixel is on a sheet one metre off, from is where
// the eye is across and up. A drop is a tiny lens and takes the color of the sky.
// Flakes are white: brighter than the building, a little darker than the clouds.
// Where the page lies over the picture blurred, only the near ones still show.
vec3 throughFall(vec3 c, vec3 o, vec3 d, vec2 at, vec2 from, float px, float far, bool blurred) {
  float white = dot(uShade, vec3(.3, .5, .2));
  vec3 wet = mix(uHorizon, uBright, .55) * mix(1.15, .95, uDay) + .012, flake = mix(uShade, vec3(white), mix(.85, .55, uDay)) * mix(1.7, 1.75, uDay) + vec3(.030, .030, .034) * (1. - uDay);
  if (uRain > 0.) {
    // Far off the drops run together into a fine grey veil, which the gusts sweep past in curtains.
    // There is little of it before the walls, where it would look like cloth.
    vec2 q = from + at * 40.;
    q.x += q.y * (.03 + .30 * uWind);
    float blown = uDrift * 2.4 - uTime * 1.2, curtain = .5 + .5 * sin((q.x - blown) * .31) * sin((q.x - blown) * .13 + q.y * .06 + 1.);
    float fine = noise(vec2(q.x * 13., q.y * .42 + uTime * 3.8)) * .6 + noise(vec2(q.x * 7.3 + 7., q.y * .30 + uTime * 2.7)) * .4;
    c = mix(c, wet * mix(vec3(1.25, 1.35, 1.5), vec3(1.15), uDay) + WARM * lampsAt(o + d * min(far, 30.)) * mix(.13, .08, uDay), uRain * smoothstep(.34, 1., fine) * (.20 + .34 * curtain * curtain) * mix(.25, 1., smoothstep(30., 90., far)) * mix(.32, .20, uDay));
    if (!blurred) for (int i = 0; i < RAINS; i++) {
      float t = RAIN_AT[i];
      if (t > far) continue;
      float a = rainSheet(i, from + at * t, px * t, blown);
      if (a > 0.) c = mix(c, wet + WARM * lampsAt(o + d * t) * mix(1.25, .25, uDay), a * mix(.62, .42, uDay));
    }
  }
  if (uSnow > 0.) for (int i = blurred ? 3 : 0; i < SNOW_UP_TO; i++) {
    float t = SNOW_AT[i];
    if (t > far) continue;
    float a = snowSheet(i, from + at * t, px * t, uDrift * 1.6 - uTime * 1.35);
    if (a > 0.) c = mix(c, flake + WARM * lampsAt(o + d * t) * mix(1.5, .20, uDay), a * .92);
  }
  return c;
}

// ---------------------------------------------------------------- rain on the walls

// Water runs down a wall in crooked threads, faster where it gathers. p is
// across and up in metres. Threads thinner than a pixel fade into their average.
float threads(vec2 p, float wide) {
  if (wide > .08) return .22;
  float bend = p.x + .02 * sin(p.y * 1.7 + p.x * 3.), k = noise(vec2(bend * 19., p.y * .55 + uTime * .55)), body = noise(vec2(bend * 5.3 + 40., p.y * .23 + uTime * .16));
  return mix(.22, smoothstep(.55, .95, k * .72 + body * .42), smoothstep(.08, .02, wide));
}

// Drops on glass close by. Most sit still, grow and are washed off. Some let go
// and run, and leave a clear thread. The result holds which way the surface
// leans, how much water covers the point, and how much of it is a thread.
vec4 beads(vec2 p, float pixel) {
  vec4 wet = vec4(0.);
  float near = smoothstep(.011, .0045, pixel);
  if (near <= 0.) return wet;
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .058 : .027;
    vec2 g = p / size + float(i) * 7.7, cell = floor(g);
    float r = roll(cell, float(i) + 21.), r2 = fract(r * 71.7), life = fract(uTime * (.05 + .05 * r2) + r * 31.);
    if (r2 > (.06 + .20 * uRain) * (i == 0 ? 1. : .45)) continue;
    vec2 off = (g - cell - .3 - .4 * vec2(r, fract(r * 913.3))) * size;
    off.x += .12 * off.y * sin(r * 90.);
    float big = size * mix(.12, .30, fract(r * 331.)) * smoothstep(0., .25, life) * smoothstep(1., .96, life), k = length(off * vec2(1., .86)) / max(big, 1e-4), on = smoothstep(1. + pixel / max(big, 1e-4), 1. - pixel / max(big, 1e-4), k);
    if (on > wet.z) wet = vec4(off / max(big, 1e-4) * on, on, 0.);
  }
  // The ones that run, each down its own lane, in fits and starts.
  float lane = .17, column = floor(p.x / lane), r = roll(vec2(column, 5.), 31.), gap = 2.6, pace = .16 + .22 * r;
  float walk = uTime * pace, y = p.y + walk + .22 * sin(walk * 5.3 + r * 40.) + r * 57., drop = floor(y / gap), r2 = roll(vec2(column, drop), 37.);
  if (r2 < .10 + .45 * uRain) {
    float up = (y / gap - drop) * gap - .1, x = p.x - (column + .5 + .5 * (r2 - .5)) * lane - .010 * sin(p.y * 9. + r * 20.) - .005 * sin(p.y * 23.);
    vec2 off = vec2(x, up) / vec2(.013, .017);
    float k = length(off), head = smoothstep(1.25, .8, k), tail = smoothstep(.0085, .0045, abs(x)) * step(0., up) * exp(-up * 1.1);
    if (head > wet.z) wet = vec4(off * head, head, 0.);
    if (tail > wet.z) wet = vec4(x / .0085 * tail, .15 * sin(p.y * 60.) * tail, tail, tail);
  }
  return wet * near * min(uRain * 7., 1.);
}

// Heavy rain breaks on the roof edges and stands over them as a fine spray. o and d are the ray.
float spray(vec3 o, vec3 d, float px) {
  float t = -o.z / d.z, a = 0.;
  vec3 p = o + d * t;
  if (t > 0. && p.x > 0. && p.x < 43. && p.y > 17.2) a = exp(-(p.y - 17.2) / (.05 + .10 * noise(vec2(p.x * 2.3, uTime * 5.)) + px * t * .4));
  t = -o.x / d.x;
  p = o + d * t;
  if (t > 0. && p.z > 0.) { float over = p.y - (p.z < 3.15 ? 17.2 : 16.2); if (over > 0.) a = max(a, exp(-over / (.05 + .10 * noise(vec2(p.z * 2.3 + 50., uTime * 5.)) + px * t * .4))); }
  return a * uRain * mix(.20, .42, uDay);
}

// Wet stone is dark and mirrors what stands beyond it, drawn out long and
// broken by the drops that strike it. c is the dry stone at p, v the way there.
vec3 wetStone(vec3 c, vec3 p, vec3 v, float pixel) {
  float k = 1. - abs(v.y), wet = min(uRain * 2., 1.);
  vec2 g = p.xz / .34, cell = floor(g);
  float beat = uTime * 1.6 + roll(cell, 3.) * 7., hit = roll(cell + 40. * floor(beat), 5.), age = fract(beat), near = smoothstep(.030, .008, pixel) * step(hit, uRain);
  float off = length((g - cell - .35 - .3 * vec2(hit, fract(hit * 71.7))) * .34), ring = smoothstep(.014 + pixel, 0., abs(off - age * .13)) * (1. - age) * near;
  // Water stands in the hollows, still and clear. Elsewhere the stone's grain scatters what it mirrors.
  float pool = smoothstep(.42, .62, .75 * noise(p.xz * vec2(.21, .50) + 3.) + .25 * noise(p.xz * vec2(1.3, 2.1)));
  float wave = (noise(p.xz * vec2(1.6, 6.) + uTime * .25) - .5) * mix(1., .35, pool) + ring * .8;
  vec3 r = normalize(vec3(v.x + wave * .05, abs(v.y) + wave * .12, v.z));
  float front = r.z > .001 ? (2.6 - p.z) / r.z : 1e3, flank = r.x > .001 ? (2. - p.x) / r.x : 1e3, t = min(front, flank), y = r.y * t;
  float along = (front < flank ? p.x + r.x * t : p.z + r.z * t) / 1.85, blur = mix(.42, .16, pool);
  // The lit ground floor between its posts, the dark soffit, then a storey or two of glowing glass, and the sky.
  vec3 rooms = WARM * uLamps * mix(1., uLamps * .5, uDay);
  float bay = .55 + .9 * hash(floor(along)) * smoothstep(0., blur, .5 - abs(fract(along) - .5)), floor_ = smoothstep(.3, 1.6, y) * smoothstep(5.2, 3.6, y);
  float upper = smoothstep(4.6, 6.2, y) * (.55 + .45 * sin(y * 1.31 + 1.2)) * (.6 + .8 * noise(vec2(along * .8, 4.)));
  vec3 mirrored = mix(rooms * (.22 * bay * floor_ + .24 * upper) + uShade * uDay * (.26 + .45 * smoothstep(4., 6., y)), softSky(r), max(smoothstep(15., 20., y), step(500., t)));
  c = mix(c, c * mix(.66, .50, pool) + mirrored * (.05 + .85 * k * k * k * k) * mix(.62, 1., pool), wet);
  // Each drop throws up a bright speck where it lands.
  return c + (mirrored * .5 + uBright * .12) * near * smoothstep(.022 + pixel, 0., off) * smoothstep(.22, .0, age);
}

// ---------------------------------------------------------------- snow that has settled

// Snow lying along a roof edge: how deep it is at x metres along it. The wind
// heaps it and hangs a lip over the edge.
float bank(float x) { return uSettled <= 0. ? 0. : uSettled * (.24 + .22 * noise(vec2(x * .33, 3.)) + .05 * noise(vec2(x * 1.7, 8.)) + .012 * noise(vec2(x * 9., 5.))); }
// The color of snow facing n. It lets light through, so its shaded side is blue and never dark.
vec3 snowColor(vec3 n) {
  float grey = dot(uShade, vec3(.3, .5, .2));
  return mix(vec3(grey), uShade, .62) * mix(1.7, 1.75, uDay) * (.70 + .30 * n.y) + uSunlight * .75 * max(dot(n, uFrom), 0.) + vec3(.026, .029, .036) * (1. - uDay);
}
// The front of that heap: rounded over at the top, in its own shade below. up is
// how high the point is from the edge, deep how deep the snow is there.
vec3 heap(vec3 n, float up, float deep, float x) {
  float k = clamp(up / max(deep, .01), 0., 1.);
  vec3 c = snowColor(normalize(n * (1.1 - k) + vec3(0., .25 + k, 0.)));
  c *= mix(.72, 1.04, smoothstep(0., .75, k)) * (.95 + .10 * noise(vec2(x * 5., up * 22.)));
  // Here and there a crystal catches the light.
  float glint = hash(floor(vec2(x * 60., up * 60.)));
  return c + (uSunlight * 1.6 + uShade * .5) * step(.985, glint) * (.5 + .5 * sin(uTime * 1.3 + glint * 9000.));
}
// Snow on a ledge as thin as a glazing bar, laid over the color c. up is the
// height over the ledge, x runs along it, n is the way the wall faces and corner
// the distance to an upright, where it drifts. Lit rooms shine through its thin top.
vec3 ledge(vec3 c, vec3 n, float up, float x, float corner, float pixel) {
  if (up > .13 || up < -.5 * pixel) return c;
  // The wind has cleaned it off here and there.
  float lies = noise(vec2(x * .8, 4.)), deep = uSettled * (.092 * smoothstep(.12, .85, lies) + .014 * noise(vec2(x * 7., 9.)) - .006 + .034 * smoothstep(.45, .0, corner) * smoothstep(.2, .6, lies));
  if (deep < up - pixel) return c;
  float k = clamp(up / max(deep, .008), 0., 1.), grain = pixel < .01 ? (noise(vec2(x * 130., up * 150.)) - .5) * smoothstep(.01, .005, pixel) : 0., soft = pixel + .004;
  vec3 snow = snowColor(normalize(n * (1. - k) + vec3(0., .25 + k, 0.))) * (.80 + .22 * smoothstep(.0, .7, k) + .12 * grain) * mix(.75, 1., uDay) + c * (mix(.42, .22, uDay) + .30 * k * k);
  return mix(c, snow, clamp((min(up + .5 * soft, deep) - max(up - .5 * soft, 0.)) / soft, 0., 1.) * .96);
}
// The paving at p under snow. It lies in low waves, blue in their hollows, and
// takes the light of the rooms, which is warm.
vec3 whiteGround(vec3 c, vec3 p, vec3 warm) {
  float wave = noise(p.xz * vec2(.42, .75)) * .65 + .35 * noise(p.xz * vec2(1.7, 2.9)), glint = hash(floor(p.xz * 45.));
  vec3 snow = snowColor(vec3(0., 1., 0.)) * mix(vec3(.66, .72, .82), vec3(1.), wave) + warm * (.35 + .35 * wave);
  snow += (uShade * .6 + uSunlight * 1.2 + max(warm, 0.) * .5) * step(.992, glint) * (.5 + .5 * sin(uTime * 1.1 + glint * 9000.));
  return mix(c, snow, uSettled * smoothstep(.0, .25, uSettled * 1.3 - .3 * wave));
}
// Snow the wind has thrown at a wall. A wall sheds nearly all of it: what stays
// lies in a few patches where the wind eddies, as crumbs on the joints and a dust
// in the pleats. up is the height over the joint and row the number of the course.
float packed(vec2 p, float up, float row, float pleats, float pixel) {
  float most = smoothstep(.70 - .16 * uWind, .95 - .16 * uWind, noise(p * vec2(.31, .43) + 11.));
  if (most <= 0. && up > .032 + pixel) return 0.;
  float crumbs = .030 * smoothstep(.66 - .30 * most, .95, noise(vec2(p.x * 2.7, row * 7.3))) * noise(vec2(p.x * 23., row));
  // Far off they would break up into scratches, so they fade.
  float thread = clamp((crumbs - up) / pixel + .5, 0., 1.) * min(crumbs * 160., 1.) * smoothstep(.022, .010, pixel);
  if (most <= 0.) return uSettled * thread * .7;
  float grain = .45 * noise(mat2(.8, .6, -.6, .8) * p * vec2(3.1, 5.3)) + .35 * noise(p * vec2(13., 9.)) + .20 * noise(p * vec2(47., 31.));
  return uSettled * max(thread * .8, most * smoothstep(.25, .90, grain + .06 * pleats + .10 * most) * (.01 + .15 * uWind * uWind));
}
`;
