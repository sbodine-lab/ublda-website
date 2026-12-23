import { MotionPreference, useMotionPaused } from "./motionPreference";
import { reach, roadmap } from "./roadmapGoals";
import { Story } from "./stories/Story";
import { useWebGL } from "./webgl";
import "./roadmap.css";

const load = () => import("./stories/models/roadmap");
const extras = {
  leaders: () => (
    <dl className="roadmap-reach">
      {reach.map(({ figure, text, source }) => (
        <div key={figure}>
          <dt>{figure}</dt>
          <dd>{text} <a href={source.url}>{source.label}</a></dd>
        </div>
      ))}
    </dl>
  ),
};

const opening = (
  <header className="roadmap-open">
    <div>
      <h1>Where we’re going</h1>
      <p>We want disability in every room where Michigan students learn to lead.</p>
      <p>
        People who think alike get stuck in the same place. Someone who has always
        had to find another way around may already know the way out.
      </p>
      <p>Each floor is a goal. We’re on the ground floor.</p>
    </div>
    <img src="/stories/roadmap/home.webp" alt="" width="1200" height="1200" />
  </header>
);

export function Roadmap() {
  const paused = useMotionPaused();
  const webgl = useWebGL();
  return (
    <article className="roadmap">
      {/* Without 3D the story starts as still pictures. It would only find out
          once its models arrive, and by then the page has been drawn and jumps. */}
      <MotionPreference value={paused || !webgl}>
        <Story className="roadmap-story" label="Our goals" beats={roadmap} load={load} pictures="/stories/roadmap" extras={extras} opening={opening} world />
      </MotionPreference>
    </article>
  );
}
