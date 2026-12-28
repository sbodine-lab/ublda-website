import { Link } from "react-router-dom";
import { Extra } from "../../components/Extra";
import { PhotoLogo } from "./PhotoLogo";
import "./whyJoin.css";

const reasons = [
  {
    title: "Join a fun community",
    text: "Get to know students who care about this as much as you do.",
  },
  {
    title: "Make an impact",
    text: "There is plenty left to shape. Help pick our next speaker or bring an idea of your own.",
  },
  {
    title: "Build your resume",
    text: "Work for a real client. Arc Thrift Stores was our first and you could work for the next.",
  },
  {
    title: "Find great opportunities",
    text: "We find new programs every week, from paid internships to startup accelerators.",
  },
  {
    title: "Make work better for all of\u00a0us",
    text: "At our first client, people with and without disabilities work side by side. Work with us to make that normal.",
  },
];
export function WhyJoin() {
  return (
    <section className="why-join plogo-in" id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>Ross BBAs had no club for disability in business until us.</p>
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
