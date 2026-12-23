import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { PageHeading } from "./Editions";
import { BLDA_URL } from "./content";
import { campusOrgGroups } from "./campusOrgs";
import { openInPlace } from "./openInPlace";
import "./community.css";

/** BLDA first, then the other disability clubs at U-M, one group open at a time. */
export function Community() {
  return (
    <div className="commons">
      <PageHeading>Community and clubs</PageHeading>

      <section className="commons-blda" id="networking" aria-labelledby="networking-h">
        <h2 id="networking-h">Meet Ross MBA students</h2>
        <div>
          <p>
            Business Leaders for Diverse Abilities (BLDA) is the Ross MBA club
            for disability in business. We can introduce you.
          </p>
          <Link className="club-btn" to="/contact#write">Ask for an introduction</Link>
          <a href={BLDA_URL}>Visit BLDA</a>
        </div>
      </section>

      <section className="commons-clubs" id="clubs" aria-labelledby="clubs-h">
        <h2 id="clubs-h">Other groups to know</h2>
        <div>
          {campusOrgGroups.map(({ heading, orgs }, i) => (
            <details key={heading} name="campus-clubs" open={i === 0}>
              <summary onClick={openInPlace}>
                <h3>{heading}</h3>
                <Plus aria-hidden="true" />
              </summary>
              <ul>
                {orgs.filter(({ url }) => url !== BLDA_URL).map(({ name, summary, url }) => (
                  <li key={url}>
                    <a href={url}>
                      <strong>
                        {name.slice(0, name.lastIndexOf(" ") + 1)}
                        <span>{name.slice(name.lastIndexOf(" ") + 1)}<ArrowUpRight aria-hidden="true" /></span>
                      </strong>
                      <span>{summary}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
