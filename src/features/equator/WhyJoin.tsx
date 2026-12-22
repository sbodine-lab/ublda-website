import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { EmailList } from "./EmailList";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./whyJoin.css";

/* The club as a ribbon in the mark's four colours. It runs from January 2026
   to today, then each colour splits off toward something a member could help
   build. Picking one sends "You" along it and changes who stands on top. */

const tones = ["#d2a54b", "#67b8b3", "#b0d9cf", "#faf9f6"];

/* Real groups from our own photos, standing on the ribbon in front of the
   mark's colours. */
function Group({ id, width, height, you }: { id: string; width: number; height: number; you?: boolean }) {
  return (
    <span className={`why-group why-group-${id}`}>
      {["#67b8b3", "#d2a54b", "#b0d9cf"].map((tone, i) => (
        <span className="why-arch" key={tone} style={{ background: tone, "--i": i } as CSSProperties} />
      ))}
      <img src={photo(id)} alt="" width={width} height={height} loading="lazy" style={{ "--i": 2 } as CSSProperties} />
      {you && (
        <svg className="why-you" viewBox="0 0 100 300" aria-hidden="true" style={{ "--i": 5 } as CSSProperties}>
          <circle cx="50" cy="32" r="25" />
          <path d="M8 304V118a42 42 0 0 1 84 0V304" />
        </svg>
      )}
    </span>
  );
}
const photo = (id: string) => `/team/moments/why-${id}.webp`;

const paths: { title: string; text: string; alt: string; art: ReactNode }[] = [
  {
    title: "Lead something new",
    text: "There is plenty left to shape. Bring an idea and help us run it.",
    alt: "Six UBLDA board members with their arms around each other and an empty place beside them for you",
    art: <Group id="board" width={1500} height={1060} you />,
  },
  {
    title: "Bring in speakers",
    text: "Seven people spoke with us in 2026. Help pick who comes next.",
    alt: "Guest speakers and UBLDA members together after the December panel",
    art: <Group id="speakers" width={1212} height={668} />,
  },
  {
    title: "Work for a real client",
    text: "Our undergraduates took on a question from Arc Thrift Stores. You could work on the next one.",
    alt: "UBLDA members after the talk with the CEO of Arc Thrift Stores that led to our first project",
    art: <Group id="client" width={1500} height={362} />,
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
      ["speakers", "client"].forEach((id) => { new Image().src = photo(id); });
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
        <EmailList title="Get our emails" />
      </div>
    </section>
  );
}
