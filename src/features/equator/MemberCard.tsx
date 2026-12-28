import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { Check } from "lucide-react";
import type { Values } from "../../lib/siteForms";
import { consultantLook, isLong, memberLook, studies } from "./cardLooks";
import { insist } from "../../lib/insist";
import type { CardGradient } from "./cardGradient";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./memberCard.css";

/** The consulting card is not on the site. It is kept for people who make the
    team, since the interest form only shows interest.

    A picture of the answers so far. A name starts a member's card, the year
    gives it a shape and the major its colours. A card with `since` belongs to a member, and
    `gradient` lets the page around it take a picture. */
type MemberCardProps = { id: "membership" | "consulting"; values: Values; done?: boolean; since?: string; gradient?: RefObject<CardGradient | null> };
export function MemberCard({ id, values, done = false, since, gradient }: MemberCardProps) {
  const name = (values.name ?? "").trim();
  const uniqname = (values.uniqname ?? "").trim().toLowerCase().replace(/@.*$/, "");
  const consulting = id === "consulting";
  const [year, major] = [values.year ?? "", (values.major ?? "").trim()];
  const look = consulting ? consultantLook(values) : memberLook(values);
  const drawing = JSON.stringify(look);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const art = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const own = useRef<CardGradient>(null);
  const drawn = gradient ?? own;
  const now = useRef({ drawing, still });

  useEffect(() => {
    let left = false;
    const stop = () => {
      left = true;
      drawn.current?.dispose();
      drawn.current = null;
    };
    const { drawing, still } = now.current;
    // Without WebGL the plain gradient underneath stays. It comes back if a
    // phone short of memory takes the drawing away.
    insist(() => import("./cardGradient"))
      .then(({ drawCard }) => (left ? null : drawCard(art.current!, words.current!, JSON.parse(drawing), still, stop)))
      .then((card) => {
        if (!card) return;
        if (left) return card.dispose();
        drawn.current = card;
        // Answers can change while the code arrives.
        if (now.current.still !== still) card.setStill(now.current.still);
        if (now.current.drawing !== drawing) card.change(JSON.parse(now.current.drawing));
      })
      .catch(() => {});
    return stop;
  }, [drawn]);
  useEffect(() => {
    now.current.still = still;
    drawn.current?.setStill(still);
  }, [still, drawn]);
  useEffect(() => {
    if (now.current.drawing === drawing) return;
    now.current.drawing = drawing;
    drawn.current?.change(JSON.parse(drawing));
  }, [drawing, drawn]);

  return (
    <div className="mcard" translate="no" data-card={id} data-done={done}>
      <div className="mcard-art" ref={art} style={{ ...Object.fromEntries(look.colors.map((color, i) => [`--c${i}`, color])), "--grown": look.grown } as CSSProperties} />
      <div className="mcard-top">
        <img src={consulting ? "/logo-symbol-dark.svg" : "/logo-symbol.svg"} alt="" />
        <span>UBLDA{consulting && <><br />Consulting</>}</span>
      </div>
      <div className="mcard-words" ref={words}>
        <strong data-empty={!name} data-long={isLong(name)}>{name || "Your name"}</strong>
        <span className="mcard-studies" data-empty={!studies(values).length}>
          {year && <i>{year}</i>}
          {major && <i>{year && ", "}{major}</i>}
          {!year && !major && "Year and major"}
        </span>
        {since ? <span>{since}</span> : !consulting && <span data-empty={!uniqname}>{uniqname || "uniqname"}@umich.edu</span>}
      </div>
      <i className="mcard-check">
        <Check />
      </i>
    </div>
  );
}
