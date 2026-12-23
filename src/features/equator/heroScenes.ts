import { useSearchParams } from "react-router-dom";
import * as glass from "./glassShader";

export type Shader = { VERTEX: string; FRAGMENT: string };
export type Scene = "glass" | "wall" | "night" | "day" | "offices";

// The pictures the home page can open on. Visitors get the first, so only its
// drawing comes with the page. HeroScene.tsx draws each one live
// over a still of itself.
export const SCENES: Record<
  Scene,
  {
    shader: Shader | (() => Promise<Shader>);
    /** Name of the still in public/film. */
    still: string;
    /** The second the still shows, so the drawing takes over without a jump. */
    start: number;
    /** Where the picture is centred on wide screens, as in the shader. */
    focus: string;
    day: number;
    /** Samples a pixel on plain screens, sharp screens and slow devices. */
    samples: [number, number, number];
    /** How many screens of scrolling the camera has to glide into the picture. */
    dive?: number;
    /** Follows the visitor's hour and weather, with a still for each part of the day. */
    outdoors?: boolean;
  }
> = {
  // The frosted glass corner of the Ross School of Business beside its
  // terracotta, from the courtyard, under the visitor's own sky.
  glass: { shader: glass, still: "glass", start: 20, focus: "75%", day: 0, samples: [5, 4, 2], dive: 0.64, outdoors: true },
  // The terracotta wall, close up at night.
  wall: { shader: () => import("./wallShader"), still: "wall", start: 14, focus: "75%", day: 0, samples: [6, 4, 3], dive: 0.68 },
  // A corner of the same building seen whole, at night and by day.
  night: { shader: () => import("./rossShader"), still: "ross-night", start: 24, focus: "78.5%", day: 0, samples: [5, 3, 2] },
  day: { shader: () => import("./rossShader"), still: "ross-day", start: 24, focus: "78.5%", day: 1, samples: [5, 3, 2] },
  // An office building at dusk, the first of these. Kept to use again.
  offices: { shader: () => import("./facadeShader"), still: "facade", start: 19, focus: "72%", day: 0, samples: [6, 4, 3] },
};

// The one visitors see, whose stills sky/opening.ts loads early. Any of them
// can be seen at ublda.org/?hero=name.
const OPENING: Scene = "glass";

export function useScene(): Scene {
  const asked = useSearchParams()[0].get("hero");
  return asked && Object.hasOwn(SCENES, asked) ? (asked as Scene) : OPENING;
}
