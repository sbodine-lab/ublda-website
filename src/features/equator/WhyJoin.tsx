import { Link } from "react-router-dom";
import { Extra } from "../../components/Extra";
import { PhotoLogo } from "./PhotoLogo";
import "./whyJoin.css";

const reasons = [
  {
    title: "Find your community",
    text: "Meet other U-M students who want to talk about disability on campus and in business.",
  },
  {
    title: "Shape the club",
    text: "Suggest a speaker or bring an access issue you’ve noticed in class or at a campus event.",
  },
  {
    title: "Try consulting",
    text: "Apply to our consulting team and work on a client project. No experience needed.",
  },
  {
    title: "Find great opportunities",
    text: "Browse internships, scholarships and programs, updated every week.",
  },
  {
    title: "Lead with accessibility in\u00a0mind",
    text: "Explore how people with disabilities shape products, services and workplaces.",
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
