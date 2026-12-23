import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { CONSULTANTS } from "../../lib/consultingTeam";
import { teamPhoto } from "./content";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./whyJoin.css";

/* Five arches from the mark standing on its colours, one for each reason to
   join. Everything is on the page at once. */

const reasons: { title: string; text: string; tone: string; photo?: string; alt?: string }[] = [
  {
    title: "Join a fun community",
    text: "Get to know students who care about this as much as you do.",
    tone: "#d2a54b",
    photo: "table",
    alt: "Two UBLDA board members smiling beside the club’s poster at an outdoor student fair",
  },
  {
    title: "Make an impact",
    text: "There is plenty left to shape. Help pick our next speaker or bring an idea of your own.",
    tone: "#67b8b3",
    photo: "lead",
    alt: "An UBLDA board member standing to speak with guests in a Ross classroom",
  },
  {
    title: "Build your resume",
    text: "Work for a real client. Arc Thrift Stores was our first and you could work for the next.",
    tone: "#f0dcb1",
  },
  {
    title: "Find great opportunities",
    text: "We find new programs every week, from paid internships to startup accelerators.",
    tone: "#b0d9cf",
    photo: "path",
    alt: "A student with a backpack walking across the Diag under red and orange trees",
  },
  {
    title: "Improve people’s\u00a0lives",
    text: "Our first client employs hundreds of people with disabilities. Help more companies do the same.",
    tone: "#faf9f6",
    photo: "store",
    alt: "An Arc Thrift Stores employee smiling on the sales floor",
  },
];

/** The consulting team, one person at a time. */
function Team({ moving }: { moving: boolean }) {
  const [on, setOn] = useState(() => Math.floor(Math.random() * CONSULTANTS.length));
  useEffect(() => {
    if (!moving) return;
    const timer = window.setInterval(() => setOn((was) => (was + 1) % CONSULTANTS.length), 5000);
    return () => clearInterval(timer);
  }, [moving]);
  return (
    <span className="why-team" role="img" aria-label="The seven analysts on UBLDA’s consulting team">
      {CONSULTANTS.map(({ name }, i) => (
        <img key={name} className={i === on ? "is-on" : undefined} src={teamPhoto(name)} alt="" width={800} height={800} loading="lazy" decoding="async" />
      ))}
    </span>
  );
}

export function WhyJoin() {
  const list = useRef<HTMLUListElement>(null);
  const [near, setNear] = useState(false);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;

  useEffect(() => {
    const io = new IntersectionObserver((seen) => setNear(seen.at(-1)!.isIntersecting));
    io.observe(list.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section className="why-join" id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>Ross BBAs had no club for disability in business until us. Join a growing team and shape where it goes.</p>
      </div>
      <ul className="why-reasons" ref={list}>
        {reasons.map(({ title, text, tone, photo, alt }) => (
          <li key={title} style={{ "--tone": tone } as CSSProperties}>
            <div className="why-arch">
              {photo ? (
                <img
                  src={`/team/moments/why-${photo}-720.webp`}
                  srcSet={`/team/moments/why-${photo}-360.webp 360w, /team/moments/why-${photo}-720.webp 720w`}
                  sizes="(max-width:1000px) 30vw, 20vw"
                  alt={alt}
                  width={720}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <Team moving={near && !still} />
              )}
            </div>
            <div className="why-words">
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="why-act">
        <Link className="club-btn" to="/join">Join UBLDA</Link>
      </div>
    </section>
  );
}
