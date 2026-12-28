/** What is seen inside the glass corner of Kresge Hall: the study hall, one tall
    room under a glass roof, with the room below it and the offices behind the
    tall windows. They were measured from photographs, built and lit in Blender
    Cycles and are kept as small pictures in one sheet, rooms.avif.
    At the clear end and in the offices lamps and daylight are apart, so the
    hour can mix them:
      vec3 c = lamps * uLamps + sky * uShade;
    The students at the tables are Microsoft Rocketbox bodies (MIT License,
    Copyright (c) 2020 Microsoft).
    Upload the sheet flipped (v up), with mipmaps, trilinear, clamped both ways
    and without premultiplied alpha: the tables keep their coverage in it.
    pixel is always the size of a pixel in metres where the ray lands. It picks
    the mipmap, so nothing depends on neighbouring pixels and no seams show.
    A scene that defines TABLES_ALONE only wants hallTables() with COLUMNS_SHOWN, up to head
    height. It gets by with tables.avif, a grey sheet cut from the other by scripts/images/sheets.py. */
export const ROOMS = `
uniform sampler2D uRooms;
#ifdef TABLES_ALONE
const vec2 SHEET = vec2(312., 1792.);
#define COVER r
#else
const vec2 SHEET = vec2(1424., 1792.);
#define COVER a
#endif
// Where each picture lies in the sheet: left, bottom, width and height.
const vec4 END_LAMPS = vec4(8., 28., 384., 1756.);
const vec4 END_SKY = vec4(408., 28., 384., 1756.);
const vec4 REAR = vec4(1008., 1110., 400., 666.);
const vec4 REAR_SOFT = vec4(1208., 922., 160., 160.);
#ifdef TABLES_ALONE
const vec4 TABLES = vec4(8., 8., 176., 1776.);
const vec4 NEAR_SOFT = vec4(200., 8., 104., 160.);
#else
const vec4 TABLES = vec4(808., 8., 176., 1776.);
const vec4 NEAR_SOFT = vec4(1208., 746., 104., 160.);
#endif
const vec4 POSTS = vec4(1208., 434., 134., 296.);
const vec4 OFFICE = vec4(996., 894., 96., 192.);
// The hall repeats every six panes, from the joint at x 2.33 on.
const float HALL_START = 2.33, HALL_LONG = 22.2, HALL_BAY = 3.7;
// The pictures are kept as v = (light / scale) ^ (1 / 2.2).
vec4 dots(vec4 tile, vec2 uv, float level) { return textureLod(uRooms, (tile.xy + clamp(uv, 0., 1.) * tile.zw) / SHEET, level); }
vec3 sheet(vec4 tile, vec2 uv, float level, float scale) { return pow(dots(tile, uv, level).rgb, vec3(2.2)) * scale; }

// The clear end, painted on the glass as it looks from where the camera rests:
// zy is the point on the glass. Two reads.
void clearRoom(vec2 zy, float pixel, out vec3 lamps, out vec3 sky) {
  vec2 uv = (zy - vec2(0., 2.8)) / vec2(3.15, 14.4);
  float level = clamp(log2(pixel / .0082) - .25, 0., 3.);
  lamps = sheet(END_LAMPS, uv, level, 3.5);
  sky = sheet(END_SKY, uv, level, 1.1);
}
// The same point once the eye has moved from o to where the ray (o, d) starts:
// what stands about two metres in slides behind the mullions as it should.
vec2 parallax(vec3 o, vec3 d) {
  const vec3 REST = vec3(-28.1, 0., -10.84);
  vec3 deep = REST + (o + d * ((2. - o.x) / d.x) - REST) * (28.1 / 30.1);
  vec2 here = (o + d * (-o.x / d.x)).zy;
  return here + clamp(deep.zy - here, -.15, .15);
}

// The back of both rooms by lamplight, at world x and y, blurred by soft
// metres (.03 to 1.5): the white wall of the study hall with its shades and
// mirror discs, and under y 8.65 the ceiling and the wall of the lower room.
// A wide blur runs along the hall. One read when sharp, else two.
vec3 hallWall(vec2 xy, float soft) {
  vec2 uv = vec2((xy.y - 3.85) / 13.35, fract((xy.x - HALL_START) / HALL_LONG));
  float wide = smoothstep(.14, .75, soft);
  vec3 c = sheet(REAR, uv, clamp(log2(soft * 20.), 0., 3.), 2.2);
  return wide > 0. ? mix(c, sheet(REAR_SOFT, uv, 0., 2.2), wide) : c;
}

// How much of the view is covered by what stands beside the glass, about .9 m
// in: the tables, the students at them and the columns, which let some light by.
// Up to head height they are kept at 80 dots to the metre. Above that every bay is alike.
// The lower room has the same tables the other way round. A scene that defines
// QUIET has two of the nine. One read when sharp, else two.
float hallTables(vec2 xy, float soft) {
  // Nobody sits quite still. The columns do. A picture that has them already can define COLUMNS_SHOWN.
  float post = abs(fract((xy.x - HALL_START) / HALL_BAY + .5) - .5) * HALL_BAY;
  xy.x += .012 * sin(uTime * .5 + xy.x * 1.9) * smoothstep(.25, .55, post) * smoothstep(.75, 1.3, xy.y - (xy.y < 8.55 ? 3.85 : 8.65));
  float edge = max(.6 * soft, .012);
  if (xy.y < 8.55) xy = vec2(2. * (HALL_START + HALL_BAY) - xy.x, xy.y + 4.8);
  float along = (xy.x - HALL_START) / HALL_LONG, wide = smoothstep(.14, .75, soft);
  bool low = xy.y < 10.65;
  float a = low ? dots(TABLES, vec2((xy.y - 8.55) / 2.2, fract(along)), clamp(log2(soft * 45.), 0., 3.)).COVER
    : dots(POSTS, vec2((xy.y - 10.55) / 6.7, fract(along * 6. + .5)), clamp(log2(soft * 22.), 0., 3.)).COVER;
  if (wide > 0.) a = mix(a, dots(NEAR_SOFT, vec2((xy.y - 8.55) / 8.7, fract(along)), 0.).COVER, wide);
#ifdef QUIET
  // Two of the nine tables stay. The others are cut in the gaps between them.
  float seat = fract(along) * HALL_LONG;
  vec2 from = vec2(5.54, 13.), to = vec2(7.40, 14.86), kept = smoothstep(from - .04, from + .04, vec2(seat)) * smoothstep(to + .04, to - .04, vec2(seat));
  if (low) a *= kept.x + kept.y;
#endif
#ifdef COLUMNS_SHOWN
  if (low) return a;
#endif
  return low ? max(a, .42 * smoothstep(.115 + edge, .115 - edge, post)) : .42 * a;
}

// An office behind one unit of a tall window: uv runs from 0 to 1 across it and
// up it, and which (0 to 1, any random number) chooses the room. Two reads.
void office(vec2 uv, float which, float pixel, out vec3 lamps, out vec3 sky) {
  float i = min(floor(fract(which) * 4.), 3.), level = clamp(log2(pixel / .0116) - .25, 0., 2.);
  vec4 tile = OFFICE;
  tile.y -= i * 200.;
  lamps = sheet(tile, uv, level, 3.5);
  tile.x += 104.;
  sky = sheet(tile, uv, level, .5);
}
`;
