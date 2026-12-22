/* eslint-disable react-refresh/only-export-components */
import { At, C, Trace, range, wait, type SceneProps } from "./kit";

function Path() {
  return (
    <>
      {/* The ledger */}
      <g transform="translate(190 50)">
        <rect width="420" height="330" rx="6" fill={C.paper} />
        <rect width="420" height="46" rx="6" fill={C.navy} />
        <path d={range(5).map((i) => `M0 ${94 + i * 48}h420`).join("") + "M150 46v284M250 46v284M350 46v284"} stroke={C.mint} strokeWidth="4" />
        {range(5).map((r) => (
          <g key={r}>
            <path d={`M20 ${72 + r * 48}h${70 + ((r * 37) % 44)}`} stroke={C.navy} strokeWidth="8" strokeLinecap="round" />
            {[172, 272].map((x, c) => <path key={x} d={`M${x} ${72 + r * 48}h${30 + ((r * 23 + c * 17) % 34)}`} stroke={C.teal} strokeWidth="8" strokeLinecap="round" />)}
            <Trace path={`M370 ${70 + r * 48}l10 10 20-22`} stroke={C.gold} strokeWidth="8" strokeLinejoin="round" d={0.3 + r * 0.15} />
          </g>
        ))}
      </g>
      {/* Three stones across the water */}
      <path d="M-200 470q100-40 200 0t200 0 200 0 200 0 200 0 200 0v600H-200z" fill={C.navy} />
      {([[110, 610, "Temple"], [350, 660, "PwC"], [600, 580, "Ross"]] as const).map(([x, y, name], i) => (
        <At key={name} x={x} y={y} className="pop" d={0.7 + i * 0.3}>
          <ellipse cy="16" rx="116" ry="50" fill={C.deep} /><ellipse rx="116" ry="50" fill={i === 2 ? C.gold : C.mint} />
          <text className="svg-label" fill={C.navy} textAnchor="middle" y="11">{name}</text>
        </At>
      ))}
      <Trace path="M110 560Q230 440 350 606" stroke={C.paper} strokeWidth="7" d={1.2} />
      <Trace path="M350 606Q470 440 600 526" stroke={C.paper} strokeWidth="7" d={1.6} />
    </>
  );
}

const notes = range(12).map((i) => ({
  x: 70 + (i % 4) * 172 + ((i * 31) % 26), y: 90 + Math.floor(i / 4) * 205 + ((i * 47) % 40), r: ((i * 29) % 17) - 8,
  fill: [C.paper, C.teal, C.mint][(i * 5) % 3],
}));
const marks = ["M30 44h70M30 68h50", "M34 86V40M64 86V56M94 86V30", "M66 30a30 30 0 1 1-.1 0", "M30 86 66 30l36 56z", "M30 60h70M78 38l24 22-24 22", "M66 26v72M30 62h72"];
function Ross() {
  return (
    <>
      <path d="M-200 740h1200" stroke={C.navy} strokeWidth="16" />
      {notes.map(({ x, y, r, fill }, i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <g className="drop" style={wait(i * 0.07)}>
            <path d="M0 0h132v104l-28 28H0z" fill={fill} /><path d="M132 104h-28v28z" fill={C.navy} />
            <path d={marks[i % 6]} fill="none" stroke={C.navy} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      ))}
      <Trace path="M50 60C200-10 420 20 440 150S330 330 200 300-20 170 50 60z" stroke={C.navy} strokeWidth="9" d={1} />
      <Trace path="M470 480C560 400 780 420 790 560s-150 170-260 130-130-150-60-210z" stroke={C.navy} strokeWidth="9" d={1.4} />
    </>
  );
}

/* The two clubs as two halves of one shape, with a ring for each year. */
function Blda({ pick }: SceneProps) {
  return (
    <>
      {range(4).map((i) => (
        <circle key={i} cx="400" cy="400" r={222 + i * 48} fill="none" stroke={[C.gold, C.navy, C.olive, C.teal][i]} strokeWidth="22" className="ring" data-in={pick >= i} />
      ))}
      <path className="from-left" d="M388 210v380a190 190 0 0 1 0-380z" fill={C.navy} />
      <path className="from-right" d="M412 210a190 190 0 0 1 0 380z" fill={C.gold} />
      <g className="svg-label" textAnchor="middle"><text x="304" y="411" fill={C.paper}>BLDA</text><text x="500" y="411" fill={C.navy}>UBLDA</text></g>
    </>
  );
}

export const scenes = { path: Path, ross: Ross, blda: Blda };

export function Backdrop() {
  return (
    <>
      {range(5).map((c) => range(6).map((r) => (
        <g key={c + "-" + r} transform={`translate(${-20 + c * 176} ${20 + r * 170}) rotate(${((c * 7 + r * 13) % 11) - 5})`}>
          <path className="pop" style={wait((c + r) * 0.05)} d="M0 0h140v112l-28 28H0z" fill={[C.navy, C.mint, C.paper, C.gold][(c * 2 + r * 3) % 4]} />
        </g>
      )))}
    </>
  );
}
