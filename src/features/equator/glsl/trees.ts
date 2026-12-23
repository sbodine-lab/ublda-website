/** Needs NOISE, SKY, and uShade, uSunlight, uLamps and uSettled. The trees that the
    glass mirrors, in the season that sky/light.ts works out. */
export const TREES = `
uniform float uSeason;                                          // 0 bare, 1 light green, 2 green, 3 turned, 4 bare again
// How much of its leaves a tree has.
float leaved() { return smoothstep(0., 1., uSeason) * smoothstep(4., 3., uSeason); }

// Bare trees at a point across and up from their feet: how much of it their
// trunks, boughs and twigs cover. The plane is folded in two at each fork, so
// eight short steps draw every twig.
float bareTree(vec2 q, float high, float px) {
  if (q.y > high * 1.1) return 0.;
  int forks = px > .08 ? 5 : 8;             // twigs too fine to see are left out
  float best = 0., sway = noise(q * .30 + 30.) - .5;
  vec2 crook = .34 * (vec2(noise(q * 1.1), noise(q * 1.1 + 30.)) - .5);
  // They stand in two rows, so their crowns run into each other.
  for (int row = 0; row < 2; row++) {
    float back = float(row), id = floor(q.x / 8.6 + .5 * back), r = hash(id + 60. + 9. * back), small = 1., wide = .23;
    vec2 p = vec2(q.x - (id + .5 - .5 * back + .3 * (r - .5)) * 8.6, q.y);
    if (hash(r * 90.) > .5) p.x = -p.x;
    p += 1.5 * vec2(noise(q * .30 + r * 9.) - .5, sway) * smoothstep(1., 6., q.y) + crook;
    // Each bough splits part of the way up: one half goes on nearly straight, the other turns away.
    float near = .30 + .25 * r, away = .66 - .16 * r;
    vec2 straight = 1.27 * vec2(cos(near), sin(near)), aside = 1.27 * vec2(cos(away), sin(away));
    float grown = high * (.27 + .11 * fract(r * 71.7));
    for (int i = 0; i < forks; i++) {
      float along = clamp(p.y, 0., grown), off = length(p - vec2(0., along)) / small, thick = wide * (1. - .55 * along / grown) / small, soft = px * .6;
      best = max(best, smoothstep(thick + soft, max(thick - soft, 0.), off) * min(1., thick / soft + .12));
      p.y -= grown * (i == 0 ? .62 : .58 + .10 * fract(r * float(i + 3) * 17.));
      vec2 turn = (p.x < 0.) == (i % 2 == 1) ? straight : aside;
      p.x = abs(p.x);
      p = mat2(turn.x, turn.y, -turn.y, turn.x) * p;
      small *= 1.27;
      wide *= .80;
    }
  }
  return best;
}

// Treetops in the courtyard, at a point across and up from the paving: how
// much of it they cover, and in y how much light they catch.
vec2 treetops(vec2 q, float high, float px) {
  float leaves = leaved(), limb = noise(mat2(.8, .6, -.6, .8) * q * .95);
  vec2 bare = leaves < 1. ? vec2(bareTree(q, high, px), .25 + .5 * limb) : vec2(0.);
  if (leaves <= 0.) return bare;
  float big = noise(q * vec2(.19, .26) + 3.), twig = noise(mat2(.5, .87, -.87, .5) * q * 3.1), leaf = noise(mat2(.94, .34, -.34, .94) * q * 9.3);
  float near = smoothstep(.16, .03, px), thick = (high - q.y) * .42 + 2.6 * (big - .42) + 1.2 * (limb - .5) + near * (.7 * (twig - .5) + .5 * (leaf - .5)) - 4. * (1. - leaves);
  vec2 full = vec2(smoothstep(-.10 - px, .10 + px, thick), smoothstep(.25, .95, .35 * limb + .65 * mix(.45, .35 * twig + .65 * leaf, near) + .10 * near) * (.4 + .8 * limb));
  // Buds and the last leaves thin out from the tops of the trees.
  full.x *= smoothstep(1. - leaves, 1.3 - leaves, .5 * twig + .5 * leaf + .15);
  return vec2(max(bare.x, full.x), mix(bare.y, full.y, full.x));
}

// The color of those leaves through the year, or of the bark. Snow lies on them.
vec3 foliage(float light) {
  float leaves = leaved(), late = clamp(uSeason - 2., 0., 1.), early = clamp(2. - uSeason, 0., 1.);
  vec3 shaded = mix(vec3(.050, .044, .040), mix(mix(vec3(.040, .054, .034), vec3(.056, .076, .030), early), vec3(.105, .050, .018), late), leaves);
  vec3 sunny = mix(vec3(.19, .165, .14), mix(mix(vec3(.21, .25, .11), vec3(.31, .38, .11), early), vec3(.50, .23, .055), late), leaves);
  return uShade * mix(shaded * (.4 + 1.4 * light), vec3(.09 + .55 * light * light), uSettled * mix(.8, 1., leaves)) + uSunlight * sunny * light * light * mix(.35, 1., smoothstep(.0, .3, uFrom.y)) + vec3(.004, .003, .002) * uLamps;
}
`;
