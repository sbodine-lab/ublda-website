/* The glass corner of the Ross School of Business, drawn live in the browser
   from the viewpoint of Tim Griffith's courtyard photograph for KPF
   (public/consulting/ross-court-2880.webp). A long box of frosted glass hangs
   over the courtyard, clear at its end, with the terracotta wall behind it. The
   hour and the weather come in as light and color from sky/light.ts.
   One unit is a metre. x runs along the frosted side from the corner, z along
   the clear end and the terracotta, and y up from the photographer's eye. The
   sizes come from the photograph's vanishing points. */

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uDive, uTouch, uLamps;
uniform vec3 uMoon;
uniform bool uUpright;
flat out vec3 eye, ahead, right, frame, lens;   // frame: centre and size of the picture. lens: length and shift
flat out vec3 moon;                             // where it stands in the picture, and its size
flat out vec4 lamp, torch;                      // a light that drifts by itself and one that follows the pointer
vec3 aim(vec2 q) { return ahead * lens.x + right * (q.x + lens.y) + vec3(0., q.y + lens.z, 0.); }
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  float s = uTime * .05, go = smoothstep(0., 1., uDive), turn = smoothstep(.25, 1., uDive);
  // Scrolling glides along the frosted side, then turns to face it.
  eye = mix(vec3(-28.1, 0., -10.84), vec3(9., 10.3, -5.5), go) + vec3(.5 * sin(s), .22 * sin(s * .7), 0.) * (1. - .7 * go);
  float yaw = mix(.6597, .10, turn);
  ahead = vec3(sin(yaw), 0., cos(yaw));
  right = vec3(-cos(yaw), 0., sin(yaw));
  lens = mix(vec3(1.601, -.88, uUpright ? .77 : .69), vec3(1.05, 0., 0.), vec3(turn, turn, go));
  float size = uUpright ? max(uRes.x * 1.05, uRes.y * .4725) : max(uRes.y, uRes.x * .4286);
  frame = vec3(uUpright ? vec2(.5 * uRes.x, uRes.y - size * .5) : vec2(.75, .5) * uRes, size);
  // The moon climbs from behind the terracotta roof and crosses the open sky on the right.
  float edge = (uUpright ? .5 : .25) * uRes.x / size - .93, x = mix(-.72, min(-.50, edge), uMoon.x);
  moon = vec3(x, mix(.545 - .4555 * x, uUpright ? 1.07 : min(1.07, .65 + .5 * uRes.y / size), uMoon.y), uUpright ? .021 : .0175);
  // One light drifts across the wall. It dims when the pointer brings its own.
  lamp = vec4(-5., 9. + 3. * sin(s * 2.3 + 1.), 7. + 7. * sin(s * 3.1 + .6), (1. - .65 * uTouch) * uLamps * uLamps);
  // Over the words the light slows to a stop on the glass beside them.
  vec2 to = uUpright ? uPointer : vec2(.56 + .05 * log(1. + exp((uPointer.x - .56) / .05)), uPointer.y);
  vec3 d = aim((to * uRes - frame.xy) / frame.z);
  float side = d.z > .01 ? -eye.z / d.z : 1e4, end = d.x > .01 && eye.x < 0. ? -eye.x / d.x : side;
  // It hangs in front of the face it is over and swings round the corner between them.
  float round = eye.x < 0. ? smoothstep(-7., 9., eye.x + d.x * side) : 1.;
  torch = vec4(mix(eye + d * min(end, 60.) - vec3(3., 0., 0.), eye + d * min(side, 60.) - vec3(0., 0., 2.6), round), 1.5 * uTouch);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uDive, uDrift;                             // uDrift: how far the wind has blown the clouds
uniform vec3 uZenith, uHorizon, uGlow, uBright, uDim;           // sky overhead, low down and round the sun, clouds lit and shaded
uniform vec3 uFrom, uSunlight, uShade;                          // the sun's direction, its light and the open sky's
uniform float uDay, uShadow, uLamps;                            // daylight, height of the shadow across the courtyard, lit rooms
uniform vec3 uMoon, uMoonSun, uMoonFace;                        // see sky/light.ts
uniform vec4 uPath;                                             // where a shooting star starts and ends
uniform float uAge;                                             // seconds since it appeared, or less than 0
uniform float uCover, uRain, uSnow, uFog, uWind, uSettled;
uniform int uSamples;
uniform bool uUpright;
flat in vec3 eye, ahead, right, frame, lens, moon;
flat in vec4 lamp, torch;
out vec4 color;

