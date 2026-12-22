/* The terracotta wall of the Ross School of Business from an arm's length
   away at night, drawn live in the browser. The pattern is the building's own:
   smooth panels beside panels of fine flutes cut at 45 degrees, angled one way
   and then the other, so the same clay reads as three shades. Between them
   are deep window bays behind upright terracotta blades.
   The wall is the same at every height, so a ray only has to be followed in
   plan. One unit is a metre: x runs along the wall, y up and z into it, with
   the smooth panels at zero. */

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uDive;                // uDive: 0 at arm's length, 1 right up against the clay
uniform bool uUpright;
flat out vec3 eye, ahead, right, up;
flat out vec3 frame;                       // where the picture is centred, and its size
flat out vec2 touch;                       // where the pointer falls on the wall
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  // Scrolling pushes in along the view until a few flutes fill the picture. The
  // distance shrinks by an even share at each step, so the zoom keeps its pace.
  float s = uTime * .05, go = mix(uDive, smoothstep(0., 1., uDive), .6), sway = 1. - .6 * go;
  float into = (1. - pow(.206, go)) / (1. - .206);
  float yaw = mix(.5, .62, go) + sway * .02 * sin(s * 1.3), pitch = mix(.5, .42, go) + sway * .012 * sin(s * .9 + 1.), roll = mix(-.25, -.21, go);
  eye = mix(vec3(2.35, 1.7, -1.75), vec3(2.57, 2.3, -.36), into) + sway * vec3(.22 * sin(s), .10 * sin(s * .7), 0.);
  ahead = vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  vec3 r = vec3(cos(yaw), 0., -sin(yaw)), u = cross(ahead, r);
  right = r * cos(roll) + u * sin(roll);
  up = u * cos(roll) - r * sin(roll);
  float size = uUpright ? max(uRes.x * 1.05, uRes.y * .4725) : max(uRes.y, uRes.x * .4286);
  frame = vec3(uUpright ? vec2(.5 * uRes.x, uRes.y - size * .5) : vec2(.75, .5) * uRes, size);
  vec2 q = (uPointer * uRes - frame.xy) / frame.z;
  vec3 d = ahead * .8 + right * q.x + up * q.y;
  touch = d.z > .05 ? (eye - d * (eye.z / d.z)).xy : vec2(1e4);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uTouch, uDive;
uniform int uSamples;
uniform bool uUpright;
flat in vec3 eye, ahead, right, up;
flat in vec3 frame;
flat in vec2 touch;
out vec4 color;

const vec3 CLAY = vec3(.36, .100, .042), WARM = vec3(.80, .42, .19);
const float CELL = .60, TOOTH = .10, SET = .035;      // panel, flute, and how far flutes sit behind the smooth face
const float DEEP = 1.15, STOREY = 3.7;                // depth of a window bay, and floor to floor
const int SMOOTH = 0, FLUTE = 1, BAY = 2, BLADE = 3, REVEAL = 4, SKY = 5;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

// ---------------------------------------------------------------- the wall in plan

// What stands at a panel: 0 smooth, 1 flutes facing right, -1 flutes facing left, 2 a window bay.
int kind(float cell) {
  float k = mod(cell, 10.);
  if (k > 6.5) return 2;
  k = mod(k, 3.);
  return k < .5 ? 0 : k < 1.5 ? 1 : -1;
}
// How far a blade has turned, from 0 to 1. Blades open in a slow wave, and near the pointer.
float opened(float i) {
  float w = smoothstep(.22, .95, .5 + .5 * sin(i * .42 - uTime * .24 + 1.1 * sin(i * .13 + uTime * .05)));
  float away = (i + .5) * CELL - touch.x;
  return mix(w, 1., uTouch * exp(-away * away * .5));
}

struct Hit { float t; vec2 n; int id; float across, turn, row; };

