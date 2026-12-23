import { Link } from "react-router-dom";
import "./whyJoin.css";

/* One row for each reason: its name, a large photograph and a sentence, read left
   to right. The page scrolls past it as usual and nothing moves. Every file is cut
   from the full-size original. */

const reasons = [
  {
    title: "Join a fun community",
    text: "Get to know students who care about this as much as you do.",
    photo: "couch",
    widths: [900, 1600, 2400],
    alt: "Three UBLDA board members sitting together with their arms around each other",
  },
  {
    title: "Make an impact",
    text: "There is plenty left to shape. Help pick our next speaker or bring an idea of your own.",
    photo: "guests",
    widths: [900, 1600, 2400],
    alt: "Board members and guest speakers with their arms around each other after the December panel",
  },
  {
    title: "Build your resume",
    text: "Work for a real client. Arc Thrift Stores was our first and you could work for the next.",
    photo: "six",
    widths: [900, 1600, 2400],
    alt: "Six board members arm in arm after Lloyd Lewis, CEO of Arc Thrift Stores, spoke with us",
  },
  {
    title: "Find great opportunities",
    text: "We find new programs every week, from paid internships to startup accelerators.",
    photo: "listen",
    widths: [900, 1600, 2400],
    alt: "Students listening to the December panel from the rows of a Ross classroom",
  },
  {
    title: "Make work better for all of\u00a0us",
    text: "At our first client, people with and without disabilities work side by side. Work with us to make that normal.",
    photo: "store",
    widths: [900, 1500],
    alt: "An Arc Thrift Stores employee laughing while hanging bags of toys on the sales floor",
  },
];
const file = (photo: string, width: number) => `/team/moments/join-${photo}-${width}.webp`;

export function WhyJoin() {
  return (
    <section className="why-join" id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>Ross BBAs had no club for disability in business until us.</p>
        <Link className="club-btn is-navy" to="/join">Join UBLDA</Link>
      </div>
      <ol className="why-reasons">
        {reasons.map(({ title, text, photo, widths, alt }) => (
          <li key={photo}>
            <h3>{title}</h3>
            <img
              className={`why-${photo}`}
              src={file(photo, 900)}
              srcSet={widths.map((width) => `${file(photo, width)} ${width}w`).join(", ")}
              sizes="(max-width:900px) 100vw, 50vw"
              alt={alt}
              loading="lazy"
              decoding="async"
            />
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