const float LOW = 2.8, TOP = 17.2, LONG = 43., DEEP = 3.15, ROOF = 16.2;   // the glass box and the terracotta roof
const float ROW = 1.2, PANE = 3.7, FIRST = 2.33, STOREY = 4.8;             // glass panes and floors
const float CELL = .62, TOOTH = .1033, SET = .035;                         // terracotta panels and flutes
const vec3 CLAY = vec3(.40, .115, .046);
const float FLIGHT = .75;                                                  // seconds a shooting star takes

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A line of a given half width, softened to the size of a pixel.
float line(float x, float w, float px) { return smoothstep(w + px, max(w - px, 0.), abs(x)) * min(1., w / px + .15); }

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

// A bright point with a thin trail that fades behind it.
vec3 shootingStar(vec2 p, float pixel) {
  vec2 way = uPath.zw - uPath.xy, from = p - uPath.xy;
  float far = length(way), k = dot(from, way) / (far * far), off = (from.x * way.y - from.y * way.x) / far;
  float head = uAge / FLIGHT, wide = max(.0010, pixel * .7), since = uAge - k * FLIGHT, front = (k - head) * far;
  float trail = since < 0. || k < 0. ? 0. : smoothstep(.0, .5, k) * smoothstep(1., .8, k) * exp(-since * 8.) * exp(-off * off / (wide * wide * mix(1.2, .4, min(since * 4., 1.))));
  float point = smoothstep(.0, .4, head) * smoothstep(1., .85, head) * exp(-(off * off + front * front) / (wide * wide * 1.5));
  return vec3(.86, .94, 1.) * (1.3 * trail + 1.6 * point);
}

// ---------------------------------------------------------------- terracotta

struct Clay { float t; vec2 n; float groove, depth; bool flute; };

// Follows a ray in plan along the terracotta: x along the wall, y into it.
Clay clay(vec2 o, vec2 d) {
  float t = -o.y / d.y, dir = d.x < 0. ? -1. : 1., inv = 1. / (abs(d.x) < 1e-5 ? 1e-5 * dir : d.x);
  float cell = floor((o.x + d.x * t) / CELL);
  Clay hit = Clay(t, vec2(0., -1.), 0., 0., false);
  for (int c = 0; c < 3; c++) {
    float k = mod(cell, 3.);
    if (k < .5) {
      hit.t = t;
      hit.n = o.y + d.y * t > 1e-3 ? vec2(-dir, 0.) : vec2(0., -1.);
      return hit;
    }
    float leave = ((dir > 0. ? cell + 1. : cell) * CELL - o.x) * inv, face = k < 1.5 ? 1. : -1.;
    float j = floor((o.x + d.x * t) / TOOTH + dir * 1e-3);
    for (int n = 0; n < 7; n++) {
      float x0 = j * TOOTH, next = min(((dir > 0. ? x0 + TOOTH : x0) - o.x) * inv, leave), from = face > 0. ? x0 : x0 + TOOTH;
      float s = (SET - o.y + (o.x - from) * face) / (d.y - d.x * face);
      if (s > t - 1e-4 && s < next + 1e-4) return Clay(s, vec2(face, -1.) * .70711, j, clamp((o.y + d.y * s - SET) / TOOTH, 0., 1.), true);
      if (next >= leave - 1e-5) break;
      if (face * dir > 0. && o.y + d.y * next > SET) return Clay(next, vec2(-dir, 0.), j, clamp((o.y + d.y * next - SET) / TOOTH, 0., 1.), true);
      t = next;
      j += dir;
    }
    t = leave;
    cell += dir;
  }
  return hit;
}
float clear(vec2 p, vec2 l, float groove) {
  float ridge = (groove + step(0., l.x)) * TOOTH, z = p.y + (ridge - p.x) * l.y / l.x;
  return smoothstep(.008, -.004, z - SET);
}

