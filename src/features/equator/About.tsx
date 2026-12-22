import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { BLDA_URL } from "./content";
import { HeroScene } from "./HeroScene";
import "./about.css";

type Photo = { src: string; widths: number[]; width: number; height: number; alt: string };
const moment = (id: string, widths: number[], height: number, alt: string): Photo => ({
  src: `/team/moments/${id}`, widths, width: widths[widths.length - 1], height, alt,
});

function Picture({ photo, sizes, alt = photo.alt }: { photo: Photo; sizes: string; alt?: string }) {
  const file = (w: number) => `${photo.src}-${w}.webp`;
  return (
    <img
      src={file(photo.width)}
      srcSet={photo.widths.map((w) => `${file(w)} ${w}w`).join(", ")}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={alt}
      loading="lazy"
    />
  );
}

const booth = moment("about-booth", [700, 1400], 933, "Two board members smiling on either side of the UBLDA banner");
const table = moment("about-table", [700, 1400], 933, "Two board members with their arms around each other in front of a handmade UBLDA poster");

// Two rows that pass each other as the page scrolls.
const rows: Photo[][] = [
  [
    table,
    moment("kitchen", [900, 1600], 1067, "Two board members laughing together in a kitchen"),
    moment("smiles", [700, 1400], 1000, "Five board members and speaker Zach Damon smiling with their arms around each other after a panel"),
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
      {/* One picture stays behind the whole story. scrollScenes.ts holds the
          panels in place and changes them on the same pane of glass. Without
          it they scroll past as separate panes. */}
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
              Ross undergraduates had no club{" "}
              <span className="ab-pill"><Picture photo={booth} sizes="240px" alt="" /></span>{" "}
              for disability in business, so we started one{" "}
              <span className="ab-pill"><Picture photo={table} sizes="240px" alt="" /></span>{" "}
              in January 2026.
            </p>
            <p className="ab-founders">
              Many of us who founded UBLDA have disabilities or a personal
              connection to disability.
            </p>
          </section>
          <section className="ab-panel">
            <div>
              <h2>We bring in speakers</h2>
              <p>
                Seven people spoke with us in 2026, including a founder, a
                retail CEO and a Michigan Supreme Court justice.
              </p>
              <Link to="/speakers">Meet our speakers</Link>
            </div>
            <img src="/events/damon.webp" width="1450" height="1000" loading="lazy" alt="Zach Damon smiles between Richard Bernstein and Aparna Joshi at our December panel" />
          </section>
          <section className="ab-panel">
            <div>
              <h2>We work with clients</h2>
              <p>
                After Lloyd Lewis, CEO of Arc Thrift Stores, spoke with us in
                April, he asked whether the classes his employees take at work
                could reach people across the country. That became our first
                consulting project.
              </p>
              <Link to="/consulting/work">See our consulting work</Link>
            </div>
            <img src="/events/after-lewis-close.webp" width="1600" height="1067" loading="lazy" alt="UBLDA members together after the April talk with Lloyd Lewis" />
          </section>
          <section className="ab-panel ab-mba">
            <div>
              <h2>We meet Ross MBAs</h2>
              <p>
                We are the undergraduate counterpart to{" "}
                <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>,
                the MBA club at Ross. We can introduce you to its members.
              </p>
              <Link to="/community">See our community</Link>
            </div>
            <img src="/events/panel-group.webp" width="1800" height="679" loading="lazy" alt="Board members with the December panel’s speakers, including Rashi Wathore of BLDA" />
          </section>
          {/* A curb cut, drawn as the story moves along. */}
          <div className="ab-line" aria-hidden="true">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 98H42L58 2H100" /></svg>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 98H42L58 2H100" /></svg>
            <i />
          </div>
        </div>
      </section>

      {/* The top edge of this section is a curb cut. */}
      <section className="ab-idea">
        <h2>What works for people with disabilities often works for everyone.</h2>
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
