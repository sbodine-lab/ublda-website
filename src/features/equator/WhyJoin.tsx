import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import "./whyJoin.css";

/* The club as a ribbon with a colour for each reason to join. It runs from
   January 2026 to today, then each colour splits off toward its reason. Every
   reason can be read at once. The one being read, or pointed at, has "You" at
   its end and its own people on top. */

const tones = ["#d2a54b", "#67b8b3", "#f0dcb1", "#b0d9cf", "#faf9f6"];

/* Real groups from our own photos, standing on the ribbon in front of the
   mark's colours. */
function Group({ id, width, height, you }: { id: string; width: number; height: number; you?: boolean }) {
  return (
    <span className={`why-group why-group-${id}`}>
      {["#67b8b3", "#d2a54b", "#b0d9cf"].map((tone, i) => (
        <span className="why-arch" key={tone} style={{ background: tone, "--i": i } as CSSProperties} />
      ))}
      <img src={photo(id)} alt="" width={width} height={height} loading="lazy" decoding="async" />
      {you && (
        <svg className="why-you" viewBox="0 0 100 300" aria-hidden="true">
          <circle cx="50" cy="32" r="25" />
          <path d="M8 304V118a42 42 0 0 1 84 0V304" />
        </svg>
      )}
    </span>
  );
}
const photo = (id: string) => `/team/moments/why-${id}.webp`;

/* The consulting team, each in an arch of their own. */
const Team = () => (
  <span className="why-group why-group-team">
    {["team-back", "team-front"].map((row) => (
      <img key={row} src={photo(row)} alt="" width={1500} height={755} loading="lazy" decoding="async" />
    ))}
  </span>
);

const paths: { title: string; text: string; alt: string; art: ReactNode }[] = [
  {
    title: "Join a fun community",
    text: "Get to know students who care about this as much as you do.",
    alt: "Six UBLDA board members with their arms around each other and an empty place beside them for you",
    art: <Group id="board" width={1500} height={1060} you />,
  },
  {
    title: "Make an impact",
    text: "There is plenty left to shape. Help pick our next speaker or bring an idea of your own.",
    alt: "Guest speakers and UBLDA members together after the December panel",
    art: <Group id="speakers" width={1212} height={668} />,
  },
  {
    title: "Build your resume",
    text: "Work for a real client. Arc Thrift Stores was our first and you could work for the next.",
    alt: "The seven analysts on UBLDA’s consulting team",
    art: <Team />,
  },
  {
    title: "Find great opportunities",
    text: "We find new programs every week, from paid internships to startup accelerators.",
    alt: "The two figures of the UBLDA mark joining arms",
    art: (
      <span className="why-pair">
        <svg viewBox="256 236 498 500" aria-hidden="true"><image href="/logo-symbol.svg" width="1000" height="1000" /></svg>
      </span>
    ),
  },
  {
    title: "Improve people’s lives",
    text: "Our first client employs hundreds of people with disabilities. Help more companies do the same.",
    alt: "UBLDA members after Lloyd Lewis, CEO of Arc Thrift Stores, spoke with us",
    art: <Group id="client" width={1500} height={362} />,
  },
];

/** Trunk and branch for each colour, from where the rows sit on the page. */
function route(i: number, width: number, deck: number, y: number, end: number, compact: boolean) {
  if (compact) {
    // Along under the people, down the left edge, then off to each row.
    const w = 6, k = paths.length - 1 - i;
    const top = deck + w / 2 + k * w, x = 10 + w / 2 + k * w;
    const turn = 14 + i * w;
    return {
      trunk: `M${width} ${top}H${x + turn}Q${x} ${top} ${x} ${top + turn}V${deck + 60}`,
      branch: `M${x} ${deck + 60}V${y - 16}Q${x} ${y} ${x + 16} ${y}H${end}`,
    };
  }
  const w = 14, line = deck + w / 2 + i * w, split = width * 0.5;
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
  // Someone who points at a reason keeps it. Until then it follows the page.
  const held = useRef(false);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const hold = (i: number) => {
    held.current = true;
    setPicked(i);
  };

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setSeen(true);
      io.disconnect();
    }, { threshold: 0.25 });
    io.observe(stage.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (still) return;
    const rows = [...stage.current!.querySelectorAll("li")];
    let timer = 0;
    // The row a little below the middle of the screen, once the page slows down.
    const line = new IntersectionObserver((entries) => {
      const on = entries.find((e) => e.isIntersecting);
      if (!on || held.current) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => { if (!held.current) setPicked(rows.indexOf(on.target as HTMLLIElement)); }, 220);
    }, { rootMargin: "-60% 0px -40% 0px" });
    rows.forEach((row) => line.observe(row));
    return () => { clearTimeout(timer); line.disconnect(); };
  }, [still]);

  useLayoutEffect(() => {
    const root = stage.current!;
    const rows = [...root.querySelectorAll<HTMLElement>("button")];
    const draw = () => {
      const box = root.getBoundingClientRect();
      const people = root.querySelector(".why-people")!.getBoundingClientRect();
      const compact = getComputedStyle(root).getPropertyValue("--compact").trim() === "1";
      const boxes = rows.map((row) => row.getBoundingClientRect());
      boxes.forEach((r, i) => {
        const { trunk, branch } = route(i, box.width, people.bottom - box.top, r.top + r.height / 2 - box.top, r.left - box.left - (compact ? 34 : 56), compact);
        const strand = root.querySelectorAll(".why-ribbon g")[i];
        strand.children[0].setAttribute("d", trunk);
        strand.children[1].setAttribute("d", branch);
        strand.children[2].setAttribute("d", branch);
        if (i === picked) you.current!.style.offsetPath = `path("${branch}")`;
      });
    };
    // Watching draws it once before it shows.
    const watch = new ResizeObserver(draw);
    [root, ...root.querySelectorAll(".why-paths li")].forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, [picked]);

  return (
    <section className={`why-join${seen || still ? " is-seen" : ""}`} id="why-join" aria-labelledby="why-join-title">
      <div className="why-head">
        <h2 id="why-join-title">Why join UBLDA?</h2>
        <p>Ross BBAs had no club for disability in business until us. Join a growing team and shape where it goes.</p>
      </div>
      <div className="why-stage" ref={stage}>
        <div className="why-people" role="img" aria-label={paths[picked].alt}>
          {paths.map(({ title, art }, i) => (
            <div className={i === picked ? "why-crowd is-on" : "why-crowd"} key={title}>{art}</div>
          ))}
        </div>
        <svg className="why-ribbon" aria-hidden="true">
          {tones.map((tone, i) => (
            <g key={tone} stroke={tone} className={i === picked ? "is-picked" : undefined}>
              <path className="why-trunk" pathLength="1" />
              <path className="why-maybe" />
              <path className="why-chosen" />
            </g>
          ))}
        </svg>
        <span className="why-marker" key={picked} ref={you} aria-hidden="true" style={{ background: tones[picked] }}>You</span>
        <p className="why-dates"><span>January 2026</span><span>Today</span></p>
        <div className="why-paths">
          <h3 className="why-ask">What would you join for?</h3>
          <ul>
            {paths.map(({ title, text }, i) => (
              <li key={title} onPointerMove={(e) => { if (e.pointerType === "mouse" && i !== picked) hold(i); }}>
                <button type="button" aria-pressed={i === picked} onClick={() => hold(i)}>{title}</button>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="why-act">
        <Link className="club-btn" to="/join">Join UBLDA</Link>
      </div>
    </section>
  );
}