// Light of the frosted box, which spills on whatever faces it.
vec3 terracotta(vec3 o, vec3 d, float px, float set) {
  Clay hit = clay(vec2(o.z, o.x - set), vec2(d.z, d.x));
  vec3 p = o + d * hit.t, n = vec3(hit.n.y, 0., hit.n.x), v = -normalize(d);
  float pixel = hit.t * px, fine = smoothstep(.02, .004, pixel), cell = floor(p.z / CELL), course = floor(p.y / ROW);
  float tone = .88 + .15 * hash(vec2(cell, course)) + .26 * (hash(cell + 9.) - .5);
  tone *= 1. + fine * .16 * (noise(vec2(p.z * 160., p.y * 2.)) - .5) + .10 * (noise(p.zy * vec2(3., .5)) - .5);
  float gap = line((fract(p.y / ROW) - .5) * ROW, .007, pixel) + .6 * line((fract(p.z / CELL) - .5) * CELL - .5 * CELL * sign(fract(p.z / CELL) - .5), .006, pixel);
  float open = hit.flute ? 1. - .75 * hit.depth : 1.;
  vec3 c = uShade * open;
  // The sun, or the moon at night. Low sun only clears the roofs across the courtyard for the top of the wall.
  float sun = max(dot(n, uFrom), 0.) * smoothstep(.02, -.06, uFrom.x) * smoothstep(-1.4, 1.4, p.y - uShadow);
  if (sun > 0. && hit.flute) sun *= clear(vec2(p.z, p.x - set), uFrom.zx, hit.groove);
  c += uSunlight * sun;
  for (int i = 0; i < 2; i++) {
    vec4 from = i == 0 ? lamp : torch;
    if (from.w < .01) continue;
    vec3 l = from.xyz - p;
    float far = length(l);
    l /= far;
    float lit = max(dot(n, l), 0.) + .25 * pow(max(dot(reflect(-l, n), v), 0.), 14.);
    if (hit.flute) lit *= clear(vec2(p.z, p.x - set), l.zx, hit.groove);
    c += mix(vec3(1.5, .82, .33), vec3(2.6, 1.9, 1.1), uDay) * 7. * lit * from.w / (4. + far * far);
  }
  c += vec3(.050, .036, .028) * uLamps * open * exp(-max(p.z - DEEP, 0.) * .12);
  // Rain darkens the clay and leaves a sheen on it.
  c = mix(CLAY, vec3(.41, .083, .026), uDay) * tone * (1. - .8 * min(gap, 1.)) * (1. - .38 * uRain) * c * 1.9;
  return c + mix(vec3(.004, .012, .026), uShade * .02, uDay) * open + uHorizon * uRain * .10 * pow(1. - abs(v.x), 3.) * open;
}

// ---------------------------------------------------------------- glass

float floorOf(float y) { return floor((y - LOW - .5) / STOREY); }
float awake(float storey, float x) { return .62 + .38 * smoothstep(.2, .7, noise(vec2(x * .10 + storey * 7.3, uTime * .045 + storey * 3.1))); }

float ball(vec2 p, vec2 c, float r) { return length(p - c) - r; }
float rod(vec2 p, vec2 a, vec2 b, float r) { p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)) - r; }
float join(float a, float b) { float h = max(.11 - abs(a - b), 0.) / .11; return min(a, b) - h * h * .0275; }
// Someone passing behind the frosted glass: walking, or in a wheelchair.
float passer(vec2 p, float stride, bool seated) {
  float d;
  if (seated) {
    d = join(ball(p, vec2(.05, 1.26), .13), rod(p, vec2(-.03, .64), vec2(.0, 1.04), .15));
    d = join(d, rod(p, vec2(.0, .58), vec2(.42, .57), .085));
    d = join(d, rod(p, vec2(.42, .52), vec2(.52, .14), .055));
    return min(d, abs(ball(p, vec2(-.06, .31), .29)) - .03);
  }
  float step = .22 * sin(stride), knee = .06 + .05 * abs(sin(stride));
  d = join(ball(p, vec2(.05, 1.60), .13), rod(p, vec2(.0, .80), vec2(.02, 1.34), .165));
  d = join(d, rod(p, vec2(.02, 1.36), vec2(-step * .7, .98), .055));
  d = join(d, min(rod(p, vec2(.0, .84), vec2(step * .55 + knee, .46), .085), rod(p, vec2(step * .55 + knee, .46), vec2(step, .06), .06)));
  return join(d, min(rod(p, vec2(.0, .84), vec2(-step * .45, .46), .085), rod(p, vec2(-step * .45, .46), vec2(-step, .06), .06)));
}