Hit trace(vec2 o, vec2 d) {
  Hit hit = Hit(1e4, vec2(0., -1.), SKY, 0., 0., 0.);
  if (d.y < .02) return hit;
  float t = -o.y / d.y, dir = d.x < 0. ? -1. : 1., inv = 1. / (abs(d.x) < 1e-5 ? 1e-5 * dir : d.x);
  float cell = floor((o.x + d.x * t) / CELL);
  for (int c = 0; c < 6; c++) {
    int k = kind(cell);
    float z = o.y + d.y * t;
    if (k == 0) {
      hit.t = t; hit.id = SMOOTH; hit.row = cell;
      if (z > 1e-3) hit.n = vec2(-dir, 0.);
      return hit;
    }
    if (k == 2) break;
    float leave = ((dir > 0. ? cell + 1. : cell) * CELL - o.x) * inv, face = float(k);
    float j = floor((o.x + d.x * t) / TOOTH + dir * 1e-3);
    for (int n = 0; n < 6; n++) {
      float x0 = j * TOOTH, next = min(((dir > 0. ? x0 + TOOTH : x0) - o.x) * inv, leave);
      // The long face runs at 45 degrees from a ridge back into the wall.
      float from = face > 0. ? x0 : x0 + TOOTH;
      float s = (SET - o.y + (o.x - from) * face) / (d.y - d.x * face);
      if (s > t - 1e-4 && s < next + 1e-4) {
        hit = Hit(s, vec2(face, -1.) * .70711, FLUTE, face, 0., j);
        return hit;
      }
      if (next >= leave - 1e-5) break;
      if (face * dir > 0. && o.y + d.y * next > SET) {         // the short face between two flutes
        hit = Hit(next, vec2(-dir, 0.), FLUTE, face, 0., j + dir);
        return hit;
      }
      t = next;
      j += dir;
    }
    t = leave;
    cell += dir;
  }
  // A window bay: blades in front, a reveal at each side and glass at the back.
  float first = floor(cell / 10.) * 10. + 7., x0 = first * CELL, x1 = x0 + 3. * CELL;
  float back = (DEEP - o.y) / d.y, side = ((dir > 0. ? x1 : x0) - o.x) * inv;
  hit = Hit(back, vec2(0., -1.), BAY, 0., 0., first);
  if (side < back) hit = Hit(side, vec2(-dir, 0.), REVEAL, 0., 0., first);
  float i = floor((o.x + d.x * t) / CELL) - dir;
  for (int n = 0; n < 7; n++) {
    if (i > first - .5 && i < first + 2.5) {
      float s = opened(i), a = mix(.32, 1.22, s);
      vec2 u = vec2(cos(a), sin(a)), m = vec2(-u.y, u.x), size = vec2(.285, .026), p = o - vec2((i + .5) * CELL, .36);
      vec2 ro = vec2(dot(p, u), dot(p, m)), rd = vec2(dot(d, u), dot(d, m)), q = 1. / rd;
      vec2 near = -q * ro - abs(q) * size, far = -q * ro + abs(q) * size;
      float enter = max(near.x, near.y);
      if (enter < min(far.x, far.y) && enter < hit.t && enter > 0.) {
        hit = Hit(enter, near.x > near.y ? -sign(rd.x) * u : -sign(rd.y) * m, BLADE, (ro.x + rd.x * enter) / size.x, s, i);
        break;
      }
    }
    i += dir;
  }
  return hit;
}

// ---------------------------------------------------------------- light

// Two lights pass slowly along the wall, one after the other. Flutes that face
// a light glow until it has gone by, then the ones that face the other way do.
vec4 lampAt(int i) {
  float at = fract(uTime / 30. + .5 * float(i));
  return vec4(at * 12. - 1.5, 2.4 + .8 * float(i), -1.3, smoothstep(0., .16, at) * smoothstep(1., .84, at));
}

