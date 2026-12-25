/** Needs NOISE, PEOPLE and uTime. `passers(p, slope, wide, seed, soft)` is how much of
    the view people going by behind a wall of glass cover. p is a place on the
    glass: along it, and up from their floor. slope is how far the line of sight
    moves along and up for each metre behind it. wide is how much wider than a
    picture from the side they look. Every seed has other people.
    soft is how far the glass smears them, in metres.
    A scene that defines QUIET has about a fifth as many people. They stroll,
    further from the glass, so they are soft and faint. */
export const PASSERS = `
#ifdef QUIET
const int STREAMS = 2;
const float PACE = .52, ROOM = 2.4, HAZY = .045, DARK = .74;
#else
const int STREAMS = 4;
const float PACE = 1., ROOM = 1., HAZY = 0., DARK = .93;
#endif
float passers(vec2 p, vec2 slope, float wide, float seed, float soft) {
  float left = 1.;
  // Up to four streams of people, the furthest first: two brisk, one with the wheelchairs and one that takes its time.
  for (int i = STREAMS - 1; i >= 0; i--) {
    float f = float(i), id = f * 3.7 + seed * 2.3, way = i == 0 || i == 3 ? 1. : -1., pace = PACE * (i == 1 ? 1.12 : i == 3 ? .92 : 1.32);
    float span = ROOM * (11.5 + 2.1 * f), far = 1.5 + .30 * f, walked = pace * uTime + hash(id + 4.) * span;
    vec2 at = p + slope * far;
    if (at.y > 2.3) continue;
    float lap = (at.x * way - walked) / span, turn = floor(lap), x = (lap - turn - .5) * span / wide;
    float pick = hash(id + turn * 1.7);
    int who = i == 1 ? 4 + int(pick * 2.99) : i == 3 ? (pick < .4 ? 7 : pick < .7 ? 5 : 4) : int(pick * 3.99);
    if (abs(x) > PERSON[who].z + soft) continue;
    float deep = max(-at.y, 0.);
    left = min(left, 1. - person(who, walked, vec2(x, abs(at.y)), max(soft, .05 + .022 * f + HAZY) + min(deep, .05) + .10 * deep) * (DARK - .10 * f));
  }
  return 1. - left;
}
`;
