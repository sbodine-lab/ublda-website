import { useEffect, useRef } from "react";
import { useMotionPaused } from "./motionPreference";
import "./careerBoard.css";

/* A split-flap board, like a station's, in the colours of the mark. It turns
   through what the opportunities and disability resources pages hold. Rows are
   twelve letters wide and the spare flaps at the end show colour. */
const WIDTH = 12;
const boards = [
  ["Internships", "Scholarships", "Mentors", "Conferences", "Support"],
  ["Fellowships", "Grants", "Career fairs", "Startups", "Resources"],
  ["First jobs", "Funding", "Hackathons", "Contests", "Classes"],
];
const tones = ["teal", "gold", "mint", "navy", "olive"];

type Flap = { letter: string; tone: string };
const flapsOf = (board: string[]): Flap[] =>
  board.flatMap((word, row) =>
    Array.from({ length: WIDTH }, (_, col) =>
      col <= word.length
        ? { letter: word[col]?.trim().toUpperCase() ?? "", tone: tones[row] }
        : { letter: "", tone: tones[(row + col * 2) % tones.length] },
    ),
  );
const first = flapsOf(boards[0]);

const paint = (half: Element, { letter, tone }: Flap) => {
  half.setAttribute("data-letter", letter);
  half.setAttribute("data-flap", tone);
};

/* One turn: the old top falls to the middle, then the new bottom lands. */
async function turn(cell: Element, from: Flap, to: Flap, time: number) {
  const [top, bottom, falling, landing] = cell.children;
  paint(falling, from);
  paint(landing, to);
  falling.classList.add("turning");
  paint(top, to);
  await falling.animate([{ transform: "rotateX(0)" }, { transform: "rotateX(-90deg)" }], { duration: time, easing: "ease-in" }).finished;
  falling.classList.remove("turning");
  landing.classList.add("turning");
  await landing.animate([{ transform: "rotateX(90deg)" }, { transform: "rotateX(0)" }], { duration: time, easing: "ease-out" }).finished;
  paint(bottom, to);
  landing.classList.remove("turning");
}

export function CareerBoard() {
  const root = useRef<HTMLSpanElement>(null);
  const paused = useMotionPaused();

  useEffect(() => {
    const board = root.current;
    if (!board || paused) return;
    const cells = [...board.children];
    let showing = first;
    let next = 1;
    let busy = false;
    let seen = false;
    let stopped = false;
    let timer = 0;
    const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

    const advance = async () => {
      if (busy || stopped) return;
      busy = true;
      clearTimeout(timer);
      const from = showing;
      const to = flapsOf(boards[next]);
      await Promise.all(
        cells.map(async (cell, i) => {
          const row = Math.floor(i / WIDTH);
          const col = i % WIDTH;
          await wait(row * 110 + col * 45);
          // Each flap passes through one or two plain colours on its way.
          let last = from[i];
          for (let n = 0; n < 1 + ((row + col) % 2) && !stopped; n++) {
            const blank = { letter: "", tone: tones[(row + col + n + next) % tones.length] };
            await turn(cell, last, blank, 95);
            last = blank;
          }
          if (!stopped) await turn(cell, last, to[i], 130);
        }),
      ).catch(() => {});
      showing = to;
      next = (next + 1) % boards.length;
      busy = false;
      schedule(5200);
    };
    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (seen && !stopped) timer = window.setTimeout(() => (document.hidden ? schedule(1000) : void advance()), ms);
    };
    const watch = new IntersectionObserver(
      (entries) => {
        seen = entries.at(-1)!.isIntersecting;
        if (seen) schedule(1400);
        else clearTimeout(timer);
      },
      { threshold: 0.5 },
    );
    watch.observe(board);
    return () => {
      stopped = true;
      clearTimeout(timer);
      watch.disconnect();
      // Rest on the first board, whole.
      cells.forEach((cell, i) => {
        for (const half of cell.children) {
          half.getAnimations().forEach((a) => a.cancel());
          half.classList.remove("turning");
          paint(half, first[i]);
        }
      });
    };
  }, [paused]);

  return (
    <span
      ref={root}
      className="work-photo career-board"
      role="img"
      aria-label="A station flip board that lists internships, scholarships, mentors, conferences and support"
    >
      {first.map(({ letter, tone }, i) => (
        <span className="flap" key={i}>
          {["top", "bottom", "top fold", "bottom fold"].map((half) => (
            <span key={half} className={"half " + half} data-letter={letter} data-flap={tone} />
          ))}
        </span>
      ))}
    </span>
  );
}
