/** Real people behind frosted glass, from people.avif: Microsoft Rocketbox bodies
 *  (MIT License, Copyright (c) 2020 Microsoft) moved by its motion capture,
 *  seen from the side. Who is who:
 *  0  man with a backpack, red winter jacket
 *  1  woman in a camel coat with a shoulder bag
 *  2  grey-haired man in a tweed jacket with a coffee, brisk
 *  3  woman in a hijab and olive tunic (white in the sheet, colored below)
 *  4  woman in a dark suit with a white cane
 *  5  man in a rigid-frame manual wheelchair, pushing
 *  6  woman in a power wheelchair, hand on the joystick
 *  7  man in a blue sweater on forearm crutches
 *  PERSON[who] is (metres walked in one full cycle, natural speed in metres a
 *  second, half width in metres). `person(who, walked, p, soft)` is their
 *  colour in linear light, lit by the corridor's lamps, and how much they
 *  cover. At most four texture reads. The texture needs mipmaps, linear filters
 *  and v running up. Coverage is in its alpha, so load it from an Image, or
 *  from createImageBitmap with premultiplyAlpha 'none'. */
export const PEOPLE = `
uniform sampler2D uPeople;
const int PERSONS = 8;
const vec3 PERSON[8] = vec3[8](
  vec3(1.4635, 1.3067, .54),
  vec3(1.476, 1.2615, .5),
  vec3(1.5677, 1.4252, .57),
  vec3(1.4771, 1.1363, .52),
  vec3(1.3598, 1.1331, .9),
  vec3(1.0821, 1.0821, .53),
  vec3(2.6, 1.3, .52),
  vec3(1.1751, .8276, .5));
// Where each person's drawings sit in the sheet: left, top, width, height, in dots.
const vec4 FRAME[8] = vec4[8](
  vec4(1568., 0., 80., 112.),
  vec4(0., 1112., 72., 112.),
  vec4(0., 672., 80., 112.),
  vec4(0., 1008., 72., 104.),
  vec4(608., 0., 120., 112.),
  vec4(0., 0., 80., 96.),
  vec4(1888., 0., 72., 88.),
  vec4(320., 0., 72., 112.));
// Metres in one loop of drawings (a single step when both steps are alike),
// drawings in it, drawings in a row, and blurred drawings before it (there are
// half as many blurred ones).
const vec4 CYCLE[8] = vec4[8](
  vec4(.7318, 24., 4., 0.),
  vec4(.738, 24., 24., 12.),
  vec4(1.5677, 48., 16., 24.),
  vec4(.7386, 24., 24., 48.),
  vec4(1.3598, 48., 8., 60.),
  vec4(1.0821, 28., 4., 84.),
  vec4(2.6, 8., 2., 98.),
  vec4(.5876, 24., 4., 102.));
const vec2 CROWD = vec2(2048., 1608.);
const float GRAIN = 56., BELOW = .09;        // sharp drawings: dots to the metre, room below the floor
const float REACH = 2.6667, FAR_BELOW = .42; // blurred ones: metres across, room below the floor

vec4 dotAt(vec2 at, float level) { return textureLod(uPeople, vec2(at.x, CROWD.y - at.y) / CROWD, level); }

// The two drawings on either side of a moment in the loop, and how far between.
vec3 around(float moment, float many) {
  float at = moment * many, one = floor(at);
  return vec3(one, one + 1. < many ? one + 1. : 0., at - one);
}

// Column and row of a drawing. The half keeps rough division on phones from slipping a row.
vec2 placeOf(float drawing, float across) {
  float row = floor((drawing + .5) / across);
  return vec2(drawing - row * across, row);
}

vec4 sharp(int who, float drawing, vec2 q, float level) {
  vec4 cell = FRAME[who];
  float across = CYCLE[who].z;
  return dotAt(cell.xy + cell.zw * placeOf(drawing, across) + q, level);
}

// Part of the sheet holds copies already blurred by .1, .2 and .4 m, called 0, 1
// and 2 here, so that a wide blur is as smooth as a narrow one.
vec4 misty(float which, float drawing, vec2 p) {
  float cell = 64. * exp2(-which);
  vec2 q = clamp(vec2(.5 + p.x / REACH, 1. - (p.y + FAR_BELOW) / REACH) * cell, .5, cell - .5);
  vec2 from = vec2(which > 1.5 ? 1024. : 0., which > .5 ? 1480. : 1224.);
  return dotAt(from + placeOf(drawing, 32.) * cell + q, 0.);
}

// walked is how far they have come in metres, which sets the pose, so feet and
// wheels never slip. p is the place seen from them: x the way they travel, y up
// from the floor. soft is how far the glass smears an edge, in metres, from .02
// to .45. Never make it smaller than a pixel.
vec4 person(int who, float walked, vec2 p, float soft) {
  vec2 rim = REACH * .5 - abs(p - vec2(0., REACH * .5 - FAR_BELOW));
  if (min(rim.x, rim.y) <= 0.) return vec4(0.);
  vec4 loop = CYCLE[who], c = vec4(0.);
  float moment = fract(walked / loop.x), fog = smoothstep(.08, .11, soft);
  if (fog < 1.) {
    vec2 size = FRAME[who].zw, q = vec2(p.x * GRAIN + size.x * .5, size.y - (p.y + BELOW) * GRAIN);
    if (fog == 0. && min(min(q.x, q.y), min(size.x - q.x, size.y - q.y)) <= 0.) return vec4(0.);
    vec3 k = around(moment, loop.y);
    float wide = max(soft * GRAIN * .9, 1.), level = log2(wide);
    vec2 least = vec2(wide * .5), most = size - least;
    // Two reads half a dot of the blurred copy apart hide its grid.
    vec2 a = clamp(q - (fog > 0. ? 0. : wide * .25), least, most), b = clamp(q + wide * .25, least, most);
    c = mix(sharp(who, k.x, a, level), sharp(who, k.y, a, level), k.z);
    if (fog == 0.) c = .5 * (c + mix(sharp(who, k.x, b, level), sharp(who, k.y, b, level), k.z));
  }
  if (fog > 0.) {
    vec3 k = around(moment, loop.y * .5) + vec3(loop.w, loop.w, 0.);
    float far = clamp(log2(soft / .11) * 1.074, 0., 2.), which = min(floor(far), 1.);
    vec4 m = mix(misty(which, k.x, p), misty(which, k.y, p), k.z);
    if (far > which) m = mix(m, mix(misty(which + 1., k.x, p), misty(which + 1., k.y, p), k.z), far - which);
    c = mix(c, m, fog);
  }
  // Hues are stored 1.6 times too strong, colour as a square root, and coverage from .25 up.
  c.rgb = max(mix(vec3(dot(c.rgb, vec3(.299, .587, .114))), c.rgb, 1. / 1.6), 0.);
  c.rgb *= c.rgb / 1.25;
  // White would vanish against the lit wall, so this hijab is slate and the tunic under it a quieter olive.
  if (who == 3) {
    float white = smoothstep(.10, .26, c.b) * smoothstep(.50, .75, c.b / max(c.r, .01)) * smoothstep(.4, .6, p.y);
    vec3 tunic = mix(vec3(dot(c.rgb, vec3(.3, .6, .1))), c.rgb, .45) * vec3(.62, .68, .66);
    c.rgb = mix(mix(c.rgb, tunic, smoothstep(1.40, 1.30, p.y)), vec3(.075, .088, .118) * (.4 + .8 * c.r), white);
  }
  // The body of the grey-haired man came without hair and sunburnt.
  if (who == 2) {
    float head = smoothstep(1.50, 1.56, p.y), hair = head * smoothstep(-.03, .03, p.y - 1.633 - .55 * p.x);
    c.rgb = mix(c.rgb, mix(vec3(dot(c.rgb, vec3(.3, .6, .1))), c.rgb, .78) * vec3(.74, .75, .74), head);
    c.rgb = mix(c.rgb, vec3(.125, .120, .115) * (.6 + c.r), hair);
  }
  return vec4(c.rgb, clamp((c.a - .256) / .74, 0., 1.) * smoothstep(0., .12, min(rim.x, rim.y)));
}
`;
