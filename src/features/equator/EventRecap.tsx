import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { MorphLink } from "./MorphLink";
import { Extra } from "../../components/Extra";
import { EveningPhoto } from "./EveningPhoto";
import { Cutout } from "./SpeakerCollage";
import { speakers } from "./speakerProfiles";
import { recaps } from "./recaps";
import { Story } from "./stories/Story";
import type { Models } from "./stories/models/kit";
import "./recaps.css";

const person = (id: string) => speakers.find((s) => s.id === id)!;
/* Roles as they were that evening, kept to a few words under each name. */
const short: Record<string, string> = {
  page: "Opening remarks", bernstein: "Michigan Supreme Court", joshi: "Michigan Ross professor", damon: "Filmmaker", wathore: "Ross MBA student",
  lewis: "CEO, Arc Thrift Stores", parker: "Co-founder and CEO, Nestidd",
};

/* How wide each portrait is drawn. On a phone the first of a group has a row to itself. */
const one = "(min-width:900px) calc(34vw - 37px), calc(70vw - 48px)";
const group = [
  "(min-width:900px) 20vw, (min-width:481px) 52vw, calc(75vw - 34px)",
  "(min-width:900px) 19vw, (min-width:481px) 47vw, 46vw",
  "(min-width:900px) 19vw, (min-width:481px) 32vw, 46vw",
];

const models: Record<string, () => Promise<{ models: Models }>> = {
  "december-panel": () => import("./stories/models/december-panel"),
  "arc-thrift": () => import("./stories/models/arc-thrift"),
  nestidd: () => import("./stories/models/nestidd"),
};

export function EventRecap({ path }: { path: string }) {
  const recap = recaps[path];
  const [label, to] = recap.next;
  const { focus, ...photo } = recap.photo ?? {};
  const others = Object.entries(recaps).filter(([other]) => other !== path);
  return (
    <article className="recap" aria-labelledby="recap-title">
      <header className="recap-head" data-cast={recap.people.length > 1 ? "group" : "screen"}>
        <div className="recap-intro">
          <Link className="recap-back" to="/events"><ArrowLeft aria-hidden="true" /> All events</Link>
          <h1 id="recap-title">{recap.title}</h1>
          <p className="recap-lead">{recap.intro}</p>
          <p className="recap-when"><time dateTime={recap.isoDate}>{recap.date}</time><span>{recap.where}</span></p>
        </div>
        <ul className="recap-cast" aria-label={recap.people.length > 1 ? "Speakers" : "Speaker"}>
          {recap.people.map((id, i) => (
            <li key={id} className={"cast-" + id} style={{ "--i": i } as CSSProperties}>
              <MorphLink to={`/speakers/${id}`}>
                <Cutout id={id} sizes={recap.people.length > 1 ? group[Math.min(i, 2)] : one} lazy={i > 2} />
                <span className="cast-name"><strong>{person(id).name}</strong><small>{short[id]}</small></span>
              </MorphLink>
            </li>
          ))}
        </ul>
      </header>
      <Story label="What happened" beats={recap.parts} load={models[recap.id]} pictures={`/stories/${recap.id}`} />
      {recap.evening && <Extra><EveningPhoto {...recap.evening} /></Extra>}
      {recap.photo && (
        <figure className="recap-photo"><img {...photo} style={{ objectPosition: focus }} loading="lazy" decoding="async" /></figure>
      )}
      <nav className="recap-next" aria-label="Keep going">
        <Link className="recap-go" to={to}>{label}<ArrowUpRight aria-hidden="true" /></Link>
        {others.map(([other, r]) => (
          <Link key={other} to={other}><time>{r.date}</time><strong>{r.title}</strong></Link>
        ))}
      </nav>
    </article>
  );
}
