import { Link } from "react-router-dom";
import { Extra } from "../../components/Extra";
import { PhotoLogo } from "./PhotoLogo";
import "./whyJoin.css";

const reasons = [
  {
    title: "Join a fun community",
    text: "Meet students who care about this too.",
  },
  {
    title: "Make an impact",
    text: "We’re a new club, so your ideas can shape what we do next.",
  },
  {
    title: "Build your resume",
    text: "Apply to our consulting team and work on a client project. No experience needed.",
  },
  {
    title: "Find great opportunities",
    text: "Browse internships, scholarships and programs, updated every week.",
  },
  {
    title: "Lead with accessibility in\u00a0mind",
    text: "Learn how disability shapes hiring, products and workplaces, whatever field you choose.",
  },
];
export function WhyJoin() {
  return (
    <section className="why-join plogo-in" id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>Open to all undergraduates, with no dues.</p>
        <Link className="club-btn is-navy" to="/join">Join UBLDA</Link>
      </div>
      <div className="why-body">
        <Extra><PhotoLogo /></Extra>
        <ol className="why-reasons">
          {reasons.map(({ title, text }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
