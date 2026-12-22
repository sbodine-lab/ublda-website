/* eslint-disable react-refresh/only-export-components */
import type { CSSProperties, ReactNode, SVGProps } from "react";

/* Shared shapes for the speaker drawings. Every scene is drawn on an 800 by 800
   board and may run past its edges, because the frame around it crops. */
export type SceneProps = { on: boolean; pick: number };

export const C = {
  navy: "#0a3658", deep: "#06233b", teal: "#67b8b3", mint: "#b0d9cf", gold: "#d2a54b",
  sand: "#ead69f", olive: "#8d8839", paper: "#faf9f6", pine: "#1a5651",
} as const;

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Starts a part of the drawing a little later than the scene. */
export const wait = (seconds: number) => ({ "--d": seconds + "s" }) as CSSProperties;

type G = { x?: number; y?: number; s?: number; children: ReactNode; className?: string; d?: number };
/** Places its children, then animates them in: pop, rise, drop, left, right, fade. */
export function At({ x = 0, y = 0, s = 1, className, d = 0, children }: G) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {className ? <g className={className} style={wait(d)}>{children}</g> : children}
    </g>
  );
}

/** A line that draws itself. */
export function Trace({ d = 0, ...rest }: Omit<SVGProps<SVGPathElement>, "d"> & { d?: number; path: string }) {
  const { path, ...props } = rest;
  return <path d={path} pathLength={1} fill="none" strokeLinecap="round" className="trace" style={wait(d)} {...props} />;
}

export function Person({ fill = C.navy, head = fill, h = 150 }: { fill?: string; head?: string; h?: number }) {
  return (
    <>
      <circle cy={-h - 34} r="30" fill={head} />
      <path d={`M-46 0V${-h + 46}a46 46 0 0 1 92 0V0z`} fill={fill} />
    </>
  );
}

export function Chair({ fill = C.navy, wheel = C.navy }: { fill?: string; wheel?: string }) {
  return (
    <>
      <circle cx="-4" cy="-150" r="25" fill={fill} />
      <path d="M-28-116h40a10 10 0 0 1 10 10v36h42a10 10 0 0 1 10 10v44h20v16H56v-46H-8a20 20 0 0 1-20-20z" fill={fill} />
      <path d="M-46-112v66" stroke={wheel} strokeWidth="9" strokeLinecap="round" />
      <circle cx="-8" cy="-38" r="38" fill="none" stroke={wheel} strokeWidth="9" />
      <circle cx="-8" cy="-38" r="7" fill={wheel} />
      <circle cx="68" cy="-9" r="9" fill={wheel} />
    </>
  );
}

export function Tree({ fill = C.pine, trunk = C.navy, h = 120 }: { fill?: string; trunk?: string; h?: number }) {
  return (
    <>
      <rect x="-6" y={-h} width="12" height={h} fill={trunk} />
      <ellipse cy={-h - 22} rx="48" ry="62" fill={fill} />
    </>
  );
}

export function House({ wall = C.paper, roof = C.navy, door = C.gold, pane = C.teal }: { wall?: string; roof?: string; door?: string; pane?: string }) {
  return (
    <>
      <path d="M-70 0v-96L0-160 70-96V0z" fill={wall} />
      <path d="M-86-90 0-170 86-90l-12 13L0-146-74-77z" fill={roof} />
      <path d="M-18 0v-44a18 18 0 0 1 36 0V0z" fill={door} />
      <rect x="-52" y="-78" width="24" height="26" fill={pane} />
      <rect x="28" y="-78" width="24" height="26" fill={pane} />
    </>
  );
}

/** Flat ground that runs off both sides of the frame. */
export const Ground = ({ y, fill }: { y: number; fill: string }) => <rect x="-1600" y={y} width="4000" height="1200" fill={fill} />;
