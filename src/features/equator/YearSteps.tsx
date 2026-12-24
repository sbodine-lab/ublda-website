import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MEET_THE_CLUBS } from "../../lib/recruiting";
import { useClock } from "../../lib/useClock";
import { guests } from "./guests";
import { copies, covering } from "./photoSizes";

// Dates and facts follow the club's own records (areas/events, areas/consulting).
const yearImages = [
  ["/guests/parker-wide.webp", "Andrew Parker, co-founder and CEO of Nestidd"],
  ["/events/after-lewis-close.webp", "Students together after the April fireside chat with Lloyd Lewis"],
  ["/consulting/arc-ambassadors-1400.webp", "Dozens of Arc Thrift Stores ambassadors gathered outdoors for a group photo"],
  ["/events/panel-four.webp", "Rashi Wathore, Richard Bernstein, Zach Damon and Aparna Joshi at the December panel"],
  ["/events/board-2026.webp", "Six UBLDA board members in a Ross classroom"],
];
// Everyone who spoke on December 3, by last name so nobody leads.
const panel = ["bernstein", "damon", "joshi", "page", "wathore"].map((id) => guests.find((guest) => guest[1] === id)!);
const year: [string, string, string, string?, string?, string?, (typeof guests)?][] = [
  ["March 11", "A founder on building a company", "At our first fireside chat, Ross BBA alum Andrew Parker explained how he co-founded Nestidd, which buys, adapts and leases homes for people with intellectual and developmental disabilities.", "careers", "/events/nestidd", "Event details"],
  ["April 16", "A CEO on hiring people with disabilities", "Lloyd Lewis of Arc Thrift Stores talked about running stores that employ hundreds of people with intellectual and developmental disabilities.", "events", "/events/arc-thrift", "Event details"],
  ["October", "Our first client, Arc Thrift Stores", "Our consulting team studied whether Arc University, the classes Arc runs for employees, could reach learners nationwide and cover its costs.", "consulting", "/consulting/work", "See the project"],
  ["December 3", "Five speakers on disability and careers", "They talked about getting hired, telling an employer about a disability and the unwritten rules at work. Students kept the questions going over dinner.", "recent-events", "/events/december-panel", "Event details", panel],
  [MEET_THE_CLUBS.dates, `Find us at ${MEET_THE_CLUBS.name}`, `Ask us about membership or consulting. ${MEET_THE_CLUBS.ourDay}.`, "what-we-stand-for", "/join", "Join UBLDA"],
];

/** A photo stays on the left and changes as each dated step on the right
    reaches the middle of the screen. */
export function YearSteps() {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const over = useClock(MEET_THE_CLUBS.over) >= MEET_THE_CLUBS.over;
  const steps = over ? year.filter(([date]) => date !== MEET_THE_CLUBS.dates) : year;
  useEffect(() => {
    const items = [...(list.current?.children ?? [])];
    // The last step to have reached the middle, so arriving below the list by
    // Back or Reload shows its last photo.
    const io = new IntersectionObserver(
      () => setActive(Math.max(0, items.filter((el) => el.getBoundingClientRect().top < innerHeight * 0.55).length - 1)),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [steps.length]);
  return (
    <div className="year-steps">
      <div className="year-media">
        {yearImages.slice(0, steps.length).map(([src, alt], i) => (
          <img
            key={src}
            src={src}
            srcSet={copies(src)}
            sizes={covering(src, "48.5vw", 11 / 9)}
            alt={alt}
            loading="lazy"
            decoding="async"
            className={i === active ? "on" : ""}
          />
        ))}
      </div>
      <ol ref={list}>
        {steps.map(([date, title, body, id, url, label, speakers], i) => (
          <li key={title} id={id} className={i === active ? "on" : ""}>
            <img src={yearImages[i][0]} srcSet={copies(yearImages[i][0])} sizes={covering(yearImages[i][0], "(100vw - 40px)", 3 / 2)} alt={yearImages[i][1]} loading="lazy" decoding="async" />
            <time>{date}</time>
            <h3>{url ? <Link to={url}>{title}</Link> : title}</h3>
            <p>{body}</p>
            {speakers && (
              <dl>
                {speakers.map(([name, , role]) => (
                  <div key={name}><dt>{name}</dt><dd>{role}</dd></div>
                ))}
              </dl>
            )}
            {label === "Join UBLDA" && (
              <Link className="club-btn" to={url!}>
                {label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
