import { Link } from "react-router-dom";
import { Extra } from "../../components/Extra";
import { PhotoLogo } from "./PhotoLogo";
import "./whyJoin.css";

const reasons = [
  {
    title: "Build your network",
    text: "Meet students with and without disabilities across U-M, from first-year students to Ross MBAs.",
  },
  {
    title: "Suggest a speaker",
    text: "Tell us whose work interests you and what you’d like to ask them.",
  },
  {
    title: "Work on a client project",
    text: "Apply to join a consulting team as an analyst. No experience needed.",
  },
  {
    title: "Explore career paths",
    text: "Find internships, scholarships and conferences related to disability and business.",
  },
  {
    title: "Design with access in\u00a0mind",
    text: "Explore how people with disabilities shape products, services and workplaces.",
  },
];
export function WhyJoin() {
  return (
    <section className="why-join plogo-in" id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>All U-M undergraduates are welcome.</p>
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
