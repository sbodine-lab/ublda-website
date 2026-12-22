import { Link } from "react-router-dom";
import { Play } from "lucide-react";
import { FILM_URL } from "./content";
import "./community.css";

/** A curb cut with its raised warning dots, seen from the street. */
function CurbCut() {
  const rows = [
    { y: 318, r: 7, from: 262, gap: 46 },
    { y: 350, r: 8.5, from: 247, gap: 51 },
    { y: 386, r: 10, from: 231, gap: 56.5 },
  ];
  return (
    <svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="520" fill="#7cc4c6" />
      <circle cx="610" cy="118" r="62" fill="#f0d59e" />
      <path d="M0 196h800v222H0z" fill="#e9dfc8" />
      <path d="M0 196h800M118 196 20 418M682 196l98 222M0 278h262M538 278h262" stroke="#0a365833" strokeWidth="2" fill="none" />
      <path d="M0 418h800v30H0z" fill="#c9bd9f" />
      <path d="M284 196h232l86 252H198z" fill="#d9a441" />
      <path d="M284 196 198 448 118 418 262 196zM516 196l86 252 80-30-144-222z" fill="#bf8a2c" />
      <g fill="#0a3658">
        {rows.map(({ y, r, from, gap }) =>
          Array.from({ length: 7 }, (_, i) => <circle key={`${y}-${i}`} cx={from + gap * i} cy={y} r={r} />),
        )}
      </g>
      <path d="M0 448h800v72H0z" fill="#0a3658" />
      <path d="M40 488h120M240 488h120M440 488h120M640 488h120" stroke="#faf9f6" strokeWidth="8" />
    </svg>
  );
}

/** Zach Damon’s documentary, near the top of the home page. */
export function FilmFeature() {
  return (
    <section className="film-feature" aria-labelledby="film-feature-h">
      <div>
        <h2 id="film-feature-h">Watch Zach Damon’s film</h2>
        <p>
          Zach spoke on our December panel. He directed <cite>Resilience Revealed</cite>, a
          24-minute film about 70 years of disability rights work in Ann Arbor.
          Justice Richard Bernstein appears in it.
        </p>
        <a className="club-btn" href={FILM_URL}>
          <Play size={16} fill="currentColor" aria-hidden="true" />
          Watch Resilience Revealed
        </a>
        <Link to="/speakers/damon">About Zach</Link>
      </div>
      <CurbCut />
    </section>
  );
}

export function Growing() {
  return (
    <section className="growing" aria-labelledby="growing-h">
      <div>
        <h2 id="growing-h">We are growing</h2>
        <p>
          We started in January 2026 and there is more on the way, so stay tuned.
          We are looking for motivated people who want to help us grow.
        </p>
        <Link className="club-btn" to="/join">Join UBLDA</Link>
      </div>
      <div>
        <h3>Meet more people</h3>
        <p>
          Meet MBA students through BLDA and find other disability groups on
          campus, from sport to design.
        </p>
        <Link to="/community">See clubs and networking</Link>
      </div>
    </section>
  );
}
