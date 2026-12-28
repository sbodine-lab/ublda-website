import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Download } from "lucide-react";
import { nameWords, type Values } from "../../lib/siteForms";
import type { CardGradient } from "./cardGradient";
import { isLong, memberLook, studies } from "./cardLooks";
import { Extra } from "../../components/Extra";
import { MemberCard } from "./MemberCard";
import "./welcome.css";

/* Someone just joined. One half of the UBLDA mark waits in a
   crowd of the same figures, the new person drops in beside them, and together
   they complete the mark. Then the crowd jumps, from the middle outward.
   Their card stays beside them to save and share. */
const GROUND = 330;
const tones = ["#d2a54b", "#67b8b3", "#8d8839", "#0a3658"];
const bands = ["#d2a54b", "#67b8b3", "#b0d9cf", "#faf9f6"];
const PAIR = 252;
// Two people to a pair, reaching for each other, on both sides of the mark. They
// reach the edges of the widest screens, and the mark stands left of the middle.
const crowd = [-1, 1].flatMap((side) =>
  Array.from({ length: side < 0 ? 6 : 11 }, (_, n) => n).flatMap((n) =>
    [0, 1].map((half) => {
      const left = side < 0 ? 452 - PAIR * (n + 1) : 748 + PAIR * n;
      const steps = n * 2 + (side < 0 ? 1 - half : half) + 1;
      return { x: left + (half ? PAIR : 0), flip: half ? -1 : 1, steps, tone: tones[(n * 2 + half * 3 + (side < 0 ? 1 : 0)) % 4] };
    }),
  ),
);
const month = new Intl.DateTimeFormat("en-US", { timeZone: "America/Detroit", month: "long", year: "numeric" });
const picture = () => import("./cardPicture");
const Part = ({ n }: { n: number }) => <use href={`/logo-mark.svg#p${n}`} />;

export function Welcome({ values, note, children }: { values: Values; note: string; children?: ReactNode }) {
  const name = (values.name ?? "").trim();
  const about = studies(values).join(", ");
  const [since] = useState(() => `Member since ${month.format(new Date())}`);
  const gradient = useRef<CardGradient>(null);
  const saving = useRef(false);
  const [problem, setProblem] = useState("");
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    const { offsetHeight } = card.current!;
    // Phones only open the share sheet soon after the tap.
    picture().catch(() => {});
    card.current?.scrollIntoView({ block: offsetHeight > innerHeight - 120 ? "start" : "nearest" });
  }, []);

  async function save() {
    if (saving.current) return;
    saving.current = true;
    setProblem("");
    try {
      const { cardPicture, keep } = await picture();
      await keep(await cardPicture({ name, since, long: isLong(name), studies: about, look: memberLook(values), gradient: gradient.current }));
    } catch {
      setProblem("That didn’t save. Please try again.");
    } finally {
      saving.current = false;
    }
  }

  return (
    <div className="welcome" ref={card}>
      <div className="welcome-words">
        <p className="welcome-title" role="heading" aria-level={2} ref={title} tabIndex={-1}>
          Welcome, <strong translate="no">{nameWords(name)[0]}</strong>
        </p>
        <p>{note}</p>
        <button type="button" className="welcome-save" onClick={save}>
          <Download aria-hidden="true" /> Save your card
        </button>
        <p role="status">{problem}</p>
        {children}
      </div>
      <div className="welcome-card" role="img" aria-label={`Your membership card. ${name}. ${about}. ${since}.`}>
        <Extra><MemberCard id="membership" values={values} since={since} gradient={gradient} /></Extra>
      </div>
      <div className="welcome-scene" aria-hidden="true">
        <svg viewBox="-600 0 2400 380">
          {crowd.map(({ x, flip, steps, tone }) => (
            <g key={x + "," + flip} transform={`translate(${x} ${GROUND - 190})`}>
              <g className="welcome-one" style={{ "--d": steps } as CSSProperties}>
                <g transform={`scale(${flip * 0.9} .9) translate(-170 -180)`} fill={tone}>
                  <circle cx="238" cy="213" r="25.5" />
                  <path d="M309 223C311 250 285 268 260 285 228 310 212 350 206 390Q203 396 199 389C186 362 177 335 178 305 179 268 196 254 226 251 246 249 262 248 276 243 290 238 299 231 309 223Z" />
                </g>
              </g>
            </g>
          ))}
          <g transform={`translate(${600 - 500 * 0.56} ${GROUND - 716 * 0.56}) scale(.56)`}>
            <g className="welcome-jump">
              <g className="welcome-a">{[1, 8, 9, 10].map((n) => <Part key={n} n={n} />)}</g>
              <g className="welcome-friend"><Part n={3} /><Part n={6} /></g>
              <g className="welcome-you">
                <Part n={2} />
                <Part n={7} />
                <g transform="translate(604 206)">
                  <path d="M-62-40H62a40 40 0 0 1 0 80H18L0 60-18 40H-62a40 40 0 0 1 0-80Z" fill="#0a3658" />
                  <text textAnchor="middle" y="13" fill="#fff">You</text>
                </g>
              </g>
              <g className="welcome-over">{[4, 5, 11].map((n) => <Part key={n} n={n} />)}</g>
            </g>
          </g>
          {bands.map((tone, i) => (
            <rect key={tone} className="welcome-band" style={{ "--d": i } as CSSProperties} x="-1800" y={GROUND + i * 12.5} width="5600" height="13" fill={tone} />
          ))}
        </svg>
      </div>
    </div>
  );
}
