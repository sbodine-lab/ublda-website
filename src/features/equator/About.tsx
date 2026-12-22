import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { BLDA_URL } from "./content";
import { HeroScene } from "./HeroScene";
import "./about.css";

type Photo = { src: string; widths: number[]; width: number; height: number; alt: string };
const moment = (id: string, widths: number[], height: number, alt: string): Photo => ({
  src: `/team/moments/${id}`, widths, width: widths[widths.length - 1], height, alt,
});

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
    />
  );
}

const club = moment("about-line", [1500, 2200, 3000], 736, "UBLDA members standing together with their arms around each other");
const six = moment("about-six", [800, 1400], 607, club.alt);
const panel: Photo = {
  src: "/events/about-panel", widths: [1400, 2600], width: 2600, height: 992,
  alt: "Board members with the December panel’s speakers, including Rashi Wathore of BLDA",
};

const booth = moment("about-booth", [700, 1400], 933, "Two board members smiling on either side of the UBLDA banner");
const table = moment("about-table", [700, 1400], 933, "Two board members with their arms around each other in front of a handmade UBLDA poster");

// Two rows that pass each other as the page scrolls.
const rows: Photo[][] = [
  [
    table,
    moment("kitchen", [900, 1600], 1067, "Two board members laughing together in a kitchen"),
    moment("laugh", [700, 1395], 1140, "A board member in a baseball cap laughing on a couch"),
    moment("duo", [700, 1400], 1013, "Two board members side by side in a lecture hall"),
  ],
  [
    moment("floor", [700, 1100], 734, "Three board members sitting together with their arms around each other"),
    booth,
    moment("selfie", [700, 1400], 1167, "Two board members smiling close together in a selfie"),
    moment("wolverine", [700, 1400], 1012, "Three board members with their arms around each other below a stuffed wolverine in a glass case"),
    moment("banner", [700, 1100], 734, "Two board members in front of the UBLDA banner, one holding a laptop"),
  ],
];

export function About() {
  return (
    <div className="ab">
      {/* One picture stays behind the whole story. scrollScenes.ts holds one
          pane of glass in place and slides the panels through it. Without it
          they scroll past as separate panes. */}
      <section className="ab-scene">
        <HeroScene scene="wall" whole />
        <div className="ab-screen">
          <div className="ab-open">
            <h1 className="eq-sr-only">About UBLDA</h1>
            <p>
              We are Undergraduate Business Leaders for Diverse Abilities, a
              student club at Michigan Ross building community and awareness
              around disability in business.
            </p>
          </div>
          <div className="ab-pane" aria-hidden="true" />
          <section className="ab-panel ab-start" aria-labelledby="ab-start-h">
            <h2 id="ab-start-h" className="eq-sr-only">How we started</h2>
            <p className="ab-say">
              Ross undergraduates had no club for disability in business, so we
              started one in January 2026.
            </p>
            {/* Everyone from the April meeting. Phones get the six board members. */}
            <picture className="ab-club">
              <source media="(max-width: 767px)" srcSet={files(six)} sizes="100vw" width={six.width} height={six.height} />
              <Picture photo={club} sizes="96vw" />
            </picture>
          </section>
          <section className="ab-panel">
            <div className="ab-words">
              <h2>We bring in speakers</h2>
              <p>
                Seven people spoke with us in 2026, including a founder, a
                retail CEO and a Michigan Supreme Court justice.
              </p>
              <Link to="/speakers">Meet our speakers</Link>
            </div>
            <div className="ab-photo">
              <img src="/events/about-speakers-1312.webp" width="1312" height="905" loading="lazy" alt="Zach Damon smiles between Richard Bernstein and Aparna Joshi at our December panel" />
            </div>
          </section>
          <section className="ab-panel">
            <div className="ab-words">
              <h2>We work with clients</h2>
              <p>
                After Lloyd Lewis, CEO of Arc Thrift Stores, spoke with us in
                April, he asked whether the classes his employees take at work
                could reach people across the country. That became our first
                consulting project.
              </p>
              <Link to="/consulting/work">See our consulting work</Link>
            </div>
            <div className="ab-photo">
              <img src="/consulting/arc-graduates.webp" width="1029" height="684" loading="lazy" alt="Three Arc Thrift Stores employees in red graduation caps with their arms around each other" />
            </div>
          </section>
          <section className="ab-panel ab-mba">
            <div className="ab-words">
              <h2>We meet Ross MBAs</h2>
              <p>
                We are the undergraduate counterpart to{" "}
                <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>,
                the MBA club at Ross. We can introduce you to its members.
              </p>
              <Link to="/community">See our community</Link>
            </div>
            <div className="ab-photo">
              <Picture photo={panel} sizes="92vw" />
            </div>
          </section>
          {/* A curb cut, drawn as the story moves along. */}
          <div className="ab-line" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 98H42L58 2H100" /></svg>
            <div className="ab-drawn"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 98H42L58 2H100" /></svg></div>
            <div className="ab-dot"><i /></div>
          </div>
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
            Curb cuts were built for wheelchair users. People with strollers,
            carts and suitcases use them too. Hiring, products and workplaces
            can work the same way when access is planned early.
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
