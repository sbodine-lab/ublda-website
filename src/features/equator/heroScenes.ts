import { useSearchParams } from "react-router-dom";
import type { Art } from "./art";

export type Shader = {
  VERTEX: string;
  FRAGMENT: string;
  /** Pictures it reads. With any, it reads clouds too if it is outdoors. */
  ART?: Art[];
};
export type Scene = "glass" | "wall" | "join" | "garden" | "night" | "day" | "offices";

// The pictures the home page can open on. Visitors get the first. HeroScene.tsx
// draws each one live over a still of itself, once the still has been shown.
export const SCENES: Record<
  Scene,
  {
    shader: () => Promise<Shader>;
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
    /** How many times faster than usual the clouds go by. */
    breeze?: number;
    /** Follows the hour and weather in Ann Arbor, with a still for each part of the day. */
    outdoors?: boolean;
    /** Outdoors, but with the sun always down. */
    night?: boolean;
  }
> = {
  // The frosted glass corner of the Ross School of Business beside its
  // terracotta, from the courtyard, under Ann Arbor's sky as it is now.
  glass: { shader: () => import("./glassShader"), still: "glass", start: 20, focus: "75%", day: 0, samples: [5, 4, 2], dive: 0.64, outdoors: true },
  // The terracotta wall, close up at night.
  wall: { shader: () => import("./wallShader"), still: "wall", start: 14, focus: "75%", day: 0, samples: [6, 4, 3], dive: 0.68 },
  // Behind the Join page: the corner of Blau Hall seen whole, modelled and
  // rendered in Blender, at the same hour and in the same weather as the home
  // page. With night: true it is always night there, as it was at first.
  join: { shader: () => import("./joinShader"), still: "ross-join", start: 24, focus: "78.5%", day: 0, samples: [1, 1, 1], dive: 0.9, breeze: 3, outdoors: true },
  // Behind the About page: the Winter Garden inside Ross, looking up through its
  // glass roof. Modelled and rendered in Blender.
  garden: { shader: () => import("./gardenShader"), still: "garden", start: 0, focus: "50%", day: 0, samples: [1, 1, 1], dive: 1, outdoors: true },
  // The first drawing of that corner, at night and by day. Kept to use again.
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
