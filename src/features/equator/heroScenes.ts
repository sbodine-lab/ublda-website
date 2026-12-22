import { useSearchParams } from "react-router-dom";
import * as facade from "./facadeShader";
import * as ross from "./rossShader";

export type Shader = { VERTEX: string; FRAGMENT: string };
export type Scene = "night" | "day" | "offices";

// The pictures the home page can open on. HeroScene.tsx draws each one live
// over a still of itself.
export const SCENES: Record<
  Scene,
  {
    shader: Shader;
    /** Name of the still in public/film. */
    still: string;
    /** The second the still shows, so the drawing takes over without a jump. */
    start: number;
    /** Where the picture is centred on wide screens, as in the shader. */
    focus: string;
    day: number;
    /** Samples a pixel on plain screens, sharp screens and slow devices. */
    samples: [number, number, number];
  }
> = {
  // A corner of the Ross School of Business, at night and by day.
  night: { shader: ross, still: "ross-night", start: 24, focus: "78.5%", day: 0, samples: [5, 3, 2] },
  day: { shader: ross, still: "ross-day", start: 24, focus: "78.5%", day: 1, samples: [5, 3, 2] },
  // An office building at dusk, the opening before Ross. Kept to use again.
  offices: { shader: facade, still: "facade", start: 19, focus: "72%", day: 0, samples: [6, 4, 3] },
};

// The one visitors see. Any of them can be seen at ublda.org/?hero=name.
const OPENING: Scene = "night";

export function useScene(): Scene {
  const asked = useSearchParams()[0].get("hero");
  return asked && Object.hasOwn(SCENES, asked) ? (asked as Scene) : OPENING;
}
