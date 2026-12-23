import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { Check } from "lucide-react";
import type { Values } from "../../lib/siteForms";
import { isLong, looks, memberTone, years } from "./cardLooks";
import type { CardGradient } from "./cardGradient";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./memberCard.css";

/** The consulting card is not on the site. It is kept for people who make the
    team, since the interest form only shows interest.

    A picture of the answers so far. Initials pick a member's colours and the
    year picks a consultant's. A card with `since` belongs to a member, and
    `gradient` lets the page around it take a picture. */
type MemberCardProps = { id: "membership" | "consulting"; values: Values; done?: boolean; since?: string; gradient?: RefObject<CardGradient | null> };
export function MemberCard({ id, values, done = false, since, gradient }: MemberCardProps) {
  const name = (values.name ?? "").trim();
  const uniqname = (values.uniqname ?? "").trim().toLowerCase().replace(/@.*$/, "");
  const major = (values.major ?? "").trim();
  const consulting = id === "consulting";
  const lines = consulting ? [[values.year, "Year"], [major, "Major"]] : since ? [[since, since]] : [[uniqname && `${uniqname}@umich.edu`, "uniqname@umich.edu"]];
  const { ground, tones } = looks[id];
  const tone = consulting ? Math.max(0, years.indexOf(values.year ?? "")) : memberTone(name);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const art = useRef<HTMLDivElement>(null);
  const own = useRef<CardGradient>(null);
  const drawn = gradient ?? own;
  const now = useRef({ tone, still });

  useEffect(() => {
    let left = false;
    const { tone, still } = now.current;
    // Without WebGL the plain gradient underneath stays.
    import("./cardGradient")
      .then(({ drawCard }) => (left ? null : drawCard(art.current!, ground, tones[tone], still)))
      .then((card) => {
        if (!card) return;
        if (left) return card.dispose();
        drawn.current = card;
        // Answers can change while the code arrives.
        if (now.current.still !== still) card.setStill(now.current.still);
        if (now.current.tone !== tone) card.recolor(tones[now.current.tone]);
      })
      .catch(() => {});
    return () => {
      left = true;
      drawn.current?.dispose();
      drawn.current = null;
    };
  }, [ground, tones, drawn]);
  useEffect(() => {
    now.current.still = still;
    drawn.current?.setStill(still);
  }, [still, drawn]);
  useEffect(() => {
    if (now.current.tone === tone) return;
    now.current.tone = tone;
    drawn.current?.recolor(tones[tone]);
  }, [tone, tones, drawn]);

  return (
    <div className="mcard" data-card={id} data-done={done}>
      <div className="mcard-art" ref={art} style={Object.fromEntries(tones[tone].map((color, i) => [`--c${i}`, color])) as CSSProperties} />
      <div className="mcard-top">
        <img src={consulting ? "/logo-symbol-dark.svg" : "/logo-symbol.svg"} alt="" />
        <span>UBLDA{consulting && <><br />Consulting</>}</span>
      </div>
      <div className="mcard-words">
        <strong data-empty={!name} data-long={isLong(name)}>{name || "Your name"}</strong>
        {lines.map(([value, empty]) => <span key={empty} data-empty={!value}>{value || empty}</span>)}
      </div>
      <i className="mcard-check">
        <Check />
      </i>
    </div>
  );
}