// What the frosted side lets through at a point: lamps, floors and people, all
// soft. Seen from the side the glass blurs more along the wall, by wide. The
// last number is how much the people take away.
vec4 behind(vec2 p, float wide) {
  float storey = floorOf(p.y), h = p.y - (LOW + .5 + storey * STOREY), wake = awake(storey, p.x);
  if (storey < -.5) return vec4(.02, .03, .04, 0.);
  float slab = max(smoothstep(.26, .0, h), smoothstep(4.5, 4.8, h));
  vec3 c = mix(vec3(.26, .36, .40), vec3(1.05, .80, .50), smoothstep(.2, 4., h)) * .46 * wake;
  // Upright light tubes stand along the passage.
  float k = floor(p.x / 1.85 + .5), kind = hash(vec2(k, storey + 3.)), dx = p.x - k * 1.85, off = dx - (kind - .64) * .6;
  if (kind > .28) {
    float dy = max(abs(h - 2.7 - .5 * hash(k + storey * 5.)) - .5, 0.), tube = .004 + wide * wide * .10, halo = .16 + wide * wide * .4;
    c += vec3(1.05, .84, .56) * wake * (1.5 * sqrt(.004 / tube) * exp(-off * off / tube - dy * dy * 160.)
      + .55 * exp(-(off * off / halo + dy * dy * 4.)) * (1. - pow(abs(dx) / .925, 4.)));
  }
  float shade = 0.;
  for (int i = 0; i < 4; i++) {
    float f = float(i), id = f * 3.7 + storey * 11.3, way = hash(id) > .5 ? 1. : -1., pace = mix(.55, .85, hash(id + 1.));
    float span = i == 0 && storey == 1. ? 6.5 : 11.;       // the floor you end up facing is the busiest
    float lap = (p.x - way * pace * uTime) / span - hash(id + 4.), x = (fract(lap) - .5) * span, who = id + floor(lap) * 1.7;
    if (abs(x) > 1.4 + wide) continue;
    float soft = mix(.10, .17, hash(who + 5.)) + wide * .35;
    shade = max(shade, smoothstep(soft, -soft, passer(vec2(x * way, h), uTime * pace * 4.2 + who, hash(who + 2.) < .28)) * mix(.72, .50, soft * 3.));
  }
  // The light that follows the pointer wakes the lamps behind the glass near it.
  vec3 near = vec3(torch.xy - p, max(torch.z, 0.));
  c *= 1. + mix(1.5, .35, uDive) * torch.w * exp(-dot(near, near) * .035);
  shade /= 1. + wide * 1.5;
  return vec4(c * (1. - shade) * (1. - clamp(slab, 0., 1.)) + vec3(.018, .028, .040), shade);
}

// What the frosted side mirrors: the roofs across the courtyard, then the sky.
vec3 across(vec3 p, vec3 d) {
  float t = 17. / max(d.z, .02), x = p.x + d.x * t, y = p.y + d.y * t;
  float roof = x > 34. ? 26. : 19.;
  vec3 wall = uShade * mix(vec3(.30, .22, .20), vec3(.20, .22, .25), step(.45, fract(y * .22))) * (.85 + .3 * hash(floor(x * .4)));
  return mix(wall, sky(vec3(d.x, d.y, -d.z)) * mix(1.4, 1., uDay), smoothstep(-.25, .25, y - roof));
}

