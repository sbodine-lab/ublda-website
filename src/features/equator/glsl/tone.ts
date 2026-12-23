/** `finish(c, day)` turns light into the color of a pixel. Every live picture
    of Ross ends with it, so they look like one film. */
export const TONE = `
vec3 film(vec3 x) { return x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); }
vec3 finish(vec3 c, float day) {
  c *= 1.1;
  // Bending red, green and blue each on its own turns bright orange to neon.
  // Bending them together keeps the hue but never burns out. Film does some of both.
  float most = max(max(c.r, max(c.g, c.b)), 1e-4);
  c = pow(mix(film(c), c * film(vec3(most)) / most, .45), vec3(1. / 2.2));
  c = clamp(mix(vec3(dot(c, vec3(.25, .65, .10))), c, 1.03), 0., 1.);
  return mix(c, c * c * (3. - 2. * c), .26 * day);
}
`;
