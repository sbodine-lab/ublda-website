import { Link } from "react-router-dom";
import "./community.css";

export function Growing() {
  return (
    <section className="growing" aria-labelledby="growing-h">
      <h2 id="growing-h">We are growing</h2>
      <p>
        We started in January 2026 and are looking for motivated people to help
        us grow. We hope to add social events too.
      </p>
      <Link className="club-btn" to="/join">Join UBLDA</Link>
    </section>
  );
}
