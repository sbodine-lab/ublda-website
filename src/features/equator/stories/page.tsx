/* eslint-disable react-refresh/only-export-components */
import { At, C, Ground, Trace, range, wait, type SceneProps } from "./kit";

/* A fixed scatter, so drawings are the same on every visit. */
const noise = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const Pine = ({ fill = C.pine }: { fill?: string }) => (
  <>
    <rect x="-9" y="-50" width="18" height="50" fill={C.navy} />
    <path d="M0-330 62-200H34l52 80H46l40 74H-86l40-74h-40l52-80h-28z" fill={fill} />
  </>
);
function Camp() {
  return (
    <>
      <circle cx="600" cy="190" r="92" fill={C.gold} />
      {[-10, 110, 300, 470, 590, 720, 830].map((x, i) => (
        <At key={x} x={x} y={560} s={0.86 + (i % 3) * 0.16} className="grow" d={i * 0.06}><Pine fill={i % 2 ? C.pine : C.teal} /></At>
      ))}
      <Ground y={550} fill={C.sand} />
      {[70, 210, 350, 490, 630].map((x, i) => (
        <At key={x} x={x} y={690 + (i % 2) * 22} className="pop" d={0.3 + i * 0.1}>
          <path d="M-46-50V0q46 20 92 0v-50z" fill={C.navy} />
          <ellipse cy="-50" rx="46" ry="17" fill={C.gold} />
          <ellipse cy="-50" rx="27" ry="9" fill="none" stroke={C.navy} strokeWidth="4" />
        </At>
      ))}
      <At x={712} y={640}>
        <g className="chop"><path d="M0 60 60-90" stroke={C.navy} strokeWidth="15" strokeLinecap="round" /><path d="M34-108 92-84q14 34-6 58L40-50z" fill={C.teal} /></g>
      </At>
      {/* One day's count */}
      <g stroke={C.navy} strokeWidth="13" strokeLinecap="round">
        {range(4).map((i) => <Trace key={i} path={`M${80 + i * 32} 110v96`} d={0.5 + i * 0.15} />)}
        <Trace path="M58 190 200 122" d={1.2} />
        {range(3).map((i) => <Trace key={i} path={`M${252 + i * 32} 110v96`} d={1.4 + i * 0.15} />)}
      </g>
    </>
  );
}

/* The ring. Taller bars are better answers. The best solvers share a hill,
   and the mixed team spreads out and finds the highest one. */
const bars = range(96).map((i) => {
  const a = (i / 96) * Math.PI * 2;
  return 34 + 46 * (0.5 + 0.5 * Math.sin(a * 3 + 0.6)) + 66 * Math.exp(-(((i - 66) / 5) ** 2)) + 26 * noise(i);
});
const onRing = (i: number, out: number) => {
  const a = (i / 96) * Math.PI * 2 - Math.PI / 2;
  return `translate(${400 + Math.cos(a) * out} ${400 + Math.sin(a) * out})`;
};
function Team({ pick }: SceneProps) {
  // 0 before a run, 1 when the ten best win, 2 when the random ten do
  const hill = (i: number) => onRing(6 + (i % 5) * 1.6, 362 - Math.floor(i / 5) * 24);
  const peak = (i: number) => onRing(62.6 + (i % 5) * 1.7, 378 - Math.floor(i / 5) * 24);
  return (
    <>
      <circle cx="400" cy="400" r="176" fill={C.pine} />
      {bars.map((h, i) => (
        <rect key={i} x="-4.5" y={-196 - h} width="9" height={h} rx="4" fill={i === 66 ? C.paper : C.teal} transform={`translate(400 400) rotate(${(i / 96) * 360})`} />
      ))}
      {range(10).map((i) => (
        <g key={i} className="solver" style={wait(i * 0.05)} transform={pick === 0 ? onRing(i * 9.6, 158) : pick === 1 ? peak(i) : hill(i)}>
          <circle r="11" fill={C.gold} />
        </g>
      ))}
      {range(10).map((i) => (
        <g key={i} className="solver" style={wait(i * 0.05)} transform={pick === 0 ? onRing(i * 9.6 + 4.8, 158) : pick === 1 ? hill(i) : peak(i)}>
          <rect x="-10" y="-10" width="20" height="20" rx="3" fill={C.paper} />
        </g>
      ))}
      <g transform="translate(312 362)" fill={C.paper} className="svg-label">
        <circle cx="0" cy="0" r="11" fill={C.gold} /><text x="24" y="9">Ten best</text>
        <rect x="-10" y="54" width="20" height="20" rx="3" /><text x="24" y="73">Ten at random</text>
      </g>
    </>
  );
}

