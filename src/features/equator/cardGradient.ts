import { getShaderColorFromString, getShaderNoiseTexture, grainGradientFragmentShader, GrainGradientShapes, ShaderFitOptions, ShaderMount } from "@paper-design/shaders";

/* The grain gradient on the join cards, from Paper Shaders (Apache 2.0,
   https://shaders.paper.design). Two things differ from the original. The shapes
   sway around one good arrangement instead of drifting off the card, and the
   colour dissolves into grain before it reaches the words and the club's name. */
const TIME = "float t = .1 * (u_time + firstFrameOffset);";
const NOISE = "float baseNoise = snoise(grain_uv * .5);";
export const shader = grainGradientFragmentShader
  .replace(TIME, "float t = .1 * firstFrameOffset + .22 * sin(.45 * u_time);")
  .replace("void main() {", "uniform mediump vec3 u_calm;\nvoid main() {")
  .replace(NOISE, `vec2 at = gl_FragCoord.xy / u_resolution;\n  shape *= smoothstep(u_calm.x, u_calm.y, u_calm.z > .5 ? at.x : at.y);\n  if (u_calm.z < .5) shape *= smoothstep(.7, 1.35, length(vec2(at.x / .56, (1. - at.y) / .26)));\n  ${NOISE}`);

/** Where the colour sits. Words are at the foot of the tall card and on the
    left of the wide one that phones show. */
const tall = { u_rotation: 0, u_scale: 1, u_offsetX: 0, u_offsetY: -0.04, u_calm: [0.3, 0.62, 0] };
const wide = (width: number) => ({ u_rotation: 0, u_scale: 0.8, u_offsetX: -0.06, u_offsetY: -0.04, u_calm: [170 / width, 170 / width + 0.34, 1] });

export type CardGradient = { picture: () => HTMLCanvasElement; recolor: (colors: string[]) => void; setStill: (still: boolean) => void; dispose: () => void };

export async function drawCard(root: HTMLElement, ground: string, first: string[], still: boolean): Promise<CardGradient> {
  const grain = getShaderNoiseTexture()!;
  await grain.decode();
  const place = () => (root.offsetWidth > root.offsetHeight ? wide(root.offsetWidth) : tall);
  let shown = first.map(getShaderColorFromString);
  let frame = 0;
  const mount = new ShaderMount(root, shader, {
    u_colorBack: getShaderColorFromString(ground),
    u_colors: shown,
    u_colorsCount: shown.length,
    u_softness: 0.5,
    u_intensity: 0.35,
    u_noise: 0.12,
    u_shape: GrainGradientShapes.corners,
    u_noiseTexture: grain,
    u_fit: ShaderFitOptions.cover,
    u_originX: 0.5,
    u_originY: 0.5,
    u_worldWidth: 0,
    u_worldHeight: 0,
    ...place(),
  }, undefined, still ? 0 : 1, 0, 3);
  const turned = new ResizeObserver(() => mount.setUniforms(place()));
  turned.observe(root);

  return {
    /** The gradient as it looks at this moment. Copy it before the page draws
        again, because WebGL then clears it. */
    picture() {
      // It only draws on request while it stands still.
      mount.setSpeed(0);
      mount.setFrame(mount.getCurrentFrame());
      mount.setSpeed(still ? 0 : 1);
      return mount.canvasElement;
    },
    /** Blends into another set of colours of the same length. */
    recolor(colors) {
      const from = shown;
      const to = colors.map(getShaderColorFromString);
      const start = performance.now();
      cancelAnimationFrame(frame);
      const blend = (now: number) => {
        const k = still ? 1 : Math.min(1, Math.max(0, (now - start) / 600));
        shown = to.map((color, i) => color.map((v, n) => from[i][n] + (v - from[i][n]) * k) as typeof color);
        mount.setUniforms({ u_colors: shown });
        if (k < 1) frame = requestAnimationFrame(blend);
      };
      blend(start);
    },
    setStill(next) {
      still = next;
      mount.setSpeed(next ? 0 : 1);
    },
    dispose() {
      cancelAnimationFrame(frame);
      turned.disconnect();
      mount.dispose();
    },
  };
}
