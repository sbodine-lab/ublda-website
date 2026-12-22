import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Mail } from "lucide-react";
import { CONSULTANTS, type Consultant } from "../../lib/consultingTeam";
import { mixed } from "../../lib/mixed";
import { board, teamPhoto, type Member } from "./content";
import "./coffeeChats.css";

const reachable = <T extends Member | Consultant>(group: T[]) => group.filter((p) => p.linkedin || p.email);

/** An invitation to write to a member. They sit along a table and their coffee
    pours as it scrolls in. Only people with a contact are here, in a new order
    every visit. */
export function CoffeeChats() {
  const uid = useId();
  const row = useRef<HTMLUListElement>(null);
  const [people] = useState(() => mixed<Member | Consultant>(reachable(board), reachable(CONSULTANTS)));
  const [here, setHere] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setHere(true);
      watch.disconnect();
    }, { rootMargin: "0px 0px -25%" });
    watch.observe(row.current!);
    return () => watch.disconnect();
  }, []);

  return (
    <section className="chats" aria-labelledby={`${uid}-h`} data-here={here}>
      <div className="chats-top">
        <h2 id={`${uid}-h`}>Let’s get coffee</h2>
        <p>
          Curious about UBLDA, classes or recruiting? Pick someone and send them
          a message.
        </p>
      </div>
      <ul className="chat-seats" ref={row}>
        {people.map(({ name, role, linkedin, email }, i) => (
          <li key={name} style={{ "--i": i } as CSSProperties}>
            <span className="chat-person" aria-hidden="true">
              <img src={teamPhoto(name)} alt="" width="800" height="800" loading="lazy" />
              <Cup />
            </span>
            <div className="chat-card">
              <strong>
                {name.slice(0, name.lastIndexOf(" "))} <br />
                {name.slice(name.lastIndexOf(" ") + 1)}
              </strong>
              <span>{role}</span>
              <div>
                {linkedin && (
                  <a href={linkedin} target="_blank" rel="noreferrer">
                    LinkedIn
                    <ArrowUpRight aria-hidden="true" />
                    <span className="eq-sr-only"> profile for {name} (opens in a new tab)</span>
                  </a>
                )}
                {email && (
                  <a href={`mailto:${email}`}>
                    Email
                    <Mail aria-hidden="true" />
                    <span className="eq-sr-only"> {name}</span>
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="chat-any">
        Not sure who to ask? <Link to="/contact#write">Write to the club</Link>
      </p>
    </section>
  );
}

function Cup() {
  const uid = useId();
  return (
    <svg className="chat-cup" viewBox="0 0 96 104">
      <g className="chat-steam">
        <path d="M30 34c-7-8 6-13 0-24" />
        <path d="M45 30c-7-8 6-13 0-24" />
        <path d="M60 34c-7-8 6-13 0-24" />
      </g>
      <clipPath id={uid}>
        <path d="M12 44h66l-5 46a10 10 0 0 1-10 9H27a10 10 0 0 1-10-9z" />
      </clipPath>
      <path className="chat-handle" d="M75 54h6a10 10 0 0 1 0 25h-9" />
      <g clipPath={`url(#${uid})`}>
        <path className="chat-glass" d="M0 40h96v64H0z" />
        <path className="chat-coffee" d="M0 52h96v60H0z" />
      </g>
    </svg>
  );
}
