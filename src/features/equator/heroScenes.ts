import { useSearchParams } from "react-router-dom";
import type { Art } from "./art";
import { LIGHT } from "./lighter.ts";
import type { Light } from "./sky/light";

export type Shader = {
  VERTEX: string;
  FRAGMENT: string;
  /** Pictures it reads, or those it needs for a light. With any, it reads clouds too if it is outdoors. */
  ART?: Art[] | ((light: Light) => Art[]);
  /** The most dots it draws, where that isn't what others do. */
  MOST_PIXELS?: number;
  /** How much of the dots of its full pictures a drawing of this size shows. still is
      the height of the still, which an upright drawing may follow. */
  SHARE?: (wide: number, tall: number, upright: boolean, still: number) => number;
};
export type Scene = "court" | "glass" | "wall" | "join" | "garden" | "night" | "day" | "offices";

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
    /** Has stills with leaves on the trees. */
    leaves?: boolean;
    /** Has light copies of its pictures, with this much of the width of the full ones. */
    light?: { wide: number; upright: number };
  }
> = {
  // The courtyard of the Ross School of Business: the frosted glass corner, the
  // terracotta wall and the big oak, under Ann Arbor's sky as it is now. It was
  // modelled and rendered in Blender, and looks like a photograph.
  court: { shader: () => import("./courtShader"), still: "court", start: 20, focus: "75%", day: 0, samples: [3, 2, 2], dive: 0.64, outdoors: true, leaves: true, light: LIGHT.court },
  // The same corner drawn in the browser alone and seen from closer by, which was
  // the opening before that. Kept to use again.
  glass: { shader: () => import("./glassShader"), still: "glass", start: 20, focus: "75%", day: 0, samples: [5, 4, 2], dive: 0.64, outdoors: true },
  // The terracotta wall, close up at night.
  wall: { shader: () => import("./wallShader"), still: "wall", start: 14, focus: "75%", day: 0, samples: [6, 4, 3], dive: 0.68 },
  // Behind the Join page: the corner of Blau Hall seen whole, modelled and
  // rendered in Blender, at the same hour and in the same weather as the home
  // page. With night: true it is always night there, as it was at first.
  join: { shader: () => import("./joinShader"), still: "ross-join", start: 24, focus: "78.5%", day: 0, samples: [1, 1, 1], dive: 0.9, breeze: 3, outdoors: true, light: LIGHT.join },
  // Behind the About page: the Winter Garden inside Ross, looking up through its
  // glass roof. Modelled and rendered in Blender.
  garden: { shader: () => import("./gardenShader"), still: "garden", start: 0, focus: "50%", day: 0, samples: [1, 1, 1], dive: 1, outdoors: true, light: LIGHT.garden },
  // The first drawing of that corner, at night and by day. Kept to use again.
  night: { shader: () => import("./rossShader"), still: "ross-night", start: 24, focus: "78.5%", day: 0, samples: [5, 3, 2] },
  day: { shader: () => import("./rossShader"), still: "ross-day", start: 24, focus: "78.5%", day: 1, samples: [5, 3, 2] },
  // An office building at dusk, the first of these. Kept to use again.
  offices: { shader: () => import("./facadeShader"), still: "facade", start: 19, focus: "72%", day: 0, samples: [6, 4, 3] },
};

// The one visitors see, whose stills sky/opening.ts loads early. Any of them
// can be seen at ublda.org/?hero=name.
const OPENING: Scene = "court";

export function useScene(): Scene {
  const asked = useSearchParams()[0].get("hero");
  return asked && Object.hasOwn(SCENES, asked) ? (asked as Scene) : OPENING;
}
