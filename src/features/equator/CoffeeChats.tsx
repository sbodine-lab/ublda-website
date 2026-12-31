import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { CONSULTANTS, type Consultant } from "../../lib/consultingTeam";
import { alreadySeen, orderSeen } from "../../lib/firstLook";
import { mixed } from "../../lib/mixed";
import { board, portraitStyle, teamPhoto, type Member } from "./content";
import { useMotionPaused } from "./motionPreference";
import "./coffeeChats.css";

/** An invitation to write to a member. The board and the analysts sit along one
    long table that scrolls sideways, in a new order every visit. Their coffee
    pours as the table comes into view. */
export function CoffeeChats() {
  const uid = useId();
  const row = useRef<HTMLUListElement>(null);
  const [people] = useState(() => orderSeen(mixed<Member | Consultant>(board, CONSULTANTS), ".chat-seats", ({ email }) => email));
  const [here, setHere] = useState(false);
  const [end, setEnd] = useState<"start" | "end" | "">("start");
  const paused = useMotionPaused();
  useLayoutEffect(() => {
    const table = row.current!;
    const arrive = () => setHere(true);
    // People who were on screen before the code arrived don't sit down again.
    if (alreadySeen(table)) return arrive();
    const watch = new IntersectionObserver((seen) => {
      if (!seen.at(-1)!.isIntersecting) return;
      arrive();
      watch.disconnect();
    }, { rootMargin: "0px 0px -25%" });
    watch.observe(table);
    return () => watch.disconnect();
  }, []);
  const look = () => {
    const { scrollLeft, scrollWidth, clientWidth } = row.current!;
    setEnd(scrollLeft < 8 ? "start" : scrollLeft > scrollWidth - clientWidth - 8 ? "end" : "");
  };
  // Browsers leave a link that is partly in view where it is, so someone tabbing
  // through would land on a cut-off person.
  const follow = ({ target, currentTarget }: FocusEvent<HTMLLIElement>) => {
    const person = currentTarget.getBoundingClientRect();
    if (target.matches(":focus-visible") && (person.left < 0 || person.right > window.innerWidth))
      currentTarget.scrollIntoView({ block: "nearest", inline: "start", behavior: "instant" });
  };
  const slide = (way: number) =>
    row.current!.scrollBy({ left: way * row.current!.clientWidth * 0.75, behavior: paused ? "instant" : "smooth" });

  return (
    <section className="chats" id="coffee" aria-labelledby={`${uid}-h`} data-here={here}>
      <div className="chats-top">
        <h2 id={`${uid}-h`}>Connect with our team!</h2>
        <p>
          We’re happy to chat about our <Link to="/community">community</Link>, <Link to="/opportunities">opportunities</Link>,{" "}
          <Link to="/resources">resources</Link> or anything else. Email anyone or find them on LinkedIn.
        </p>
        <div className="chat-arrows">
          <button type="button" aria-label="Previous people" aria-disabled={end === "start"} onClick={() => slide(-1)}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <button type="button" aria-label="More people" aria-disabled={end === "end"} onClick={() => slide(1)}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul className="chat-seats" ref={row} onScroll={look}>
        {people.map(({ name, role, linkedin, email }, i) => (
          <li key={name} onFocus={follow} style={{ "--i": Math.min(i, 8) } as CSSProperties}>
            <span className="chat-person" aria-hidden="true">
              <img style={portraitStyle(name)} src={teamPhoto(name)} srcSet={`${teamPhoto(name, "medium/")} 400w, ${teamPhoto(name)} 800w`} sizes="(max-width: 1100px) 164px, 15vw" alt="" width="800" height="800" loading="lazy" decoding="async" />
              <Cup />
            </span>
            <div className="chat-card">
              <strong>
                {name.slice(0, name.lastIndexOf(" "))} <br />
                {name.slice(name.lastIndexOf(" ") + 1)}
              </strong>
              <span>{role}</span>
              <div>
                <a href={`mailto:${email}`}>{email}</a>
                <a href={linkedin} target="_blank" rel="noreferrer">
                  LinkedIn
                  <ArrowUpRight aria-hidden="true" />
                  <span className="eq-sr-only"> profile for {name} (opens in a new tab)</span>
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="chat-any">
        <Link to="/contact#write">Write to the club</Link>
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
