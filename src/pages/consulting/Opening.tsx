import { Link } from "react-router-dom";
import { useFlightStatus } from "./flight/status";

// The courtyard photograph in two layers, so the camera can rise past the
// building into the sky. Made by scripts/images/split-ross-sky.py.
function RossLayer({ name }: { name: "sky" | "building" }) {
  const file = `/consulting/ross-split-${name}-`;
  const wide = (type: string) =>
    name === "sky" ? `${file}1600.${type}` : `${file}1600.${type} 1600w, ${file}2200.${type} 2200w`;
  return (
    <picture className={`ross-layer ross-${name}`}>
      <source media="(max-width:767px)" type="image/avif" srcSet={`${file}mobile.avif`} />
      <source media="(max-width:767px)" srcSet={`${file}mobile.webp`} />
      <source type="image/avif" srcSet={wide("avif")} sizes="100vw" />
      <img src={`${file}1600.webp`} srcSet={wide("webp")} sizes="100vw" alt="" fetchPriority="high" />
    </picture>
  );
}

export function Opening() {
  // The flight draws all of this again behind the page. These pictures are the
  // first view, and stay where it can't be drawn.
  const status = useFlightStatus();
  return (
    <section className="scene scene-program" id="our-story">
      <div className="scene-screen">
        <div className="scene-cover" data-sky={status}>
          <RossLayer name="sky" />
          <div className="ross-calm" />
          <div className="ross-haze" />
          <RossLayer name="building" />
        </div>
        <div className="scene-opening">
          <h1>
            <span>
              UBLDA{" "}
              <br />
              Consulting
            </span>{" "}
            <span>
              A student consulting team{" "}
              <br />
              at Michigan Ross.
            </span>
          </h1>
        </div>
        <article className="scene-panel">
          <div>
            <h2>
              We work with organizations on business questions related to
              disability and&nbsp;accessibility.
            </h2>
            <p className="scene-next">
              We’re planning a Winter 2027 project with a consumer goods company.
            </p>
          </div>
        </article>
      </div>
      <nav className="scene-paths" aria-label="Consulting shortcuts">
        <Link to="/consulting/contact">Propose a project</Link>
        <Link to="/consulting/apply">Student recruitment</Link>
      </nav>
    </section>
  );
}
