import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { PageHeading } from "./Editions";
import { BLDA_URL, OCCB_URL } from "./content";
import { campusOrgGroups } from "./campusOrgs";
import "./community.css";

/** Networking through UBLDA and BLDA, then the other disability clubs at U-M. */
export function Community() {
  return (
    <div className="commons">
      <PageHeading aside="Meet people through UBLDA and BLDA, then find other disability groups at U-M.">
        Community and clubs
      </PageHeading>

      <section className="commons-meet" id="networking" aria-labelledby="networking-h">
        <div>
          <h2 id="networking-h">Meet people through UBLDA</h2>
          <p>
            After our December panel, speakers and students stayed for dinner and
            talked about internships and disclosure.
          </p>
          <dl>
            <div>
              <dt>Speakers</dt>
              <dd>Stay after an event and ask the questions you did not get to.</dd>
            </div>
            <div>
              <dt>Other undergrads</dt>
              <dd>
                Our members can come from any major, so you might meet someone you
                would not run into in class.
              </dd>
            </div>
          </dl>
          <Link to="/events">See our events</Link>
        </div>
        <div className="commons-blda">
          <h3>Meet Ross MBA students</h3>
          <p>
            Business Leaders for Diverse Abilities (BLDA) is the disability affinity
            club for Ross MBA students. It connects its members with MBA peers,
            alumni and employers.
          </p>
          <p>Come to a UBLDA event to meet them or ask us for an introduction.</p>
          <div>
            <a className="club-btn" href={BLDA_URL}>Visit the BLDA website</a>
            <Link to="/contact#write">Ask for an introduction</Link>
          </div>
        </div>
      </section>

      <section className="commons-clubs" id="clubs" aria-labelledby="clubs-h">
        <div className="commons-head">
          <h2 id="clubs-h">Other groups to know</h2>
          <p>
            A lot of people on campus are doing disability work. We want you to know
            these groups and show up for them too.
          </p>
        </div>
        {campusOrgGroups.map(({ heading, orgs }) => (
          <div className="commons-group" key={heading}>
            <h3>{heading}</h3>
            <ul>
              {orgs.map(({ name, summary, url }) => (
                <li key={url}>
                  <a href={url}>
                    <strong>
                      {name}
                      <ArrowUpRight aria-hidden="true" />
                    </strong>
                    <span>{summary}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="commons-close" aria-labelledby="occb-h">
        <div>
          <h2 id="occb-h">Thank you, OCCB</h2>
          <p>
            The Michigan Ross Office of Community, Culture and Belonging has
            sponsored most of our events. We are grateful for the support.
          </p>
          <a href={OCCB_URL}>Visit OCCB</a>
        </div>
      </section>
    </div>
  );
}
