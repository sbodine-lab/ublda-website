import type { CSSProperties } from "react";
import { MorphLink } from "./MorphLink";
import { cutoutSet, speakers } from "./speakerProfiles";
import "./speakerCollage.css";

/* Each speaker's own headshot with the background cut away, set in a shape
   and colour from the UBLDA mark. Four columns on a wide screen, two on a
   phone. The first column starts under the title. */
const halves = [
  [["bernstein"], ["joshi", "damon"]],
  [["page", "wathore"], ["lewis", "parker"]],
];
const person = (id: string) => speakers.find((s) => s.id === id)!;

export function Cutout({ id, sizes, lazy }: { id: string; sizes: string; lazy?: boolean }) {
  return (
    <span className={"cutout cutout-" + id}>
      <span className="cutout-shape" />
      <span className="cutout-person">
        <img
          src={`/guests/${id}-cut-900.webp`}
          srcSet={cutoutSet(id)}
          sizes={sizes}
          alt=""
          width="900"
          height="1125"
          loading={lazy ? "lazy" : undefined}
          decoding="async"
        />
      </span>
    </span>
  );
}

export function SpeakerCollage() {
  return (
    <section className="collage" aria-labelledby="collage-title">
      <h1 id="collage-title">Guest speakers</h1>
      {halves.map((columns, h) => (
        <div className="collage-half" key={h}>
          {columns.map((ids, c) => (
            <ul className={`collage-col collage-col-${h * 2 + c}`} key={ids[0]}>
              {ids.map((id, i) => {
                const { name, role } = person(id);
                return (
                  <li key={id} style={{ "--i": h * 2 + c + i * 2 } as CSSProperties}>
                    <MorphLink to={`/speakers/${id}`}>
                      <Cutout id={id} sizes="(min-width:1000px) 25vw, 50vw" />
                      <span className="collage-name">
                        <strong>{name}</strong>
                        <small>{role}</small>
                      </span>
                    </MorphLink>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      ))}
    </section>
  );
}

/* The same portraits as a small tile, for the home page. */
export function SpeakerTiles() {
  return (
    <span className="work-photo speaker-tiles" role="img" aria-label="Portraits of our seven guest speakers">
      {["bernstein", "joshi", "damon", "page"].map((id) => <Cutout key={id} id={id} sizes="(max-width: 767px) 29vw, 140px" lazy />)}
      <span className="tiles-mark"><img src="/logo-symbol.svg" alt="" loading="lazy" decoding="async" /></span>
      {["wathore", "lewis", "parker"].map((id) => <Cutout key={id} id={id} sizes="(max-width: 767px) 29vw, 140px" lazy />)}
    </span>
  );
}
