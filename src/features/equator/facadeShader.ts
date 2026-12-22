/* An office building at dusk, drawn live in the browser. Every floor is a row
   of tall metal louvers that turn slowly in a wave. Closed, they carry the
   evening sky. Open, they catch the light of the rooms behind them.
   Nothing is loaded: the louvers, rooms and sky are all calculated here. */

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime;
uniform bool uUpright;
flat out vec3 eye, ahead, right, up;
flat out vec3 frame;                       // where the picture is centred, and its size
flat out vec2 touch;                       // where the pointer falls on the building
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0., 1.);
  float s = uTime * .05, yaw = -.82 + .012 * sin(s), pitch = .5;
  eye = vec3(.35 * sin(s * 1.3), 1.6 + .12 * sin(s * .9), -8.);
  ahead = vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch));
  right = normalize(vec3(ahead.z, 0., -ahead.x));
  up = cross(ahead, right);
  // Framed for the clear part of the hero: the right half, or the top on upright screens.
  float size = uUpright ? max(uRes.x * 1.05, uRes.y * .42) : max(uRes.y, uRes.x * .4286);
  frame = vec3(uUpright ? vec2(.5 * uRes.x, uRes.y - size * .5) : vec2(.72, .5) * uRes, size);
  vec2 q = (uPointer * uRes - frame.xy) / frame.z;
  vec3 d = ahead * .95 + right * q.x + up * q.y;
  touch = d.z > .05 ? (eye + d * (-eye.z / d.z)).xy : vec2(1e4);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uTouch;
uniform int uSamples;
uniform bool uUpright;
flat in vec3 eye, ahead, right, up;
flat in vec3 frame;
flat in vec2 touch;
out vec4 color;

const float PITCH = .62;                   // distance between louvers
const vec2 LOUVER = vec2(.315, .022);      // half their width and thickness
const float FLOOR = 3.3, SLAB = .34, FLOORS = 5.;
const float FRONT = -.36, GLASS = .42;     // depth of the floor edges and of the windows
const vec3 WARM = vec3(1., .55, .19);

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

vec3 sky(vec3 d) {
  float h = clamp(d.y, -.2, 1.), west = .5 + .5 * d.x / max(length(d.xz), 1e-3);
  vec3 low = mix(vec3(.10, .27, .28), vec3(.80, .42, .20), west * west * west);
  vec3 c = mix(low, vec3(.020, .092, .158), smoothstep(-.05, .30, h));
  return mix(c, vec3(.006, .022, .058), smoothstep(.2, .85, h));
}
float cloud(vec3 d) {
  vec2 p = d.xy / (.3 + abs(d.y));
  float n = .65 * noise(p * vec2(1.5, 3.2) + vec2(uTime * .014, 0.)) + .35 * noise(p * vec2(4.1, 8.) + vec2(uTime * .02, 3.));
  return smoothstep(.42, .95, n) * (1. - abs(d.y));
}

// How far louver i on floor j has turned, from 0 to 1. It opens near the pointer.
float opened(float i, float j) {
  float w = .5 + .5 * sin(i * .27 - uTime * .22 + j * .75 + 1.1 * sin(i * .045 + j * 1.9 + uTime * .048));
  vec2 away = (vec2(i, j) + .5) * vec2(PITCH, FLOOR) - touch;
  w = mix(w, 1., uTouch * exp(-dot(away * away, vec2(.35, .12))));
  return w * w * (3. - 2. * w);
}

// A lit office behind the glass, traced as a plain box with strip lights.
vec3 room(vec3 o, vec3 d, float t, float j) {
  vec3 p = o + d * t;
  float top = (j + 1.) * FLOOR - SLAB - .06, base = j * FLOOR, wide = PITCH * 7., k = floor(p.x / wide);
  float lit = (.45 + .75 * hash(vec2(k, j * 3. + 1.))) * (hash(vec2(k * 1.7, j + 4.)) < .16 ? .22 : 1.);
  float back = 5.5 / d.z, level = (d.y > 0. ? top - p.y : base - p.y) / d.y, side = ((d.x > 0. ? k + 1. : k) * wide - p.x) / d.x;
  float s = min(back, min(level, side));
  vec3 q = p + d * s;
  q.z -= GLASS;
  vec3 c = mix(vec3(1., .52, .19), vec3(1., .66, .34), hash(vec2(k + 9., j))) * lit * .72;
  float strip = abs(fract(q.x / (PITCH * 3.5) + .25) - .5), fade = exp(-q.z * .16), v = (q.y - base) / (top - base);
  if (s == level) {
    if (d.y <= 0.) return c * .16;
    float lamp = (1. - smoothstep(.030, .045, strip)) * step(.5, q.z) * (1. - smoothstep(4.6, 4.9, q.z));
    return c * (.34 + .30 * exp(-strip * 7.)) * (.65 + .35 * fade) + lamp * lit * vec3(2.6, 1.95, 1.15);
  }
  if (s == side) return c * mix(.18, .62, v) * (.7 + .3 * fade);
  return c * mix(.16, .58, v * v) * (.75 + .35 * exp(-strip * 5.));
}

