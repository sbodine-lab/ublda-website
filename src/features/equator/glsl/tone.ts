/** `finish(c, day)` turns light into the color of a pixel. Every live picture
    of Ross ends with it, so they look like one film. */
export const TONE = `
vec3 finish(vec3 c, float day) {
  c *= 1.1;
  c = pow((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), vec3(1. / 2.2));
  c = clamp(mix(vec3(dot(c, vec3(.25, .65, .10))), c, 1.10), 0., 1.);
  return mix(c, c * c * (3. - 2. * c), .32 * day);
}
`;
