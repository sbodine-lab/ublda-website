import { Link } from "react-router-dom";
import "./community.css";

/** The way into the roadmap. The building goes up as the section scrolls by. */
export function Growing() {
  return (
    <section className="growing" aria-labelledby="growing-h">
      <div>
        <h2 id="growing-h">Where we’re going</h2>
        <p>
          We started in January 2026 and have a lot left to build. We are looking
          for motivated people to help.
        </p>
        <Link className="club-btn" to="/roadmap">See our roadmap</Link>
      </div>
      <div className="growing-art" role="img" aria-label="A wide ramp full of people climbs around a tree, with lines running from its roof to company towers">
        {[0, 1, 2, 3].map((step) => (
          <img key={step} src={`/stories/roadmap/poster-${step}.webp`} alt="" width="1500" height="1050" loading="lazy" decoding="async" />
        ))}
      </div>
    </section>
  );
}
