/* eslint-disable react-refresh/only-export-components */
import { At, C, Person, Trace, range, wait, type SceneProps } from "./kit";

const stops: [x: number, y: number, name: string, dx: number, dy: number, anchor: "start" | "middle" | "end"][] = [
  [668, 640, "Mumbai", 0, 58, "middle"], [716, 470, "New Delhi", -34, 10, "end"], [420, 330, "New Jersey", 34, 14, "start"],
  [120, 390, "Illinois", 0, 58, "middle"], [300, 250, "Pennsylvania", 22, -24, "start"], [180, 190, "Ann Arbor", 0, -46, "middle"],
];
function Route() {
  return (
    <>
      {range(9).map((i) => <path key={i} d={`M-200 ${20 + i * 95}q600-60 1200 0`} stroke={C.teal} strokeWidth="3" fill="none" />)}
      {range(9).map((i) => <path key={i} d={`M${-20 + i * 105} -200q${(i - 4) * 14} 600 0 1200`} stroke={C.teal} strokeWidth="3" fill="none" />)}
      <Trace path="M668 640Q770 560 716 470" stroke={C.navy} strokeWidth="10" />
      <Trace path="M716 470C710 90 590 170 420 330" stroke={C.navy} strokeWidth="10" d={0.5} />
      <Trace path="M420 330Q270 480 120 390" stroke={C.navy} strokeWidth="10" d={1} />
      <Trace path="M120 390Q170 260 300 250" stroke={C.navy} strokeWidth="10" d={1.4} />
      <Trace path="M300 250Q250 150 180 190" stroke={C.navy} strokeWidth="10" d={1.7} />
      {stops.map(([x, y, name, dx, dy, anchor], i) => {
        const last = i === stops.length - 1;
        return (
          <At key={name} x={x} y={y} className="pop" d={0.1 + i * 0.35}>
            <circle r={last ? 30 : 19} fill={last ? C.gold : C.navy} />
            {last && <circle r="12" fill={C.navy} />}
            <text className="svg-label" fill={C.navy} x={dx} y={dy} textAnchor={anchor}>{name}</text>
          </At>
        );
      })}
    </>
  );
}

/* The same person, as eight different colleagues size them up. */
function Raters() {
  const sizes = [1.5, 0.7, 1.15, 0.5, 1.35, 0.85, 1.05, 0.6];
  return (
    <>
      <circle cx="400" cy="400" r="330" fill="none" stroke={C.navy} strokeWidth="4" strokeDasharray="3 16" strokeLinecap="round" />
      {sizes.map((s, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const [x, y] = [400 + Math.cos(a) * 316, 400 + Math.sin(a) * 316];
        const [nx, ny] = [400 + Math.cos(a) * 188, 400 + Math.sin(a) * 188];
        const w = 30 * s;
        return (
          <g key={i}>
            <path className="fade" style={wait(0.4 + i * 0.1)} fill={i % 2 ? C.sand : C.paper}
              d={`M${x} ${y}L${nx - Math.sin(a) * w * 1.7} ${ny + Math.cos(a) * w * 1.7}L${nx + Math.sin(a) * w * 1.7} ${ny - Math.cos(a) * w * 1.7}z`} />
            <circle cx={nx} cy={ny} r={w} fill={C.teal} className="pop" style={wait(0.5 + i * 0.1)} />
            <circle cx={x} cy={y} r="37" fill={C.navy} />
          </g>
        );
      })}
      <At x={400} y={488} s={0.9}><Person fill={C.navy} h={130} /></At>
    </>
  );
}

