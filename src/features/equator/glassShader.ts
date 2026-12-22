/* The glass corner of the Ross School of Business at night, drawn live in the
   browser from the viewpoint of Tim Griffith's courtyard photograph for KPF
   (public/consulting/ross-court-2880.webp). A long box of frosted glass hangs
   over the courtyard, clear at its end, with the terracotta wall behind it.
   One unit is a metre. x runs along the frosted side from the corner, z along
   the clear end and the terracotta, and y up from the photographer's eye. The
   sizes come from the photograph's vanishing points. */

export const VERTEX = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uTime, uDive, uTouch;
uniform bool uUpright;
flat out vec3 eye, ahead, right, frame, lens;   // frame: centre and size of the picture. lens: length and shift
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
  // One light drifts across the wall. It dims when the pointer brings its own.
  lamp = vec4(-5., 9. + 3. * sin(s * 2.3 + 1.), 7. + 7. * sin(s * 3.1 + .6), 1. - .65 * uTouch);
  vec2 to = uUpright ? uPointer : vec2(max(uPointer.x, .56), uPointer.y);  // over the words it lights the glass beside them
  vec3 d = aim((to * uRes - frame.xy) / frame.z);
  float side = d.z > .01 ? -eye.z / d.z : 1e4, end = d.x > .01 && eye.x < 0. ? -eye.x / d.x : 1e4;
  bool front = eye.x + d.x * side > 0.;
  torch = vec4(eye + d * min(front ? side : end, 60.) + (front ? vec3(0., 0., -2.6) : vec3(-3., 0., 0.)), 1.5 * uTouch);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uDive;
uniform int uSamples;
uniform bool uUpright;
flat in vec3 eye, ahead, right, frame, lens;
flat in vec4 lamp, torch;
out vec4 color;

const float LOW = 2.8, TOP = 17.2, LONG = 43., DEEP = 3.15, ROOF = 16.2;   // the glass box and the terracotta roof
const float ROW = 1.2, PANE = 3.7, FIRST = 2.33, STOREY = 4.8;             // glass panes and floors
const float CELL = .62, TOOTH = .1033, SET = .035;                         // terracotta panels and flutes
const vec3 CLAY = vec3(.40, .115, .046);

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A line of a given half width, softened to the size of a pixel.
float line(float x, float w, float px) { return smoothstep(w + px, max(w - px, 0.), abs(x)) * min(1., w / px + .15); }

vec3 sky(vec3 d) {
  float h = d.y / length(d);
  vec3 c = mix(vec3(.036, .092, .165), vec3(.005, .016, .052), smoothstep(.0, .72, h));
  // Thin high cloud, lit a little by the town.
  vec2 q = d.xz / (max(d.y, 0.) + .22) * mat2(.8, -.6, .6, .8) * vec2(.9, 2.3) + uTime * vec2(.006, .003);
  float cloud = .5 * noise(q) + .27 * noise(q * 2.3 + 7.) + .15 * noise(q * 5.1 + 3.) + .08 * noise(q * 11.);
  return c + vec3(.030, .046, .066) * smoothstep(.46, .86, cloud) * smoothstep(-.05, .3, h);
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
  vec3 c = vec3(.030, .062, .115) * open;
  float high = max(dot(n, normalize(vec3(-.6, .5, .62))), 0.);
  c += vec3(.085, .150, .26) * high * (hit.flute ? clear(vec2(p.z, p.x - set), vec2(.62, -.6), hit.groove) : 1.);
  for (int i = 0; i < 2; i++) {
    vec4 from = i == 0 ? lamp : torch;
    if (from.w < .01) continue;
    vec3 l = from.xyz - p;
    float far = length(l);
    l /= far;
    float lit = max(dot(n, l), 0.) + .25 * pow(max(dot(reflect(-l, n), v), 0.), 14.);
    if (hit.flute) lit *= clear(vec2(p.z, p.x - set), l.zx, hit.groove);
    c += vec3(1.5, .82, .33) * 7. * lit * from.w / (4. + far * far);
  }
  c += vec3(.050, .036, .028) * open * exp(-max(p.z - DEEP, 0.) * .12);
  return CLAY * tone * (1. - .8 * min(gap, 1.)) * c * 1.9 + vec3(.004, .012, .026) * open;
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
// soft. Seen from the side the glass blurs more along the wall, by wide.
vec3 behind(vec2 p, float wide) {
  float storey = floorOf(p.y), h = p.y - (LOW + .5 + storey * STOREY), wake = awake(storey, p.x);
  if (storey < -.5) return vec3(.02, .03, .04);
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
  vec2 near = torch.xy - p;
  c *= 1. + mix(1.5, .35, uDive) * torch.w * exp(-dot(near, near) * .035) * step(-6., torch.z) * step(torch.z, 0.);
  c *= 1. - shade / (1. + wide * 1.5);
  return c * (1. - clamp(slab, 0., 1.)) + vec3(.018, .028, .040);
}

vec3 frosted(vec3 p, vec3 d, float pixel) {
  vec3 v = normalize(d);
  float column = floor((p.x - FIRST) / PANE), row = floor((TOP - p.y) / ROW), face = abs(v.z);
  vec3 c = behind(p.xy, .22 * (1. / max(face, .15) - 1.)) * (.92 + .14 * hash(vec2(column, row)));
  c = mix(c, sky(vec3(d.x, d.y, -d.z)) * 1.4, .05 + .50 * pow(1. - face, 4.));
  float x = (p.x - FIRST) / PANE, wide = pixel / max(face, .1);
  float joint = max(line((fract(x + .5) - .5) * PANE, .016, wide), line((fract((TOP - p.y) / ROW + .5) - .5) * ROW, .016, pixel));
  vec2 in_ = min(vec2(.5) - abs(fract(vec2(x, (TOP - p.y) / ROW)) - .5), .5) * vec2(PANE, ROW);
  c *= 1. - .16 * exp(-min(in_.x, in_.y) * 16.);                 // each pane darkens towards its frame
  c = mix(c, vec3(.018, .026, .034), joint * .85);
  return mix(c, vec3(.055, .070, .085), smoothstep(.06 + wide, .06 - wide, p.x));
}

// Through the clear end you look down the passage behind the frosted side.
vec3 clearEnd(vec3 p, vec3 d, float pixel) {
  float row = floor((TOP - p.y) / ROW), bar = line((fract((TOP - p.y) / ROW + .5) - .5) * ROW, .035, pixel);
  vec3 v = normalize(d), c;
  float storey = floorOf(p.y), base = LOW + .5 + storey * STOREY, wake = awake(storey, 1.);
  // Two dark bands cover the lower floors. The upper floor shows its bare edge.
  bool band = row > 6.5 && mod(row, 4.) > 2.5;
  if (band) c = vec3(.010, .016, .022);
  else if (p.y - base > 4.25) c = vec3(.030, .034, .040);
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
  }
  if (!band) c = mix(c, vec3(.10, .10, .10), line(fract((p.y - LOW - .5) / STOREY) * STOREY - 1.08, .022, pixel) * .8);
  float mirror = .14 + .75 * pow(1. - abs(v.x), 4.);
  c *= 1. + .8 * torch.w * exp(-dot(torch.yz - p.yz, torch.yz - p.yz) * .04);
  c = mix(c, sky(vec3(-d.x, d.y, d.z)) * 1.4, mirror);
  float edge = min(p.z, DEEP - p.z);
  return mix(c, vec3(.055, .070, .085), max(bar, smoothstep(.05 + pixel, .05 - pixel, edge)) * .9);
}

