import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { EmailList } from "./EmailList";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./speakerCollage.css";
import "./whyJoin.css";

/* The club as a ribbon in the mark's four colours. It runs from January 2026
   to today, then each colour splits off toward something a member could help
   build. Picking one sends "You" along it and changes who stands on top. */

const tones = ["#d2a54b", "#67b8b3", "#b0d9cf", "#faf9f6"];

function Person({ src, tone, i }: { src: string; tone: string; i: number }) {
  return (
    <span className="cutout why-person" style={{ "--tone": tone, "--i": i } as CSSProperties}>
      <span className="cutout-shape" />
      <span className="cutout-person"><img src={src} alt="" width="560" height={src.startsWith("/team") ? 560 : 700} loading="lazy" /></span>
    </span>
  );
}
const speaker = (id: string) => `/guests/${id}-cut-900.webp`;
const member = (id: string) => `/team/${id}-cut.webp`;
const board = ["samantha-naber", "sam-bodine", "lindsey-ye"].map(member);
const speakers = ["bernstein", "lewis", "joshi", "page"].map(speaker);
const consultants = ["alex-cohen", "paige-oneill", "colin-park", "lena-sbaschnig"].map(member);
const crowd = (sources: string[], colours: string[]) =>
  sources.map((src, i) => <Person key={src} src={src} tone={colours[i % colours.length]} i={i} />);

const paths: { title: string; text: string; alt: string; art: ReactNode }[] = [
  {
    title: "Lead something new",
    text: "There is plenty left to shape. Bring an idea and help us run it.",
    alt: "Members of the UBLDA board with an empty place beside them for you",
    art: (
      <>
        {crowd(board, ["#67b8b3", "#d2a54b", "#b0d9cf"])}
        <span className="cutout why-person why-you" style={{ "--i": 3 } as CSSProperties}>
          <svg viewBox="170 183 138 207" aria-hidden="true">
            <circle cx="238" cy="213" r="25.5" />
            <path d="M190 392V300a48 48 0 0 1 96 0V392" />
          </svg>
        </span>
      </>
    ),
  },
  {
    title: "Bring in speakers",
    text: "Seven people spoke with us in 2026. Help pick who comes next.",
    alt: "Four of our guest speakers",
    art: crowd(speakers, ["#67b8b3", "#d2a54b", "#b0d9cf", "#8d8839"]),
  },
  {
    title: "Work for a real client",
    text: "Our undergraduates took on a question from Arc Thrift Stores. You could work on the next one.",
    alt: "Four members of our consulting team",
    art: crowd(consultants, ["#b0d9cf", "#67b8b3", "#8d8839", "#d2a54b"]),
  },
  {
    title: "Meet Ross MBA students",
    text: "We can introduce you through BLDA, the MBA club.",
    alt: "The two figures of the UBLDA mark joining arms",
    art: (
      <span className="why-pair">
        <svg viewBox="256 236 498 500" aria-hidden="true"><image href="/logo-mark.svg" width="1000" height="1000" /></svg>
      </span>
    ),
  },
];

/** Trunk and branch for each colour, from where the rows sit on the page. */
function route(i: number, width: number, deck: number, y: number, end: number, compact: boolean) {
  if (compact) {
    // Along under the people, down the left edge, then off to each row.
    const w = 7, k = paths.length - 1 - i;
    const top = deck + w / 2 + k * w, x = 10 + w / 2 + k * w;
    const turn = 14 + i * w;
    return {
      trunk: `M${width} ${top}H${x + turn}Q${x} ${top} ${x} ${top + turn}V${deck + 60}`,
      branch: `M${x} ${deck + 60}V${y - 16}Q${x} ${y} ${x + 16} ${y}H${end}`,
    };
  }
  const w = 17, line = deck + w / 2 + i * w, split = width * 0.5;
  const mid = (split + end) / 2;
  return {
    trunk: `M0 ${line}H${split}`,
    branch: `M${split} ${line}C${mid} ${line} ${mid} ${y} ${end} ${y}`,
  };
}

export function WhyJoin() {
  const stage = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLSpanElement>(null);
  const [picked, setPicked] = useState(0);
  const [seen, setSeen] = useState(false);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      // Everyone is ready before their turn to stand up.
      [...speakers, ...consultants].forEach((src) => { new Image().src = src; });
      io.disconnect();
    }, { threshold: 0.25 });
    io.observe(stage.current!);
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    const root = stage.current!;
    const rows = [...root.querySelectorAll<HTMLElement>("button")];
    const draw = () => {
      const box = root.getBoundingClientRect();
      const people = root.querySelector(".why-people")!.getBoundingClientRect();
      const compact = getComputedStyle(root).getPropertyValue("--compact").trim() === "1";
      rows.forEach((row, i) => {
        const r = row.getBoundingClientRect();
        const { trunk, branch } = route(i, box.width, people.bottom - box.top, r.top + r.height / 2 - box.top, r.left - box.left - (compact ? 34 : 56), compact);
        const strand = root.querySelectorAll(".why-ribbon g")[i];
        strand.children[0].setAttribute("d", trunk);
        strand.children[1].setAttribute("d", branch);
        strand.children[2].setAttribute("d", branch);
        if (i === picked) you.current!.style.offsetPath = `path("${branch}")`;
      });
    };
    draw();
    const watch = new ResizeObserver(draw);
    [root, ...root.querySelectorAll(".why-paths li")].forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [picked]);

  useEffect(() => {
    if (still || !seen) return;
    const ride = you.current?.animate(
      [{ offsetDistance: "0%" }, { offsetDistance: "100%" }],
      { duration: 900, easing: "cubic-bezier(.5,0,.15,1)" },
    );
    return () => ride?.cancel();
  }, [picked, seen, still]);

  return (
    <section className={`why-join${seen || still ? " is-seen" : ""}`} id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>Ross BBAs had no club for disability in business until us. Join a growing team and shape where it goes.</p>
      </div>
      <div className="why-stage" ref={stage}>
        <div className="why-people" role="img" aria-label={paths[picked].alt}>
          <div className="why-crowd" key={picked}>{paths[picked].art}</div>
        </div>
        <svg className="why-ribbon" aria-hidden="true">
          {tones.map((tone, i) => (
            <g key={tone} stroke={tone} className={i === picked ? "is-picked" : undefined}>
              <path className="why-trunk" pathLength="1" />
              <path className="why-maybe" />
              <path className="why-chosen" pathLength="1" />
            </g>
          ))}
        </svg>
        <span className="why-marker" ref={you} aria-hidden="true" style={{ background: tones[picked] }}>You</span>
        <p className="why-dates"><span>January 2026</span><span>Today</span></p>
        <div className="why-paths">
          <h3 className="why-ask">What would you help build?</h3>
          <ul>
            {paths.map(({ title, text }, i) => (
              <li key={title} className={i === picked ? "is-picked" : undefined}>
                <button type="button" aria-expanded={i === picked} aria-controls={`why-${i}`} onClick={() => setPicked(i)}>{title}</button>
                <div className="why-text" id={`why-${i}`}><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="why-act">
        <Link className="why-go" to="/join">Join UBLDA</Link>
        <EmailList title="Just want our emails?" />
      </div>
    </section>
  );
}
