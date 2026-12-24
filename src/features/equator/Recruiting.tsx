import type { CSSProperties } from "react";
import { Mail } from "lucide-react";
import { board } from "./content";
import { EmailText } from "./EmailText";
import { MEET_THE_CLUBS, RECRUITING_EMAIL, RUSH, recruitingSteps } from "../../lib/recruiting";
import { useClock } from "../../lib/useClock";
import "./recruiting.css";

/** Gone once the fair is over. */
export function MeetTheClubs() {
  const now = useClock(MEET_THE_CLUBS.over);
  if (now >= MEET_THE_CLUBS.over) return null;
  return (
    <aside className="mtc" aria-label={MEET_THE_CLUBS.name}>
      <p className="mtc-date">{MEET_THE_CLUBS.dates}</p>
      <p className="mtc-words">
        <strong>Find us at Meet the Clubs</strong>
        Ross BBA winter club fair. {MEET_THE_CLUBS.ourDay}.
      </p>
    </aside>
  );
}

const contact = board.find((person) => person.name === "Lindsey Ye")!;

/* Five dates strung on a ribbon that climbs to the first project. `drops` is
   how far each one hangs below the top. */
const strands = ["#d2a54b", "#67b8b3", "#b0d9cf", "#0a3658"];
const drops = [156, 128, 90, 46, 0];
const climb = drops
  .map((drop, i) => {
    const x = 100 + i * 200, y = drop + 78;
    return i ? `C${x - 100} ${drops[i - 1] + 78} ${x - 100} ${y} ${x} ${y}` : `M${x} ${y}`;
  })
  .join("");

/** Gone once rush is over. */
export function RecruitingTimeline() {
  const now = useClock(MEET_THE_CLUBS.over, RUSH.over);
  if (now >= RUSH.over) return null;
  return (
    <section className="rush" aria-labelledby="rush-h">
      <h2 id="rush-h">Recruiting timeline</h2>
      <div className="rush-path">
        <svg className="rush-ribbon" viewBox="0 0 1000 312" preserveAspectRatio="none" aria-hidden="true">
          {strands.map((tone, i) => (
            <path key={tone} d={climb} stroke={tone} transform={`translate(0 ${i * 9 - 13.5})`} />
          ))}
        </svg>
        <ol>
          {recruitingSteps.map(([step, when, note], i) => (
            <li key={step} data-open={when.includes("TBD")} style={{ "--drop": `${drops[i]}px` } as CSSProperties}>
              <h3>{step}</h3>
              <p className="rush-when">{when}</p>
              {/* The fair's note is about which day to come. */}
              {note && now < MEET_THE_CLUBS.over && <p>{note}</p>}
            </li>
          ))}
        </ol>
      </div>
      <div className="rush-contact">
        <p>
          For recruiting questions, reach out to {contact.name}, {contact.role}.
        </p>
        <a href={`mailto:${RECRUITING_EMAIL}`}>
          <Mail aria-hidden="true" /> <EmailText of={RECRUITING_EMAIL} />
        </a>
      </div>
    </section>
  );
}
