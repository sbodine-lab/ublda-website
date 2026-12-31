import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { BLDA_URL } from "./content";
import "./about.css";

type Photo = { src: string; widths: number[]; width: number; height: number; alt: string };
const moment = (id: string, widths: number[], height: number, alt: string): Photo => ({
  src: `/team/moments/${id}`, widths, width: widths[widths.length - 1], height, alt,
});

// The glass at the entrance of Ross, photographed by Dennis Sparks. The strip is as
// tall as the window, so its width follows the window's height.
const glass = (type: string) => [1600, 2400, 3200, 3844].map((w) => `/film/ross-glass-${w}.${type} ${w}w`).join(", ");
const glassSizes = "(max-width: 767px) 120svh, max(100vw, 270svh)";

const files = ({ src, widths }: Photo) => widths.map((w) => `${src}-${w}.webp ${w}w`).join(", ");

function Picture({ photo, sizes }: { photo: Photo; sizes: string }) {
  return (
    <img
      src={`${photo.src}-${photo.width}.webp`}
      srcSet={files(photo)}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading="lazy"
      decoding="async"
    />
  );
}

const club = moment("about-line", [1500, 2200, 3000], 736, "UBLDA members standing together with their arms around each other");
const six = moment("about-six", [800, 1400], 607, club.alt);
const panel: Photo = {
  src: "/events/about-panel", widths: [1400, 2600], width: 2600, height: 992,
  alt: "Board members with the December panel’s speakers, including Rashi Wathore of BLDA",
};

const booth = moment("about-booth", [700, 1050, 1400], 933, "Two board members smiling on either side of the UBLDA banner");
const table = moment("about-table", [700, 1050, 1400], 933, "Two board members with their arms around each other in front of a handmade UBLDA poster");

// Two rows that pass each other as the page scrolls.
const rows: Photo[][] = [
  [
    table,
    moment("kitchen", [900, 1600], 1067, "Two board members laughing together in a kitchen"),
    moment("laugh", [700, 1050, 1395], 1140, "A board member in a baseball cap laughing on a couch"),
    moment("duo", [700, 1050, 1400], 1013, "Two board members side by side in a lecture hall"),
  ],
  [
    moment("floor", [700, 1100], 734, "Three board members sitting together with their arms around each other"),
    booth,
    moment("selfie", [700, 1050, 1400], 1167, "Two board members smiling close together in a selfie"),
    moment("wolverine", [700, 1050, 1400], 1012, "Three board members with their arms around each other below a stuffed wolverine in a glass case"),
    moment("banner", [700, 1100], 734, "Two board members in front of the UBLDA banner, one holding a laptop"),
  ],
];

export function About() {
  return (
    <div className="ab">
      {/* The photograph stays behind the story and slides along the glass as the
          page scrolls. The story goes past in panes of glass. */}
      <section className="ab-scene">
        <div className="ab-view">
          <picture>
            <source type="image/avif" srcSet={glass("avif")} sizes={glassSizes} />
            <img src="/film/ross-glass-2400.webp" srcSet={glass("webp")} sizes={glassSizes} width="3844" height="1426" alt="" fetchPriority="high" />
          </picture>
        </div>
        <div className="ab-story">
          <div className="ab-open">
            <h1 className="eq-sr-only">About UBLDA</h1>
            <p className="ab-glass">
              Our mission is to connect Michigan students with and without disabilities
              so we can learn from one another and lead together on campus and in business.
            </p>
          </div>
          <section className="ab-glass ab-start" aria-labelledby="ab-start-h">
            <h2 id="ab-start-h" className="eq-sr-only">How we started</h2>
            <p>
              In January 2026, we started Undergraduate Business Leaders for Diverse Abilities
              at Michigan Ross. We wanted a place to talk about disability in our classes, our clubs and our careers.
            </p>
            {/* Everyone from the April meeting. Phones get the six board members. */}
            <picture className="ab-club">
              <source media="(max-width: 767px)" srcSet={files(six)} sizes="100vw" width={six.width} height={six.height} />
              <Picture photo={club} sizes="96vw" />
            </picture>
          </section>
          <section className="ab-pair">
            <div className="ab-glass ab-words">
              <h2>We hear from Michigan leaders</h2>
              <p>
                Our December panel brought together Justice Richard Bernstein, who fought for accessible seating at the Big House, and filmmaker Zach Damon, who tells the story of disability rights in Ann Arbor.
              </p>
              <Link to="/speakers">Meet our speakers</Link>
            </div>
            <div className="ab-photo">
              <img src="/events/about-speakers-1312.webp" width="1312" height="905" loading="lazy" decoding="async" alt="Zach Damon smiles between Richard Bernstein and Aparna Joshi at our December panel" />
            </div>
          </section>
          <section className="ab-pair ab-turned">
            <div className="ab-glass ab-words">
              <h2>We take on client projects</h2>
              <p>
                Could Arc Thrift Stores reach more people by offering its courses
                online and still cover costs? Our consulting team studied that question.
              </p>
              <Link to="/consulting/work">See our consulting work</Link>
            </div>
            <div className="ab-photo">
              <img src="/consulting/arc-graduates.webp" width="1029" height="684" loading="lazy" decoding="async" alt="Three Arc Thrift Stores employees in red graduation caps with their arms around each other" />
            </div>
          </section>
          <section className="ab-wide">
            <div className="ab-photo">
              <Picture photo={panel} sizes="96vw" />
            </div>
            <div className="ab-glass ab-words">
              <h2>We get to know Ross MBAs</h2>
              <div>
                <p>
                  Through our MBA counterpart,{" "}
                  <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>,
                  we meet students like Rashi Wathore, who spoke on our December panel after working in audit and IT consulting.
                </p>
                <Link to="/community">See our community</Link>
              </div>
            </div>
          </section>
        </div>
      </section>

      {/* The top edge of this section is a curb cut. */}
      <section className="ab-idea">
        <h2>What works for people with disabilities often works for everyone.</h2>
        <p className="ab-founders">
          Many of us who founded UBLDA have disabilities or a personal
          connection to disability.
        </p>
        <div>
          <p>
            Activists with disabilities pushed Berkeley to build curb cuts in
            the early 1970s. People with strollers, carts and suitcases use them
            too. Think of captions on a lecture video. Deaf and hard of hearing students can follow the discussion, and anyone can look up a term they missed.
          </p>
          <p>
            <a href="https://ssir.org/articles/entry/the_curb_cut_effect">
              Angela Glover Blackwell, The Curb-Cut Effect, 2017
            </a>
          </p>
        </div>
      </section>

      <section className="ab-team" aria-labelledby="ab-team-h">
        <div className="ab-team-head">
          <h2 id="ab-team-h">Our team</h2>
          <Link to="/team">Meet everyone</Link>
        </div>
        {rows.map((photos, i) => (
          <ul className="ab-row" key={i}>
            {photos.map((photo) => (
              <li key={photo.src} style={{ "--ratio": photo.width / photo.height } as CSSProperties}>
                <Picture photo={photo} sizes="(max-width: 767px) 80vw, 520px" />
              </li>
            ))}
          </ul>
        ))}
      </section>
    </div>
  );
}
