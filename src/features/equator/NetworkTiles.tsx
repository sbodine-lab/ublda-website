import { useEffect, useRef } from "react";
import { useMotionPaused } from "./motionPreference";
import "./networkTiles.css";

/* The two people in the UBLDA mark, one to a block, reaching for a hand across
   the seam. One column moves at a time, so everyone keeps meeting someone new.
   Each column is [block, person], and the odd columns face left. */
const columns = [
  [["teal", "navy"], ["mint", "olive"], ["navy", "gold"], ["gold", "navy"]],
  [["gold", "white"], ["navy", "teal"], ["mint", "navy"], ["olive", "white"]],
  [["mint", "navy"], ["olive", "white"], ["gold", "navy"], ["teal", "white"]],
  [["navy", "gold"], ["teal", "navy"], ["white", "olive"], ["navy", "mint"]],
];
const order = [1, 2, 0, 3];
const STEPS = 4;
const at = (step: number) => `translateY(${(-step * 100) / (STEPS + 2)}%)`;

export function NetworkTiles() {
  const root = useRef<HTMLSpanElement>(null);
  const paused = useMotionPaused();

  useEffect(() => {
    const board = root.current;
    if (!board || paused) return;
    const strips = [...board.children] as HTMLElement[];
    const steps = strips.map(() => 0);
    let turn = 0;
    let timer = 0;
    const move = () => {
      if (document.hidden) return;
      const c = order[turn++ % order.length];
      const from = steps[c];
      steps[c] = (from + 1) % STEPS;
      strips[c].style.transform = at(steps[c]);
      strips[c].animate([{ transform: at(from) }, { transform: at(from + 1) }], {
        duration: 900,
        easing: "cubic-bezier(.7,0,.2,1)",
      });
    };
    const watch = new IntersectionObserver(
      (seen) => {
        clearInterval(timer);
        if (seen.at(-1)!.isIntersecting) timer = window.setInterval(move, 2200);
      },
      { threshold: 0.5 },
    );
    watch.observe(board);
    return () => {
      clearInterval(timer);
      watch.disconnect();
      for (const strip of strips) {
        strip.getAnimations().forEach((a) => a.cancel());
        strip.style.transform = "";
      }
    };
  }, [paused]);

  return (
    <span ref={root} className="work-photo network-tiles" aria-hidden="true">
      {columns.map((tiles, c) => (
        <span className="network-strip" key={c}>
          {[...tiles, tiles[0], tiles[1]].map(([block, person], i) => (
            <svg
              key={i}
              viewBox="170 183 138 207"
              preserveAspectRatio="xMaxYMid slice"
              data-block={block}
              data-person={person}
            >
              <circle cx="238" cy="213" r="25.5" />
              <path d="M309 223C311 250 285 268 260 285 228 310 212 350 206 390Q203 396 199 389C186 362 177 335 178 305 179 268 196 254 226 251 246 249 262 248 276 243 290 238 299 231 309 223Z" />
            </svg>
          ))}
        </span>
      ))}
    </span>
  );
}