vec3 building(vec3 o, vec3 d) {
  float t0 = d.z < .004 ? 1e4 : (FRONT - o.z) / d.z;
  vec3 p = o + d * t0;
  if (d.z < .004 || p.y > FLOORS * FLOOR)
    return sky(d) + mix(vec3(.05, .08, .09), vec3(.16, .09, .06), smoothstep(-.2, .9, d.x)) * cloud(d);
  float j = floor(p.y / FLOOR), y = p.y - j * FLOOR, haze = .8 * smoothstep(14., 75., t0);
  if (y > FLOOR - SLAB) {
    y -= FLOOR - SLAB;
    vec3 c = sky(vec3(d.x, abs(d.y) * .5 + .1, -d.z)) * .36 + vec3(.012, .03, .045) + WARM * .10 * (1. - smoothstep(0., .10, y));
    return c * (.45 + .55 * smoothstep(0., .05, y) * smoothstep(0., .03, SLAB - y));
  }

  float ceiling = d.y > 0. ? ((j + 1.) * FLOOR - SLAB - o.y) / d.y : 1e5, t = min((GLASS - o.z) / d.z, ceiling);
  bool hit = false, edge = false;
  vec2 normal = vec2(0.);
  float across = 0., turn = 0., ajar = 0., id = 0., dir = sign(d.x), first = floor(p.x / PITCH) - dir;
  for (int k = 0; k < 8; k++) {            // the first louver in the way, if any
    float i = first + dir * float(k), w = opened(i, j), a = mix(.16, 1.42, w);
    ajar = max(ajar, w);
    vec2 u = vec2(cos(a), sin(a)), n = vec2(-u.y, u.x), c = o.xz - vec2((i + .5) * PITCH, -.02);
    vec2 ro = vec2(dot(c, u), dot(c, n)), rd = vec2(dot(d.xz, u), dot(d.xz, n)), m = 1. / rd;
    vec2 near = -m * ro - abs(m) * LOUVER, far = -m * ro + abs(m) * LOUVER;
    float enter = max(near.x, near.y);
    if (enter < min(far.x, far.y) && enter > t0 * .5 && enter < t) {
      t = enter; hit = true; turn = w; id = i;
      edge = near.x > near.y;
      normal = edge ? -sign(rd.x) * u : -sign(rd.y) * n;
      across = (ro.x + rd.x * t) / LOUVER.x;
      break;
    }
  }

  vec3 h = o + d * t;
  float v = (h.y - j * FLOOR) / (FLOOR - SLAB), glow = .6 + .4 * hash(vec2(floor(h.x / (PITCH * 7.)), j * 3. + 1.));
  if (!hit) {
    if (t == ceiling) {
      float z = (h.z - FRONT) / (GLASS - FRONT);
      return mix(sky(vec3(d.x, .2, -1.)) * .25, WARM * .55 * glow, z * z);
    }
    // Light comes up as the louvers part, so narrow gaps don't glitter.
    return mix(room(o, d, t, j) * smoothstep(.12, .62, ajar), sky(vec3(d.xy, -d.z)), .05 + .6 * pow(1. - d.z / length(d), 4.));
  }

  float brushed = (noise(vec2(across * 22. + id * 7., h.y * .35)) - .5) * (1. - smoothstep(6., 26., t * length(d)));
  vec3 metal = vec3(.26, .40, .46) * (1. + .12 * brushed), n = vec3(normal.x, 0., normal.y), r = normalize(reflect(d, n));
  float inward = .5 + .5 * n.z, shut = mix(.55, 1., turn);
  vec3 c = metal * sky(normalize(vec3(n.x * .6, .35, n.z))) * 1.25 * (1. - inward) * shut * mix(.72, 1.06, v);
  c += vec3(.84, .74, .62) * WARM * inward * glow * (.55 + .55 * v) * (1.05 + .75 * clamp((h.z + .02) / LOUVER.x, -1., 1.)) * shut;
  vec3 seen = r.z > 0. ? WARM * (.75 + .5 * v) * glow
    : sky(vec3(r.x, r.y * .8 + .05, r.z)) + vec3(.11, .13, .14) * cloud(vec3(r.x, abs(r.y) * .6 + .12, r.z));
  c += seen * (.10 + .04 * brushed + .75 * pow(1. - abs(dot(d, n)), 3.)) * .95;
  if (edge) c = mix(c * .3, mix(c, sky(vec3(.7, .12, -.6)) * 1.1 + WARM * .10, .6), smoothstep(.45, .85, turn));
  c *= .94 + .12 * hash(id + j * 57.);
  return mix(c, metal * sky(vec3(-.4, .4, -1.)) + WARM * .16, haze);
}

void main() {
  vec3 c = vec3(0.);
  // The part under the frosted glass is blurred anyway, so one sample is enough there.
  vec2 at = gl_FragCoord.xy / uRes;
  int samples = (uUpright ? at.y < .3 : at.x < .47) ? 1 : uSamples;
  for (int k = 0; k < samples; k++) {
    vec2 q = gl_FragCoord.xy - .5 + vec2(fract(float(k) * .618 + .5), (float(k) + .5) / float(samples));
    q = (q - frame.xy) / frame.z;
    vec3 s = building(eye, normalize(ahead * .95 + right * q.x + up * q.y));
    c += s / (1. + .35 * max(s.r, max(s.g, s.b)));
  }
  c *= 1.3 / float(samples);
  c = pow((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2));
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