vec3 frosted(vec3 p, vec3 d, float pixel) {
  vec3 v = normalize(d);
  float column = floor((p.x - FIRST) / PANE), row = floor((TOP - p.y) / ROW), face = abs(v.z);
  // Rain running down the glass bends what is behind it.
  float run = uRain > 0. ? (noise(vec2(p.x * 7., p.y * .9 + uTime * .8)) - .5) * .22 * uRain : 0.;
  vec4 inside = behind(p.xy + vec2(run, 0.), .22 * (1. / max(face, .15) - 1.));
  float each = .92 + .14 * hash(vec2(column, row));
  vec3 c = inside.rgb * each * mix(1., uLamps, uDay);
  // By day the glass is silver, with whoever is behind it as a soft shadow.
  vec3 day = uShade * vec3(1.02, 1., .97) * .84 + uSunlight * .55 * max(-uFrom.z, 0.) * smoothstep(-1.4, 1.4, p.y - uShadow);
  vec3 near = vec3(torch.xy - p.xy, max(torch.z, 0.));
  day += (uSunlight * .5 + .12) * torch.w * exp(-dot(near, near) * .03);
  c += day * uDay * each * (1. - .55 * inside.a);
  c = mix(c, across(p, d), .05 + .20 * uDay + .50 * pow(1. - face, 4.));
  float x = (p.x - FIRST) / PANE, wide = pixel / max(face, .1);
  float joint = max(line((fract(x + .5) - .5) * PANE, .016, wide), line((fract((TOP - p.y) / ROW + .5) - .5) * ROW, .016, pixel));
  vec2 in_ = min(vec2(.5) - abs(fract(vec2(x, (TOP - p.y) / ROW)) - .5), .5) * vec2(PANE, ROW);
  c *= 1. - .16 * exp(-min(in_.x, in_.y) * 16.);                 // each pane darkens towards its frame
  c = mix(c, vec3(.018, .026, .034) + uShade * uDay * .16, joint * .85);
  return mix(c, vec3(.055, .070, .085) + uShade * uDay * .4, smoothstep(.06 + wide, .06 - wide, p.x));
}

// Through the clear end you look down the passage behind the frosted side.
vec3 clearEnd(vec3 p, vec3 d, float pixel) {
  float row = floor((TOP - p.y) / ROW), bar = line((fract((TOP - p.y) / ROW + .5) - .5) * ROW, .035, pixel);
  vec3 v = normalize(d), c;
  float storey = floorOf(p.y), base = LOW + .5 + storey * STOREY, wake = awake(storey, 1.);
  // Two dark bands cover the lower floors. The upper floor shows its bare edge.
  bool band = row > 6.5 && mod(row, 4.) > 2.5;
  if (band) c = vec3(.010, .016, .022) + uShade * uDay * .05;
  else if (p.y - base > 4.25) c = vec3(.030, .034, .040) + uShade * uDay * .12;
  else {
    float up = ((d.y > 0. ? base + 4.2 : base) - p.y) / d.y, side = (DEEP - .1 - p.z) / d.z, back = 24. / d.x, t = min(min(abs(up), side), back);
    vec3 q = p + d * t;
    float fade = 1. / (1. + q.x * .10);
    if (t == side) {
      float post = line((fract(q.x / 2.4) - .5) * 2.4, .05, pixel * 2.);
      c = mix(vec3(.86, .50, .22), vec3(.98, .70, .40), smoothstep(0., 4., q.y - base)) * (.62 - .30 * post) * fade;
    } else if (t == abs(up) && d.y > 0.) {
      float strip = abs(q.z - 1.2);
      c = vec3(.80, .56, .30) * (.50 + .5 * exp(-strip * 3.)) * fade + vec3(2.2, 1.7, 1.1) * smoothstep(.09 + pixel, .06, strip) * step(.2, fract(q.x / 2.4)) * fade;
    } else c = vec3(.30, .18, .09) * fade;
    c *= 1.05 * wake * (.72 + .28 * smoothstep(0., .5, min(DEEP - .1 - q.z + step(side, t) * .5, 9.))) * (.75 + .25 * smoothstep(0., .6, base + 4.2 - q.y + step(abs(up), t) * .6));
    // Round white columns stand just inside the glass.
    for (int i = 0; i < 3; i++) {
      vec2 o = p.xz - (i == 0 ? vec2(.75, .50) : i == 1 ? vec2(.75, 2.62) : vec2(6.2, 2.62)), e = d.xz;
      float a = dot(e, e), b = dot(o, e), g = b * b - a * (dot(o, o) - .032);
      if (g < 0. || b > 0.) continue;
      float s = (-b - sqrt(g)) / a;
      if (s > t) continue;
      t = s;
      vec2 n = normalize(o + e * s);
      c = vec3(1.15, 1., .82) * (.42 + .80 * max(dot(n, normalize(vec2(.5, .8))), 0.) + .12 * max(-n.x, 0.)) * wake;
    }
    c *= mix(vec3(1.), (uLamps * .6 + uShade * .25) * vec3(.80, 1., 1.02), uDay);
  }
  if (!band) c = mix(c, vec3(.10, .10, .10), line(fract((p.y - LOW - .5) / STOREY) * STOREY - 1.08, .022, pixel) * .8);
  float mirror = .14 + .20 * uDay + .75 * pow(1. - abs(v.x), 4.);
  vec3 near = vec3(torch.yz - p.yz, max(torch.x, 0.));
  c *= 1. + .8 * torch.w * exp(-dot(near, near) * .04);
  c = mix(c, sky(vec3(-d.x, d.y, d.z)) * mix(vec3(1.4), vec3(.60, .78, .90), uDay), mirror);
  float edge = min(p.z, DEEP - p.z);
  return mix(c, vec3(.055, .070, .085) + uShade * uDay * .25, max(bar, smoothstep(.05 + pixel, .05 - pixel, edge)) * .9);
}

