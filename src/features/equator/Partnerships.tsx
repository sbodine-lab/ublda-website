import { useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import { CONSULTANTS } from "../../lib/consultingTeam";
import { mixed } from "../../lib/mixed";
import { PARTNER_WAYS } from "../../lib/siteForms";
import { board, teamPhoto } from "./content";
import { useMotionPaused } from "./motionPreference";
import { SiteForm } from "./SiteForm";
import "./partnerships.css";

/* What a company can do with us. Titles come from PARTNER_WAYS so the form and
   the cards always agree. `shown` is something that has already happened. */
type Way = { id: string; title: string; line: string; photo?: { name: string; width: number; alt: string }; shown: string; link: [label: string, to: string] };
const [RECRUIT, SPEAK, EVENT, PROJECT] = PARTNER_WAYS;
const WAYS: Way[] = [
  {
    id: "recruit",
    title: RECRUIT,
    line: "Share your internships, jobs and programs with students who care about disability inclusion.",
    shown: "Our website already lists over 100 internships, scholarships and conferences.",
    link: ["See opportunities", "/opportunities"],
  },
  {
    id: "speak",
    title: SPEAK,
    line: "Talk about how your company hires or serves people with disabilities.",
    photo: { name: "speak", width: 960, alt: "Andrew Parker on a large screen, talking to a classroom of students" },
    shown: "Andrew Parker, CEO of Nestidd, joined students by video in March 2026.",
    link: ["Read the recap", "/events/nestidd"],
  },
  {
    id: "event",
    title: EVENT,
    line: "Help us put on a talk, panel or workshop at Michigan Ross.",
    photo: { name: "event", width: 960, alt: "Students listening to a panel in a Michigan Ross classroom" },
    shown: "Our December 2026 panel brought four speakers to Michigan Ross, including a Michigan Supreme Court justice.",
    link: ["Read the recap", "/events/december-panel"],
  },
  {
    id: "project",
    title: PROJECT,
    line: "Give our student team a business or accessibility question to research.",
    photo: { name: "project", width: 834, alt: "Lloyd Lewis, CEO of Arc Thrift Stores" },
    shown: "Our first client was Arc Thrift Stores, led by CEO Lloyd Lewis.",
    link: ["Read about the project", "/consulting/work"],
  },
];

/** Keeps "co-host" on one line. */
const whole = (title: string) => title.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} className="rel-whole">{part}</span> : part));

const nameOf = ({ name }: { name: string }) => name;

/** Everyone on the team page, in a new order each visit. Phones have room for four. */
function Members() {
  const [names] = useState(() => mixed(board.map(nameOf), CONSULTANTS.map(nameOf)));
  return (
    <span className="rel-members" role="img" aria-label="Headshots of UBLDA members">
      {names.map((name) => (
        <img key={name} src={teamPhoto(name).replace("/team/", "/team/small/")} width="200" height="200" loading="lazy" decoding="async" alt=""
          onError={(e) => {
            // Someone new has no small copy yet.
            if (!e.currentTarget.src.endsWith(teamPhoto(name))) e.currentTarget.src = teamPhoto(name);
          }} />
      ))}
    </span>
  );
}

export function Partnerships() {
  const paused = useMotionPaused();
  const { search } = useLocation();
  const [at, setAt] = useState(() => Math.max(0, WAYS.findIndex(({ id }) => id === new URLSearchParams(search).get("way"))));
  // Changing the choice keeps what is typed. A sent form starts again.
  const [round, setRound] = useState(0);
  const sent = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const way = WAYS[at];
  const pick = (index: number) => {
    const again = sent.current;
    sent.current = false;
    flushSync(() => {
      setAt(index);
      if (again) setRound(round + 1);
    });
  };
  // A tap brings the form up when it is out of sight. Arrow keys leave the page still.
  const reveal = (tapped: boolean) => {
    const top = panel.current?.getBoundingClientRect().top ?? 0;
    if (tapped && top > innerHeight * 0.6) panel.current?.scrollIntoView({ behavior: paused ? "instant" : "smooth" });
  };
  return (
    <div className="report relate">
      <div className="edition-title">
        <h1>Corporate relations</h1>
        <p>UBLDA is a student club at Michigan Ross focused on disability in business. Companies and nonprofits can work with us in four ways.</p>
      </div>
      <fieldset className="rel-ways">
        <legend>What would you like to do?</legend>
        {WAYS.map((w, i) => (
          <label key={w.id} className="rel-way" style={{ "--i": i } as CSSProperties}>
            <input type="radio" name="rel-way" checked={i === at} aria-labelledby={`way-${w.id}`} aria-describedby={`way-${w.id}-line`}
              onChange={() => pick(i)} onClick={(e) => reveal(e.detail > 0)} />
            <span className="rel-card">
              <span className="rel-photo">
                {w.photo ? (
                  <img src={`/partners/${w.photo.name}-480.webp`} srcSet={`/partners/${w.photo.name}-480.webp 480w, /partners/${w.photo.name}-${w.photo.width}.webp ${w.photo.width}w`}
                    sizes="(max-width: 767px) 112px, (max-width: 1023px) 46vw, 23vw" width="480" height="384" decoding="async" alt={w.photo.alt} />
                ) : (
                  <Members />
                )}
              </span>
              <span className="rel-words">
                <strong id={`way-${w.id}`}>{whole(w.title)}</strong>
                <span id={`way-${w.id}-line`}>{w.line}</span>
                <span className="rel-tick" aria-hidden="true">
                  <Check />
                </span>
              </span>
            </span>
          </label>
        ))}
      </fieldset>
      <section className="rel-panel write" id="write" ref={panel} aria-labelledby="write-h" data-at={at}>
        <div className="rel-about" key={way.id}>
          <h2 id="write-h">{whole(way.title)}</h2>
          <p>
            {way.shown}
            <Link to={way.link[1]}>
              {way.link[0]} <ArrowUpRight aria-hidden="true" />
            </Link>
          </p>
        </div>
        <div className="sform-card">
          <SiteForm key={round} id="partner" fixed={{ way: way.title }} onDone={() => (sent.current = true)} />
        </div>
      </section>
    </div>
  );
}
