/** What is seen inside the building: the rooms behind the clear end, the passage
    behind the frosted side and the offices behind the tall windows. They were
    built and lit in Blender Cycles and are kept as small pictures in one sheet,
    rooms.avif. Lamps and daylight are apart, so the hour can mix them:
      vec3 c = lamps * uLamps + sky * uShade;
    Upload the sheet flipped (v up), with mipmaps, trilinear, clamped both ways.
    pixel is always the size of a pixel in metres where the ray lands. It picks
    the mipmap, so nothing depends on neighbouring pixels and no seams show. */
export const ROOMS = `
uniform sampler2D uRooms;
const vec2 SHEET = vec2(1208., 1792.);
// Where each picture lies in the sheet: left, bottom, width and height.
const vec4 END_LAMPS = vec4(8., 28., 384., 1756.);
const vec4 END_SKY = vec4(408., 28., 384., 1756.);
const vec4 PASSAGE_A = vec4(816., 1008., 166., 768.);
const vec4 SOFT_A = vec4(808., 20., 64., 160.);
const vec4 PASSAGE_B = vec4(1014., 1008., 166., 768.);
const vec4 SOFT_B = vec4(888., 20., 64., 160.);
const vec4 PASSAGE_C = vec4(816., 208., 166., 768.);
const vec4 SOFT_C = vec4(968., 20., 64., 160.);
const vec4 OFFICE = vec4(1004., 794., 96., 192.);
// The pictures are kept as v = (light / scale) ^ (1 / 2.2).
vec3 sheet(vec4 tile, vec2 uv, float level, float scale) {
  return pow(textureLod(uRooms, (tile.xy + clamp(uv, 0., 1.) * tile.zw) / SHEET, level).rgb, vec3(2.2)) * scale;
}

// The clear end, painted on the glass as it looks from where the camera rests:
// zy is the point on the glass. Two reads.
void clearRoom(vec2 zy, float pixel, out vec3 lamps, out vec3 sky) {
  vec2 uv = (zy - vec2(0., 2.8)) / vec2(3.15, 14.4);
  float level = clamp(log2(pixel / .0082) - .25, 0., 3.);
  lamps = sheet(END_LAMPS, uv, level, 3.5);
  sky = sheet(END_SKY, uv, level, .7);
}
// The same point once the eye has moved from o to where the ray (o, d) starts:
// what stands about two metres in slides behind the mullions as it should.
vec2 parallax(vec3 o, vec3 d) {
  const vec3 REST = vec3(-28.1, 0., -10.84);
  vec3 deep = REST + (o + d * ((2. - o.x) / d.x) - REST) * (28.1 / 30.1);
  vec2 here = (o + d * (-o.x / d.x)).zy;
  return here + clamp(deep.zy - here, -.15, .15);
}

// Lamplight behind the frosted side at world x and y, blurred by soft metres
// (.05 to 1.5). Further than half a metre the blur runs along the passage.
// Repeats every 22.2 m, which is six panes, with its ends under a joint in the
// glass. One read when sharp, else two.
vec3 passage(vec2 xy, float soft) {
  float up = (xy.y - 3.3) / 4.8, storey = clamp(floor(up), 0., 2.);
  vec2 uv = vec2(up - storey, fract((xy.x - 2.341) / 22.2));
  float wide = smoothstep(.18, .95, soft);
  vec4 near = storey < .5 ? PASSAGE_A : storey < 1.5 ? PASSAGE_B : PASSAGE_C;
  vec3 c = sheet(near, uv, clamp(log2(soft / .06), 0., 3.), 2.5);
  if (wide > 0.) c = mix(c, sheet(storey < .5 ? SOFT_A : storey < 1.5 ? SOFT_B : SOFT_C, uv, 0., 1.6), wide);
  return c;
}

vec3 hallWall(vec2 xy, float soft) { return passage(xy, soft); }
vec4 hallTables(vec2 xy, float soft) { return vec4(0.); }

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
