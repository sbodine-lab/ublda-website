import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading } from "./Editions";
import { thisWeeksPicks } from "./didYouKnow";
import { openInPlace } from "./openInPlace";
import "./resources.css";
import "./didYouKnow.css";

/** Lesser-known resources: four each week, set large, then the rest folded. */
export function DidYouKnow() {
  const [{ picks, rest }] = useState(() => thisWeeksPicks());
  return (
    <div className="resources dyk">
      <div className="res-hero">
        <PageHeading>Did you know?</PageHeading>
      </div>
      <section aria-labelledby="week-h">
        <h2 id="week-h" className="sr-only">This week</h2>
        <ul className="dyk-picks">
          {picks.map((k) => (
            <li key={k.id}>
              <h3>{k.fact}</h3>
              <div>
                <p>{k.detail}</p>
                <a href={k.url}>{k.link}<ArrowUpRight aria-hidden="true" /></a>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="res-group" aria-labelledby="more-h">
        <h2 id="more-h">More to know</h2>
        <div>
          {rest.map((k) => (
            <details key={k.id} className="res-fold" name="more-to-know">
              <summary onClick={openInPlace}><h3>{k.fact}</h3><Plus aria-hidden="true" /></summary>
              <div className="dyk-more">
                <p>{k.detail}</p>
                <a href={k.url}>{k.link}<ArrowUpRight aria-hidden="true" /></a>
              </div>
            </details>
          ))}
          <Link className="res-back" to="/resources"><ArrowLeft aria-hidden="true" />All disability resources</Link>
        </div>
      </section>
    </div>
  );
}
