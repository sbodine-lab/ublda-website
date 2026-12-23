import { useEffect, useRef, type CSSProperties } from "react";
import { Check } from "lucide-react";
import { initials as initialsOf, type Values } from "../../lib/siteForms";
import type { CardGradient } from "./cardGradient";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./memberCard.css";

/** Colours from the ground outward. The membership card is white and the
    consulting card is black. */
const looks = {
  membership: {
    ground: "#ffffff",
    tones: [
      ["#f0dcb1", "#d2a54b", "#67b8b3", "#0a3658"],
      ["#b0d9cf", "#b0d9cf", "#67b8b3", "#0a3658"],
      ["#b0d9cf", "#67b8b3", "#0a3658", "#0a3658"],
      ["#b0d9cf", "#67b8b3", "#f0dcb1", "#d2a54b"],
    ],
  },
  consulting: {
    ground: "#0c1014",
    tones: [
      ["#1a5651", "#67b8b3", "#f0dcb1", "#d2a54b"],
      ["#0a3658", "#67b8b3", "#b0d9cf", "#faf9f6"],
      ["#6b4a12", "#d2a54b", "#d2a54b", "#f0dcb1"],
      ["#0a3658", "#67b8b3", "#d2a54b", "#d2a54b"],
    ],
  },
};
const years = ["First-year", "Sophomore", "Junior", "Senior"];
const pick = (text: string) => [...text].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4;

/** A picture of the answers so far. Initials pick a member's colours and the
    year picks a consultant's. */
export function MemberCard({ id, values, done }: { id: "membership" | "consulting"; values: Values; done: boolean }) {
  const name = (values.name ?? "").trim();
  const uniqname = (values.uniqname ?? "").trim().toLowerCase().replace(/@.*$/, "");
  const major = (values.major ?? "").trim();
  const initials = initialsOf(name);
  const consulting = id === "consulting";
  const lines = consulting ? [[values.year, "Year"], [major, "Major"]] : [[uniqname && `${uniqname}@umich.edu`, "uniqname@umich.edu"]];
  const { ground, tones } = looks[id];
  const tone = consulting ? Math.max(0, years.indexOf(values.year ?? "")) : initials ? pick(initials) : 1;
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const art = useRef<HTMLDivElement>(null);
  const drawn = useRef<CardGradient>(null);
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
  }, [ground, tones]);
  useEffect(() => {
    now.current.still = still;
    drawn.current?.setStill(still);
  }, [still]);
  useEffect(() => {
    if (now.current.tone === tone) return;
    now.current.tone = tone;
    drawn.current?.recolor(tones[tone]);
  }, [tone, tones]);

  return (
    <div className="mcard" data-card={id} data-done={done}>
      <div className="mcard-art" ref={art} style={Object.fromEntries(tones[tone].map((color, i) => [`--c${i}`, color])) as CSSProperties} />
      <div className="mcard-top">
        <img src={consulting ? "/logo-symbol-dark.svg" : "/logo-symbol.svg"} alt="" />
        <span>UBLDA{consulting && <><br />Consulting</>}</span>
      </div>
      <div className="mcard-words">
        <strong data-empty={!name} data-long={name.split(/[\s-]+/).some((word) => word.length > 11)}>{name || "Your name"}</strong>
        {lines.map(([value, empty]) => <span key={empty} data-empty={!value}>{value || empty}</span>)}
      </div>
      <i className="mcard-check">
        <Check />
      </i>
    </div>
  );
}
