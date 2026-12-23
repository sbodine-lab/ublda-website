import { Story } from "./Story";
import { stories } from "./copy";
import type { Models } from "./models/kit";

const models: Record<string, () => Promise<{ models: Models }>> = {
  bernstein: () => import("./models/bernstein"),
  page: () => import("./models/page"),
  joshi: () => import("./models/joshi"),
  damon: () => import("./models/damon"),
  wathore: () => import("./models/wathore"),
  lewis: () => import("./models/lewis"),
  parker: () => import("./models/parker"),
};

export function SpeakerStory({ id, name }: { id: string; name: string }) {
  return <Story label={`${name}’s story`} beats={stories[id]} load={models[id]} pictures={`/stories/${id}`} />;
}