// Whether the ridges either side of a flute let light through from direction l.
float clear(vec3 p, vec3 l, float groove) {
  float ridge = (groove + step(0., l.x)) * TOOTH;
  float z = p.z + (ridge - p.x) * l.z / l.x;
  return smoothstep(.008, -.004, z - SET);
}

vec3 clay(vec3 p, vec3 n, vec3 v, float id, float pixel) {
  // Pressed clay: a shade for each tile, fine drag lines down its length and a little grain.
  float course = floor(p.y / .92), fine = smoothstep(.012, .002, pixel);
  float along = p.x * 1.0 + p.z * .8;
  float tone = .86 + .24 * hash(vec2(floor(id), course)) + .10 * (noise(vec2(along * 5., p.y * .7)) - .5);
  tone *= 1. + fine * (mix(.16, .07, uDive) * (noise(vec2(along * 190., p.y * 2.2)) - .5) + .14 * (noise(vec2(along, p.y) * 85.) - .5));
  tone *= 1. + smoothstep(.0022, .0006, pixel) * (.16 * (noise(vec2(along * 900., p.y * 9.)) - .5) + .20 * (noise(vec2(along, p.y) * 420.) - .5));
  float joint = abs(fract(p.y / .92) - .5) * .92, gap = smoothstep(.460 - .0045 - pixel, .460 - .002, joint);
  return CLAY * tone * (1. - .85 * gap * (1. - .75 * smoothstep(.005, .011, pixel)));
}
// Light arriving at a face of the clay. shade is how open the spot is, groove which flute it is in.
vec3 light(vec3 p, vec3 n, vec3 v, bool flute, float groove, float shade) {
  vec3 c = vec3(.042, .084, .147) * shade * (.6 - .4 * n.z), m = normalize(vec3(.80, .35, -.62));
  float sky = max(dot(n, m), 0.);
  if (flute) {
    sky *= clear(p, m, groove);
    c += vec3(.060, .046, .042) * shade;             // light passed on from flute to flute
  }
  c += vec3(.12, .24, .43) * sky;
  float near = 1. + .7 * uDive;                      // the lights come up as the view moves in
  for (int i = 0; i < 2; i++) {
    vec4 lamp = lampAt(i);
    vec3 l = lamp.xyz - p;
    float far = length(l);
    l /= far;
    float lit = max(dot(n, l), 0.) + .30 * pow(max(dot(reflect(-l, n), v), 0.), 14.);
    if (flute) lit *= clear(p, l, groove);
    c += vec3(1.38, .74, .27) * lit * lamp.w * near / (.5 + far * far * .55);
  }
  return c;
}

// A lit office behind the glass, traced as a plain box.
vec3 room(vec3 q, vec3 d, float seed) {
  float storey = floor(q.y / STOREY), base = storey * STOREY, k = floor(q.x / 7.2);
  float use = mix(.35, 1., smoothstep(.15, .45, noise(vec2(k * 3.7 + storey * 1.9, uTime * .05)))) * (.75 + .4 * hash(vec2(k, storey)));
  if (q.y - base < .5) return vec3(.020, .026, .034);           // the edge of the floor
  float level = (d.y > 0. ? base + STOREY - .1 - q.y : base + .5 - q.y) / d.y, back = 6. / d.z, t = min(back, level);
  vec3 h = q + d * t, c = mix(vec3(1., .37, .07), vec3(1., .48, .14), hash(vec2(k + 9., storey))) * use;
  float strip = abs(fract(h.x / 2.4) - .5) * 2.4;
  if (t == level && d.y > 0.) return c * (.42 + .38 * exp(-strip * 2.)) + (1. - smoothstep(.06, .09, strip)) * step(.3, h.z) * use * vec3(1.5, 1., .5);
  if (t == level) return c * .22;
  float panel = abs(fract(h.x / 1.2) - .5) * 1.2;                // wood panels on the far wall
  return c * mix(.34, .80, (h.y - base) / STOREY) * (1. - .5 * smoothstep(.585, .592, panel)) * (.9 + .2 * hash(floor(h.x / 1.2 + .5)));
}

