import { Link } from "react-router-dom";
import "./community.css";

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