function Printer({ pick }: SceneProps) {
  return (
    <>
      <Ground y={650} fill={C.navy} />
      {/* Not a handsome machine */}
      <g transform="translate(250 650)">
        <path d="M-190 0v-150l40-50h270l70 60V0z" fill={C.olive} />
        <path d="M-150-200q-20-70 40-80h170q50 0 40 80z" fill={C.teal} />
        <path d="M-104-280 -150-392h180l20 112z" fill={C.paper} />
        <path d="M-190-96h380v22h-380z" fill={C.navy} />
        <circle cx="140" cy="-128" r="13" fill={C.gold} /><circle cx="98" cy="-128" r="13" fill={C.sand} />
        <rect x="-168" y="-150" width="86" height="38" rx="4" fill={C.navy} />
        <path d="M-150-122q20-18 50 0" stroke={C.mint} strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M190-50h54v-190l30-26" stroke={C.navy} strokeWidth="12" fill="none" strokeLinecap="round" />
        <path d="M-200 0h50v18h-50zM140 0h50v18h-50z" fill={C.deep} />
      </g>
      {/* Every sheet is 20,000 printers */}
      {range(20).map((i) => (
        <g key={i} className="sheet" data-in={pick === 0 || i < 10} style={wait((pick === 0 ? i : 20 - i) * 0.025)}>
          <path d={`M${550 + (i % 3) * 5} ${646 - i * 24}h170l18-14H${568 + (i % 3) * 5}z`} fill={C.paper} />
          <path d={`M${550 + (i % 3) * 5} ${646 - i * 24}h170v6H${550 + (i % 3) * 5}z`} fill={C.teal} />
        </g>
      ))}
    </>
  );
}

const people = range(214).map((i) => {
  const x = 40 + noise(i, 2) * 720;
  const y = 620 - (x - 40) * 0.42 - Math.sin(x / 105) * 70 + (noise(i, 5) - 0.5) * 210;
  return [x, y] as const;
});
function Class() {
  return (
    <>
      {people.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8.5" fill={i % 4 ? C.navy : C.pine} className="pop" style={wait(i * 0.004)} />)}
      <Trace path="M-40 640 860 262" stroke={C.gold} strokeWidth="15" d={0.7} />
      <Trace path="M-40 520C160 560 180 560 300 610S420 380 560 420 700 240 860 180" stroke={C.paper} strokeWidth="15" d={1.1} />
      <Trace path="M-40 700h330V450h270V250h300" stroke={C.teal} strokeWidth="15" strokeLinejoin="round" d={1.5} />
    </>
  );
}

function Ai() {
  return (
    <>
      <rect x="-800" y="-400" width="1200" height="1700" fill={C.gold} />
      {/* A room */}
      <circle cx="190" cy="400" r="104" fill={C.navy} />
      {range(7).map((i) => (
        <g key={i} transform={`translate(190 400) rotate(${i * 51.4})`}><rect className="pop" style={wait(i * 0.06)} x="-32" y="-190" width="64" height="58" rx="22" fill={C.paper} /></g>
      ))}
      {range(4).map((i) => <circle key={i} cx={160 + (i % 2) * 58} cy={374 + Math.floor(i / 2) * 50} r="11" fill={C.gold} />)}
      {/* A map */}
      <g fill="none" stroke={C.navy} strokeWidth="6">
        {[190, 150, 112, 76, 42].map((r, i) => (
          <path key={r} className="fade" style={wait(i * 0.12)} d={`M${614 - r} 400c0-${r * 0.9} ${r * 0.5}-${r * 1.25} ${r}-${r * 1.1}s${r} ${r * 0.3} ${r * 0.95} ${r}-${r * 0.6} ${r * 1.15}-${r * 1.1} ${r * 1.05}S${614 - r} ${400 + r * 0.6} ${614 - r} 400z`} />
        ))}
      </g>
      <circle cx="614" cy="396" r="15" fill={C.paper} />
      <Trace path="M190 400C300 250 500 250 614 396" stroke={C.paper} strokeWidth="13" d={0.6} />
    </>
  );
}

export const scenes = { camp: Camp, team: Team, printer: Printer, class: Class, ai: Ai };

export function Backdrop() {
  return (
    <g transform="translate(400 470)">
      {bars.map((h, i) => <rect key={i} x="-6" y={-330 - h * 1.3} width="12" height={h * 1.3} rx="6" fill={i % 8 ? C.navy : C.gold} transform={`rotate(${(i / 96) * 360})`} />)}
    </g>
  );
}