const Seat = () => (
  <>
    <path d="M-52-150a52 52 0 0 1 104 0v90h-104z" fill={C.navy} />
    <rect x="-70" y="-72" width="140" height="26" rx="13" fill={C.teal} />
    <path d="M0-46V-8M-46 0q46-22 92 0" stroke={C.navy} strokeWidth="11" fill="none" strokeLinecap="round" />
  </>
);
const line = ["M60 330 250 260 420 230 600 160 760 110", "M60 330 250 270 420 260 600 190 760 150", "M60 190 230 260 390 350 560 250 760 120"];
function Ceo({ pick }: SceneProps) {
  // Where the outgoing CEO stands, by handover
  const past = ["translate(730 640) scale(.92)", "translate(590 640) scale(1)", "translate(200 640) scale(1.12)"][pick];
  return (
    <>
      <rect x="-800" y="640" width="2400" height="900" fill={C.gold} />
      <path d="M60 380h700M60 380V80" stroke={C.navy} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Trace key={pick} path={"M" + line[pick].slice(1)} stroke={C.teal} strokeWidth="17" strokeLinejoin="round" />
      {/* The way out, used in the first kind */}
      <g className="swap" data-in={pick === 0}><path d="M650 640V440h160v200z" fill={C.paper} /><path d="M650 640V440h14v200z" fill={C.navy} /></g>
      {/* The boardroom table, in the second */}
      <g className="swap" data-in={pick === 1}><path d="M470 640v-64h250v64z" fill={C.olive} /><rect x="450" y="560" width="290" height="22" rx="6" fill={C.navy} /></g>
      <g className="glide" style={{ transform: past.replace(/(\d) /g, "$1px, ").replace(/translate\(([^)]+)\)/, (_, v) => `translate(${v}px)`) }}><Person fill={C.olive} head={C.olive} h={140} /></g>
      <g transform="translate(400 640)"><Seat /></g>
      <g className="glide" style={{ transform: `translate(${pick === 2 ? 330 : 296}px, 640px)` }}><Person fill={C.pine} head={C.pine} h={140} /></g>
    </>
  );
}

const Foot = ({ fill }: { fill: string }) => (
  <g fill={fill}><path d="M-20-6C-30-54-22-84 2-84s30 34 22 78q-22 14-44 0z" /><path d="M-17 8q20 10 38 0 6 38-18 38T-17 8z" /></g>
);
type Step = [x: number, y: number, turn: number];
const dances: Step[][] = [
  // Alone, straight through
  [[330, 720, 0], [400, 610, 0], [330, 500, 0], [400, 390, 0], [330, 280, 0], [400, 170, 0]],
  // Matching a partner, step for step
  [[250, 660, 20], [320, 560, 40], [430, 510, 80], [530, 420, 40], [520, 300, -10], [440, 200, -40]],
  // Asking for a floor that fits
  [[300, 560, -20], [380, 600, 10], [480, 560, 40], [500, 450, 110], [410, 400, 190], [320, 440, 250]],
];
const partner: Step[] = [[370, 720, 20], [440, 630, 40], [540, 600, 80], [650, 480, 40], [640, 330, -10], [560, 210, -40]];
function Dance({ pick }: SceneProps) {
  const path = ["M365 760V90", "M210 720C330 520 620 520 560 330Q540 200 400 130", "M270 520C300 660 540 640 540 480S330 340 290 480"][pick];
  return (
    <>
      {range(6).map((r) => range(6).map((c) => ((r + c) % 2 ? <rect key={r + "-" + c} x={-100 + c * 170} y={-100 + r * 170} width="170" height="170" fill={C.deep} /> : null)))}
      <circle cx="405" cy="500" r="235" fill={C.pine} className="swap" data-in={pick === 2} />
      <path key={pick} d={path} fill="none" stroke={C.teal} strokeWidth="6" strokeDasharray="2 20" strokeLinecap="round" className="fade" />
      {partner.map(([x, y, turn], i) => (
        <g key={"p" + i} className="swap" data-in={pick === 1} style={wait(i * 0.12)}><g transform={`translate(${x} ${y}) rotate(${turn})`}><Foot fill={C.teal} /></g></g>
      ))}
      {dances[pick].map(([x, y, turn], i) => (
        <g key={i} className="step" style={{ ...wait(i * 0.12), transform: `translate(${x}px, ${y}px) rotate(${turn}deg)` }}>
          <g transform={i % 2 ? "" : "scale(-1 1)"}><Foot fill={i % 2 ? C.gold : C.sand} /></g>
        </g>
      ))}
    </>
  );
}

export const scenes = { route: Route, raters: Raters, ceo: Ceo, dance: Dance };

export function Backdrop() {
  return (
    <>
      <path d="M-60 760C120 620 60 420 220 330S520 200 620 60" fill="none" stroke={C.navy} strokeWidth="6" strokeDasharray="2 22" strokeLinecap="round" />
      {([[40, 640, 30], [130, 500, 10], [70, 370, 20], [230, 270, 50], [350, 160, 40], [600, 130, 40], [700, 260, 140], [740, 420, 170], [690, 570, 190]] as Step[]).map(([x, y, t], i) => (
        <At key={i} x={x} y={y} className="pop" d={0.15 + i * 0.08}><g transform={`rotate(${t}) scale(${i % 2 ? 1.25 : -1.25} 1.25)`}><Foot fill={i % 2 ? C.navy : C.paper} /></g></At>
      ))}
    </>
  );
}
