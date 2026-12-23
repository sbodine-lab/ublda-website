/* Pieces of shader that the drawings share. Each is a string of GLSL to put at
   the top of a fragment shader, after its uniforms and in the order given. */

export const NOISE = `
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// A line of a given half width, softened to the size of a pixel.
float line(float x, float w, float px) { return smoothstep(w + px, max(w - px, 0.), abs(x)) * min(1., w / px + .15); }
`;