// ---------------------------------------------------------------- the whole view

// Snow lying along a roof edge: how deep it is, and its color.
float bank(float x) { return uSettled * (.05 + .10 * noise(vec2(x * .45, 3.)) + .02 * noise(vec2(x * 3., 8.))); }
vec3 drift(vec3 n) { return mix(vec3(dot(uShade, vec3(.3, .5, .2))), uShade, .35) * mix(1.5, 1.9, uDay) + uSunlight * .8 * max(dot(n, uFrom), 0.) + vec3(.022, .028, .038); }

vec3 look(vec3 o, vec3 d, float px) {
  float t = 1e4;
  vec3 c = sky(d), p;
  // The far wing behind the frosted side.
  float s = (LONG + 1. - o.x) / d.x;
  if (s > 0.) { p = o + d * s; if (p.y < 27. && p.z > -14.) { t = s; c = terracotta(o, d, px, LONG + 1.) * mix(.55, .8, uDay); } }
  // The terracotta wall beside the glass.
  s = (.15 - o.x) / d.x;
  if (s > 0. && s < t) {
    p = o + d * s;
    if (p.z > DEEP && p.y >= ROOF && p.y < ROOF + bank(p.z)) { t = s; c = drift(vec3(-1., 0., 0.)); }
    if (p.z > DEEP && p.y < ROOF) {
      t = s;
      float pixel = s * px, u = p.z - 7.8, bay = floor(u / 2.1), w = u - bay * 2.1, pane = p.y - 4.;
      c = terracotta(o, d, px, .15);
      if (u > 0. && w < 1.1 && pane > 0. && pane < 9.) {
        // Tall windows with pale frames, set into the wall.
        float in_ = .30 / d.x, z = w + d.z * in_, y = pane + d.y * in_, unit = floor(y / 2.25);
        float on = step(.45, hash(vec2(bay, unit + 2.))) * smoothstep(.25, .6, noise(vec2(bay * 3.1 + unit, uTime * .04)) + .25);
        if (z > 1.1) c *= .35;
        else {
          c = mix(vec3(.008, .016, .028), vec3(1., .62, .30) * (.22 + .5 * pow(fract(y / 2.25), 2.)) * mix(1., uLamps, uDay), on) + sky(vec3(-d.x, d.y, d.z)) * (.12 + .22 * uDay);
          float trim = max(line(min(z - .06, 1.04 - z), .05, pixel), line((fract(y / 2.25 + .5) - .5) * 2.25, .05, pixel));
          c = mix(c, vec3(.20, .23, .26) + uShade * uDay * .8, trim * .8);
        }
      }
      c = mix(c, vec3(.16, .19, .22) + uShade * uDay * .9, smoothstep(ROOF - .10 - pixel, ROOF - .10 + pixel, p.y));
    }
  }
  // The glass box: the clear end, the frosted side and the underside.
  s = -o.x / d.x;
  if (s > 0. && s < t) { p = o + d * s; if (p.z > 0. && p.z < DEEP && p.y > LOW && p.y < TOP + bank(p.z)) { t = s; c = p.y < TOP ? clearEnd(p, d, s * px) : drift(vec3(-1., 0., 0.)); } }
  s = -o.z / d.z;
  if (s > 0. && s < t) { p = o + d * s; if (p.x > 0. && p.x < LONG && p.y > LOW && p.y < TOP + bank(-p.x)) { t = s; c = p.y < TOP ? frosted(p, d, s * px) : drift(vec3(0., 0., -1.)); } }
  s = (LOW - o.y) / d.y;
  if (s > 0. && s < t) {
    p = o + d * s;
    if (p.x > 0. && p.x < LONG && p.z > 0. && p.z < 9.) {
      t = s;
      float spot = length(vec2(mod(p.x - 1.2, 3.7) - 1.85, p.z - 1.4));
      c = (vec3(.10, .085, .07) + vec3(1., .72, .42) * (.5 * exp(-spot * spot * 2.) + 1.5 * smoothstep(.10, .07, spot))) * mix(1., uLamps, uDay) + uShade * uDay * .4;
    }
  }
  if (t > 9e3 && d.y * 20. < 1.) {
    // Below: the glazed ground floor and the paving, mostly behind the words.
    s = (2.6 - o.z) / d.z;
    p = o + d * s;
    if (s > 0. && p.x > 2. && p.x < LONG && p.y > -1.6 && p.y < LOW) c = vec3(.55, .36, .18) * (.6 - .3 * line((fract(p.x / 1.85) - .5) * 1.85, .05, s * px)) * mix(1., uLamps, uDay) + uShade * uDay * .3;
    else if (d.y < 0.) c = vec3(.020, .028, .038) + uShade * uDay * .5;
  }
  if (t > 9e3 && (uMoon.z > 0. || uAge >= 0.)) {
    vec2 at = vec2(dot(d, vec3(-.7901, 0., .6130)), d.y) * 1.601 / dot(d, vec3(.6130, 0., .7901));
    if (uMoon.z > 0.) c += moonlight(at, 1. / frame.z);
    if (uAge >= 0.) c += shootingStar(at, 1. / frame.z) * (1. - veil);
  }
  // Fog takes what is further away first.
  if (uFog > 0.) c = mix(c, mix(uHorizon, uBright, .4), (1. - exp(-min(t, 90.) * length(d) * .012 * uFog)));
  return c;
}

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

