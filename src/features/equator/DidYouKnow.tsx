import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading } from "./PageHeading";
import { thisWeeksPicks } from "./didYouKnow";
import { LastWord, Whole } from "./LastWord";
import { ReadAloud } from "./ReadAloud";
import { useDay } from "./useDay";
import { openInPlace } from "./openInPlace";
import "./resources.css";
import "./didYouKnow.css";

/** Lesser-known resources: four each week, set large, then the last few weeks folded. */
export function DidYouKnow() {
  useDay();
  const { week, since, picks, earlier } = thisWeeksPicks();
  return (
    <div className="resources dyk">
      <div className="res-hero">
        <PageHeading>Did you know?</PageHeading>
      </div>
      <section className="dyk-now" aria-labelledby="week-h">
        <div className="dyk-week">
          <h2 id="week-h">Week of {since}</h2>
          <ReadAloud of={week} within="section" />
        </div>
        <ul className="dyk-picks" data-look={week % 4} key={week}>
          {picks.map((k) => (
            <li key={k.id}>
              <h3>{k.fact}</h3>
              <div>
                <p><Whole text={k.detail} /></p>
                <a href={k.url}><LastWord of={k.link}><ArrowUpRight aria-hidden="true" /></LastWord></a>
              </div>
            </li>
          ))}
        </ul>
      </section>
      {earlier.map((w) => (
        <section key={w.since} className="res-group" aria-label={`Week of ${w.since}`}>
          <h2>Week of {w.since}</h2>
          <div>
            {w.picks.map((k) => (
              <details key={k.id} className="res-fold" name="earlier">
                <summary onClick={openInPlace}><h3>{k.fact}</h3><Plus aria-hidden="true" /></summary>
                <div className="dyk-more">
                  <p><Whole text={k.detail} /></p>
                  <a href={k.url}><LastWord of={k.link}><ArrowUpRight aria-hidden="true" /></LastWord></a>
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
      <Link className="res-back" to="/resources"><ArrowLeft aria-hidden="true" />All disability resources</Link>
    </div>
  );
}
