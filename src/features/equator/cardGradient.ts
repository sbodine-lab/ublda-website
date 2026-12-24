import { getShaderColorFromString, getShaderNoiseTexture, grainGradientFragmentShader, GrainGradientShapes, ShaderFitOptions, ShaderMount } from "@paper-design/shaders";
import type { Look, Shape } from "./cardLooks";

/* The grain gradient on the join cards, from Paper Shaders (Apache 2.0,
   https://shaders.paper.design). Three things differ from the original. The shapes
   sway around one good arrangement instead of drifting off the card, and the
   colour dissolves into grain before it reaches the words and the club's name.
   The arches always meet, where the original turns each one at random. */
const TIME = "float t = .1 * (u_time + firstFrameOffset);";
const TILE = "randomR(floor(shape_uv))";
const NOISE = "float baseNoise = snoise(grain_uv * .5);";
export const shader = grainGradientFragmentShader
  .replace(TIME, "float t = .1 * firstFrameOffset + u_phase + u_sway * sin(.45 * u_time);")
  .replace("void main() {", "uniform mediump vec3 u_calm;\nuniform mediump float u_phase;\nuniform mediump float u_sway;\nvoid main() {")
  .replace(TILE, ".6 + .2 * mod(floor(shape_uv.x) + floor(shape_uv.y), 2.)")
  .replace(NOISE, `vec2 at = gl_FragCoord.xy / u_resolution;\n  shape *= smoothstep(u_calm.x, u_calm.y, u_calm.z > .5 ? at.x : at.y);\n  if (u_calm.z < .5) shape *= smoothstep(.7, 1.35, length(vec2(at.x / .56, (1. - at.y) / .26)));\n  ${NOISE}`);

type Place = { u_rotation: number; u_scale: number; u_offsetX: number; u_offsetY: number; u_phase: number };
const place = (u_scale: number, u_offsetX: number, u_offsetY: number, u_rotation = 0, u_phase = 0): Place => ({ u_scale, u_offsetX, u_offsetY, u_rotation, u_phase });
/** Where each shape sits on the tall card and on the wide one phones show, and
    how far it moves. */
const places: Record<Shape, { id: number; sway: number; tall: Place; wide: Place }> = {
  corners: { id: GrainGradientShapes.corners, sway: 0.22, tall: place(1, 0, -0.04), wide: place(0.8, -0.06, -0.04) },
  wave: { id: GrainGradientShapes.wave, sway: 0.14, tall: place(1, 0, 0, 180, 0.45), wide: place(0.5, 0, 0, 180, 0.45) },
  arch: { id: GrainGradientShapes.truchet, sway: 0.05, tall: place(0.8, 0, 0), wide: place(0.8, 0, 0) },
  circle: { id: GrainGradientShapes.sphere, sway: 0.22, tall: place(0.6, 0.2, -0.15), wide: place(0.2, 0.33, 0) },
};
/** How far the colour takes to thin out, as a share of the card. */
const FADE = 0.3;

export type CardGradient = { picture: (clear: number) => HTMLCanvasElement; change: (look: Look) => void; setStill: (still: boolean) => void; dispose: () => void };

const ease = (k: number) => 1 - (1 - k) ** 3;
const mix = (from: number, to: number, k: number) => from + (to - from) * k;

/** Draws in `root`. The colour keeps clear of `words`, however many lines they take.
    `onLost` is called if the device takes the drawing away. */
export async function drawCard(root: HTMLElement, words: HTMLElement, first: Look, still: boolean, onLost: () => void): Promise<CardGradient> {
  const grain = getShaderNoiseTexture()!;
  await grain.decode();
  let { shape, grown } = first;
  let colors = first.colors.map(getShaderColorFromString);
  let frame = 0;
  /** Where things are at this moment, part of the way through a change too. */
  const now = (burst = 0, room?: number) => {
    const { offsetWidth: width, offsetHeight: height } = root;
    const wide = width > height;
    const clear = room ?? (wide ? (words.offsetLeft + words.offsetWidth - 40) / width : 1 - words.offsetTop / height);
    const start = mix(1.02, clear, grown);
    const { id, sway } = places[shape];
    const at = places[shape][wide ? "wide" : "tall"];
    // Waves and arches are measured in pixels, the other shapes in cards.
    const size = !wide && id < GrainGradientShapes.corners ? width / 312 : 1;
    return {
      u_shape: id,
      u_sway: sway,
      ...at,
      u_scale: at.u_scale * size,
      u_calm: [start, start + FADE, wide ? 1 : 0],
      u_colors: colors,
      u_intensity: 0.35 + 0.3 * burst,
    };
  };
  const mount = new ShaderMount(root, shader, {
    u_colorBack: getShaderColorFromString(first.ground),
    u_colorsCount: colors.length,
    u_softness: 0.5,
    u_noise: 0.12,
    u_noiseTexture: grain,
    u_fit: ShaderFitOptions.cover,
    u_originX: 0.5,
    u_originY: 0.5,
    u_worldWidth: 0,
    u_worldHeight: 0,
    ...now(),
  }, undefined, still ? 0 : 1, 0, 3);
  mount.canvasElement.addEventListener("webglcontextlost", onLost);
  const resized = new ResizeObserver(() => mount.setUniforms(now()));
  resized.observe(root);
  resized.observe(words);

  return {
    /** The gradient at rest, clear of words that take up this share of the card.
        The same answers save the same card on every screen. */
    picture(clear) {
      const copy = document.createElement("canvas");
      const { canvasElement } = mount;
      copy.width = canvasElement.width;
      copy.height = canvasElement.height;
      const at = mount.getCurrentFrame();
      // It only draws on request while it stands still, and WebGL clears the
      // drawing soon after.
      mount.setSpeed(0);
      mount.setUniforms(now(0, clear));
      mount.setFrame(0);
      copy.getContext("2d")!.drawImage(canvasElement, 0, 0);
      mount.setUniforms(now());
      mount.setFrame(at);
      mount.setSpeed(still ? 0 : 1);
      return copy;
    },
    /** A new shape draws the colour back and lets it grow again. New colours
        come up through the grain. */
    change(look) {
      const from = { grown, colors };
      const to = look.colors.map(getShaderColorFromString);
      const away = look.shape === shape ? 0 : 260;
      const long = away ? 1000 : 700;
      const began = performance.now();
      cancelAnimationFrame(frame);
      const step = (time: number) => {
        const past = still ? away + long : Math.max(0, time - began);
        const k = Math.min(1, Math.max(0, (past - away) / long));
        if (past < away) grown = mix(from.grown, 0, past / away);
        else {
          shape = look.shape;
          grown = mix(away ? 0 : from.grown, look.grown, ease(k));
          colors = to.map((color, i) => color.map((v, n) => mix(from.colors[i][n], v, k)) as typeof color);
        }
        mount.setUniforms(now(away ? 0 : Math.sin(Math.PI * k) * look.grown));
        if (k < 1) frame = requestAnimationFrame(step);
      };
      step(began);
    },
    setStill(next) {
      still = next;
      mount.setSpeed(next ? 0 : 1);
    },
    dispose() {
      cancelAnimationFrame(frame);
      resized.disconnect();
      mount.dispose();
    },
  };
}