void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  // The part under the frosted glass is blurred anyway, so one sample is enough there.
  int samples = (uUpright ? at.y < .3 : at.x < .47) ? 1 : uSamples;
  float px = 1. / (frame.z * lens.x);
  vec3 c = vec3(0.);
  for (int k = 0; k < samples; k++) {
    vec2 q = gl_FragCoord.xy - .5 + vec2(fract(float(k) * .618 + .5), (float(k) + .5) / float(samples));
    q = (q - frame.xy) / frame.z;
    vec3 s = look(eye, (ahead * lens.x + right * (q.x + lens.y) + vec3(0., q.y + lens.z, 0.)) / lens.x, px * lens.x / lens.x);
    c += s / (1. + .30 * max(s.r, max(s.g, s.b)));
  }
  c /= float(samples);
  if (uRain + uSnow > 0.) {
    float a = falling((gl_FragCoord.xy - frame.xy) / frame.z);
    c = mix(c, c * .6 + (uSnow > uRain ? uBright * .9 + mix(.24, .10, uDay) : uHorizon * .5 + .08), a);
  }
  c *= 1.1;
  if (!uUpright) c *= mix(mix(.76, 1., uDay), 1., smoothstep(.38, .50, at.x));      // a little darker behind the words
  c = pow((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2));
  c = mix(vec3(dot(c, vec3(.25, .65, .10))), c, 1.10);
  c = clamp(c, 0., 1.);
  c = mix(c, c * c * (3. - 2. * c), .32 * uDay);
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