vec3 look(vec3 o, vec3 d, float px) {
  Hit hit = trace(o.xz, d.xz);
  vec3 dusk = mix(vec3(.030, .085, .125), vec3(.006, .020, .055), smoothstep(-.1, .6, d.y));
  if (hit.id == SKY) return dusk;
  vec3 p = o + d * hit.t, n = vec3(hit.n.x, 0., hit.n.y), v = -normalize(d), c;
  float pixel = hit.t * px;
  if (hit.id == SMOOTH) {
    c = clay(p, n, v, hit.row, pixel) * light(p, n, v, false, 0., 1.);
  } else if (hit.id == FLUTE) {
    float depth = clamp((p.z - SET) / TOOTH, 0., 1.);
    c = clay(p, n, v, floor(p.x / CELL + .001 * n.x) + 40., pixel) * light(p, n, v, true, hit.row + (n.z > -.1 ? n.x : 0.), 1. - .75 * depth);
  } else if (hit.id == BAY) {
    c = room(vec3(p.xy, 0.), d, 1.);
    float bar = min(abs(p.x - (hit.row + 1.5) * CELL), abs(fract(p.y / STOREY - .43) - .5) * STOREY);
    c = mix(c, vec3(.012, .016, .02), smoothstep(.026 + pixel, .026 - pixel, bar));
    c = mix(c, dusk * 1.5, .06 + .5 * pow(1. - abs(v.z), 4.));
  } else {
    float storey = fract(p.y / STOREY), glow = smoothstep(.10, .24, storey) * smoothstep(1.02, .88, storey) * .35 + .65;
    float deep = clamp(p.z / DEEP, 0., 1.);
    c = clay(p, n, v, hit.row + (hit.id == BLADE ? 80. : 60.), pixel);
    vec3 fall = light(p, n, v, false, 0., .8 - .6 * deep);
    if (hit.id == REVEAL) fall = fall * (1. - .6 * deep) + WARM * glow * (.10 + 1.7 * deep * deep);
    else {
      float inward = .5 + .5 * n.z, ajar = smoothstep(.02, .5, hit.turn);
      fall += WARM * glow * inward * (.15 + .85 * ajar) * (.35 + 1.5 * deep) * 1.6;
      fall += WARM * glow * ajar * .22 * (1. - inward);
    }
    c *= fall;
  }
  // Fired clay has a faint sheen, which picks up the blue of the night in the shadows.
  if (hit.id != BAY) c += vec3(.005, .017, .037) * (.35 + .65 * pow(1. - abs(dot(n, v)), 3.)) * (hit.id == FLUTE ? 1. - .7 * clamp((p.z - SET) / TOOTH, 0., 1.) : 1. - .8 * clamp(p.z / DEEP, 0., 1.));
  return mix(c, dusk * .6, 1. - exp(-max(hit.t - 5., 0.) * .035));
}

void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  // The part under the frosted glass is blurred anyway, so one sample is enough there.
  int samples = (uUpright ? at.y < .3 : at.x < .47) ? 1 : uSamples;
  float px = 1. / (frame.z * .8);
  vec3 c = vec3(0.);
  for (int k = 0; k < samples; k++) {
    vec2 q = gl_FragCoord.xy - .5 + vec2(fract(float(k) * .618 + .5), (float(k) + .5) / float(samples));
    q = (q - frame.xy) / frame.z;
    vec3 s = look(eye, normalize(ahead * .8 + right * q.x + up * q.y), px);
    c += s / (1. + .30 * max(s.r, max(s.g, s.b)));
  }
  c *= 1.1 / float(samples);
  c = pow((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2));
  c = mix(vec3(dot(c, vec3(.25, .65, .10))), c, 1.12);
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
