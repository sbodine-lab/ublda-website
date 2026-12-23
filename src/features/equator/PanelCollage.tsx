import { useEffect, useRef, useState, type CSSProperties } from "react";
import type Art from "./panelCollage.json";
import { cutoutSet } from "./speakerProfiles";
import "./panelCollage.css";

/* The December panel in cut paper. Paper ripples out from the outlines of the
   five speakers, who step up in black and white and turn to color one by one.
   scripts/panel-collage.py draws the paper. */
const tones: Record<string, string> = {
  navy: "#0a3658", teal: "#67b8b3", mint: "#b0d9cf", gold: "#d2a54b", sand: "#ead69f", olive: "#8d8839", paper: "#fafafa",
};

function Paper({ box, bands, className }: { box: string; bands: string[][]; className?: string }) {
  return (
    <svg className={className} viewBox={box}>
      {bands.map(([tone, d], i) => (
        <g key={i} style={{ "--n": bands.length - i } as CSSProperties}>
          <path className="panel-edge" d={d} />
          <path d={d} fill={tones[tone]} />
        </g>
      ))}
    </svg>
  );
}

export function PanelCollage({ label }: { label: string }) {
  const holder = useRef<HTMLElement>(null);
  const [art, setArt] = useState<typeof Art>();
  const [seen, setSeen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Fetched a screen ahead, then played once most of it can be seen.
    const near = new IntersectionObserver((seen) => {
      if (!seen.at(-1)!.isIntersecting) return;
      near.disconnect();
      void import("./panelCollage.json").then((m) => setArt(m.default), () => {});
    }, { rootMargin: "100% 0px" });
    const here = new IntersectionObserver((seen) => {
      if (!seen.at(-1)!.isIntersecting) return;
      here.disconnect();
      setSeen(true);
    }, { threshold: 0.4 });
    near.observe(holder.current!); here.observe(holder.current!);
    return () => { near.disconnect(); here.disconnect(); };
  }, []);
  // Nobody steps up before their picture is there.
  useEffect(() => {
    if (art) void Promise.allSettled([...holder.current!.querySelectorAll("img")].map((img) => img.decode())).then(() => setReady(true));
  }, [art]);

  return (
    <figure className="panel-collage" ref={holder} role="img" aria-label={label} data-play={seen && ready}>
      {art && (
        <div className="panel-sheet">
          <Paper className="panel-wide" box={art.wide.box} bands={art.wide.paper} />
          <Paper className="panel-tall" box={art.tall.box} bands={art.tall.paper} />
          {art.people.map(({ id, cut, paper, wide, tall }, i) => (
            <span
              key={id}
              className="panel-person"
              style={{
                "--i": i, "--turn": art.people.filter((p) => p.wide[0] < wide[0]).length,
                "--x": wide[0], "--y": wide[1], "--w": wide[2], "--tall-x": tall[0], "--tall-y": tall[1], "--tall-w": tall[2],
              } as CSSProperties}
            >
              <Paper box="0 0 900 1125" bands={paper} />
              <img
                src={`/guests/${id}-cut-900.webp`} srcSet={cutoutSet(id)} sizes={`(max-width:640px) calc(${tall[2]} * (1vw - .4px)), calc(${wide[2]} * (1vw - .48px))`}
                alt="" width="900" height="1125" decoding="async" style={{ clipPath: cut }}
              />
            </span>
          ))}
        </div>
      )}
    </figure>
  );
}