// ---------------------------------------------------------------- the whole view

vec3 look(vec3 o, vec3 d, float px) {
  float t = 1e4;
  vec3 c = sky(d), p;
  // The far wing behind the frosted side.
  float s = (LONG + 1. - o.x) / d.x;
  if (s > 0.) { p = o + d * s; if (p.y < 27. && p.z > -14.) { t = s; c = terracotta(o, d, px, LONG + 1.) * .55; } }
  // The terracotta wall beside the glass.
  s = (.15 - o.x) / d.x;
  if (s > 0. && s < t) {
    p = o + d * s;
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
          c = mix(vec3(.008, .016, .028), vec3(1., .62, .30) * (.22 + .5 * pow(fract(y / 2.25), 2.)), on) + sky(vec3(-d.x, d.y, d.z)) * .12;
          float trim = max(line(min(z - .06, 1.04 - z), .05, pixel), line((fract(y / 2.25 + .5) - .5) * 2.25, .05, pixel));
          c = mix(c, vec3(.20, .23, .26), trim * .8);
        }
      }
      c = mix(c, vec3(.16, .19, .22), smoothstep(ROOF - .10 - pixel, ROOF - .10 + pixel, p.y));
    }
  }
  // The glass box: the clear end, the frosted side and the underside.
  s = -o.x / d.x;
  if (s > 0. && s < t) { p = o + d * s; if (p.z > 0. && p.z < DEEP && p.y > LOW && p.y < TOP) { t = s; c = clearEnd(p, d, s * px); } }
  s = -o.z / d.z;
  if (s > 0. && s < t) { p = o + d * s; if (p.x > 0. && p.x < LONG && p.y > LOW && p.y < TOP) { t = s; c = frosted(p, d, s * px); } }
  s = (LOW - o.y) / d.y;
  if (s > 0. && s < t) {
    p = o + d * s;
    if (p.x > 0. && p.x < LONG && p.z > 0. && p.z < 9.) {
      t = s;
      float spot = length(vec2(mod(p.x - 1.2, 3.7) - 1.85, p.z - 1.4));
      c = vec3(.10, .085, .07) + vec3(1., .72, .42) * (.5 * exp(-spot * spot * 2.) + 1.5 * smoothstep(.10, .07, spot));
    }
  }
  if (t > 9e3 && d.y * 20. < 1.) {
    // Below: the glazed ground floor and the paving, mostly behind the words.
    s = (2.6 - o.z) / d.z;
    p = o + d * s;
    if (s > 0. && p.x > 2. && p.x < LONG && p.y > -1.6 && p.y < LOW) c = vec3(.55, .36, .18) * (.6 - .3 * line((fract(p.x / 1.85) - .5) * 1.85, .05, s * px));
    else if (d.y < 0.) c = vec3(.020, .028, .038);
  }
  return c;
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
  c *= 1.1 / float(samples);
  if (!uUpright) c *= mix(.76, 1., smoothstep(.38, .50, at.x));      // a little darker behind the words
  c = pow((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2));
  c = mix(vec3(dot(c, vec3(.25, .65, .10))), c, 1.10);
  color = vec4(c + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
