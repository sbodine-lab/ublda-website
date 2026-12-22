import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { reach, roadmap } from "./roadmapGoals";
import { Story } from "./stories/Story";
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

export function Roadmap() {
  return (
    <article className="roadmap">
      <header className="roadmap-head">
        <h1>Where we’re going</h1>
        <div>
          <p>
            Ten people who think alike get stuck in the same place. Someone who
            has always had to find another way around may already know the way out.
          </p>
          <p>
            We want disability in every room where Michigan students learn to lead.
          </p>
          <Link to="/speakers/page#story-team">Try Scott Page’s model of this <ArrowUpRight aria-hidden="true" /></Link>
        </div>
        <svg viewBox="0 0 1440 420" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-20 130C220 20 470 250 800 170S1310 40 1330 200S1040 330 1040 440" vectorEffect="non-scaling-stroke" />
        </svg>
      </header>
      <Story className="roadmap-story" label="Our goals" beats={roadmap} load={load} pictures="/stories/roadmap" extras={extras} world />
    </article>
  );
}
