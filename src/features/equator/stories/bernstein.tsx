/* eslint-disable react-refresh/only-export-components */
import { At, C, Chair, Ground, House, Trace, Tree, range, wait, type SceneProps } from "./kit";

function Law() {
  return (
    <>
      <rect x="-800" y="650" width="2400" height="900" fill={C.gold} />
      {/* The way in */}
      <path d="M430 650V250a130 130 0 0 1 260 0v400z" fill={C.navy} />
      <path d="M462 650V252a98 98 0 0 1 196 0v398z" fill={C.paper} />
      <g className="swing"><path d="M462 650V252c0-54 44-98 98-98v560z" fill={C.teal} /><circle cx="540" cy="430" r="9" fill={C.navy} /></g>
      <path d="M462 650h196l120 200H400z" fill={C.paper} />
      {/* The test, put to one side */}
      <At x={215} y={440} className="lean" d={0.2}>
        <rect x="-135" y="-190" width="270" height="380" rx="8" fill={C.paper} />
        <g fill="none" stroke={C.navy} strokeWidth="6">
          <circle cx="-60" cy="-110" r="34" /><circle cx="0" cy="-110" r="34" /><circle cx="-30" cy="-62" r="34" />
          <path d="M50-140h50M50-110h50M50-80h36" strokeLinecap="round" />
        </g>
        {range(5).map((r) => range(5).map((c) => (
          <circle key={r + "-" + c} cx={-88 + c * 44} cy={10 + r * 36} r="11" fill="none" stroke={C.navy} strokeWidth="5" />
        )))}
        <Trace path="M-150 205 150-205" stroke={C.gold} strokeWidth="20" d={0.9} />
      </At>
    </>
  );
}

function Buses() {
  return (
    <>
      {[[-90, 250], [70, 330], [190, 190], [360, 290], [520, 170], [660, 300], [790, 220]].map(([x, h], i) => (
        <rect key={i} x={x} y={610 - h - 60} width="130" height={h + 60} fill={C.mint} />
      ))}
      <Ground y={610} fill={C.navy} />
      <path d="M-200 700h1200" stroke={C.sand} strokeWidth="8" strokeDasharray="70 50" />
      <g className="from-left" style={wait(0)}>
        <rect x="-60" y="270" width="610" height="330" rx="34" fill={C.paper} />
        <rect x="-60" y="480" width="610" height="44" fill={C.gold} />
        {range(4).map((i) => <rect key={i} x={-20 + i * 106} y="312" width="90" height="118" rx="12" fill={C.navy} />)}
        <path d="M504 312h46v118h-46a10 10 0 0 1-10-10v-98a10 10 0 0 1 10-10z" fill={C.navy} />
        <rect x="408" y="312" width="72" height="288" rx="10" fill={C.deep} />
        {[40, 330].map((x) => (
          <g key={x}><circle cx={x} cy="604" r="50" fill={C.deep} /><circle cx={x} cy="604" r="20" fill={C.mint} /></g>
        ))}
        <circle cx="535" cy="560" r="12" fill={C.sand} />
      </g>
      {/* The lift comes down to the kerb */}
      <g className="lift">
        <path d="M552 520v80" stroke={C.gold} strokeWidth="14" />
        <path d="M720 440v160" stroke={C.gold} strokeWidth="10" />
        <rect x="546" y="588" width="190" height="18" rx="4" fill={C.gold} />
        <g transform="translate(630 588)"><Chair fill={C.navy} wheel={C.navy} /></g>
      </g>
    </>
  );
}

/* Seats along a squared oval, evenly spaced. a and b are the shares of the way
   round, clockwise from the middle of the north end. */
function seats(n: number, a: number, b: number, rx: number, ry: number) {
  const pow = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / 3.2);
  const edge = range(721).map((i) => {
    const t = (i / 720) * Math.PI * 2 - Math.PI / 2;
    return [400 + rx * pow(Math.cos(t)), 400 + ry * pow(Math.sin(t))] as const;
  });
  const length = [0];
  for (let i = 1; i <= 720; i++) length.push(length[i - 1] + Math.hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]));
  return range(n).map((i) => {
    const goal = (((a + ((b - a) * (i + 0.5)) / n) % 1) + 1) % 1 * length[720];
    return edge[length.findIndex((l) => l >= goal)];
  });
}
const bowl = (rx: number, ry: number) => "M" + seats(160, 0, 1, rx, ry).map(([x, y]) => x.toFixed(1) + " " + y.toFixed(1)).join("L") + "Z";
const sections = [
  { from: 0, dots: [...seats(41, -0.085, 0.085, 262, 344), ...seats(40, 0.415, 0.585, 262, 344)] },
  { from: 1, dots: [...seats(48, 0.13, 0.37, 208, 290), ...seats(48, 0.13, 0.37, 222, 304)] },
  { from: 2, dots: seats(56, 0.14, 0.36, 262, 344) },
  { from: 2, dots: seats(24, 0.865, 0.905, 262, 344).concat() },
  { from: 2, dots: [...seats(36, 0.65, 0.85, 306, 380), ...seats(36, 0.65, 0.85, 320, 394)] },
];
function Stadium({ pick }: SceneProps) {
  return (
    <>
      <path d={bowl(348, 424)} fill={C.teal} />
      <path d={bowl(292, 368)} fill={C.navy} />
      {[272, 252, 232, 212, 192, 172].map((r) => (
        <path key={r} d={bowl(r, r + 82)} fill="none" stroke={C.teal} strokeWidth="1.5" opacity=".55" />
      ))}
      <path d={bowl(156, 236)} fill={C.mint} />
      <rect x="306" y="196" width="188" height="408" rx="4" fill={C.olive} />
      <path d={"M306 230H494M306 570H494" + range(9).map((i) => `M306 ${264 + i * 34}H494`).join("")} stroke={C.paper} strokeWidth="3" />
      <path d="M306 400h188" stroke={C.paper} strokeWidth="6" />
      {sections.map(({ from, dots }, s) => (
        <g key={s} fill={C.gold}>
          {dots.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="5.4" className="seat" data-in={pick >= from} style={wait((i % 48) * 0.012)} />
          ))}
        </g>
      ))}
    </>
  );
}

function Airport() {
  return (
    <>
      <Ground y={620} fill={C.navy} />
      {/* Terminal */}
      <path d="M330 620V330q230-120 560-60v350z" fill={C.paper} />
      <path d="M306 346q250-140 600-76v26q-350-60-600 76z" fill={C.navy} />
      {range(6).map((i) => <rect key={i} x={360 + i * 82} y="400" width="62" height="220" fill={C.teal} />)}
      {/* Garage */}
      <g fill={C.olive}><rect x="-60" y="400" width="270" height="220" /></g>
      {range(3).map((i) => <rect key={i} x="-60" y={426 + i * 66} width="246" height="34" fill={C.navy} />)}
      {/* Plane */}
      <g className="from-right" style={wait(0.2)}>
        <path d="M250 190h330q70 4 96 46H300q-34-2-50-46z" fill={C.paper} />
        <path d="M262 190 214 96h50l74 94z" fill={C.teal} />
        <path d="M420 216h110l-96 74h-40z" fill={C.navy} />
        {range(7).map((i) => <circle key={i} cx={370 + i * 32} cy="206" r="6" fill={C.navy} />)}
      </g>
      {/* Shuttle and the route through all four places */}
      <g transform="translate(232 0)">
        <rect y="528" width="118" height="76" rx="14" fill={C.teal} />
        <path d="M14 544h38v26H14zM62 544h42v26H62z" fill={C.navy} />
        <circle cx="28" cy="606" r="15" fill={C.deep} /><circle cx="90" cy="606" r="15" fill={C.deep} />
      </g>
      <Trace path="M-60 720H90q40 0 60-30t60-30h120q40 0 60 30t60 30h230" stroke={C.gold} strokeWidth="14" d={0.4} />
      {[40, 150, 292, 560].map((x, i) => (
        <At key={x} x={x} y={i === 1 ? 688 : i === 2 ? 660 : 720} className="pop" d={0.5 + i * 0.35}>
          <circle r="22" fill={C.gold} /><circle r="10" fill={C.navy} />
        </At>
      ))}
      <At x={690} y={736} className="from-left" d={0.6}><Chair fill={C.gold} wheel={C.paper} /></At>
    </>
  );
}

const road = "M400 720C140 720 90 600 150 500S330 400 300 310 180 180 330 110s350-10 350 130-90 150-70 250 90 100 60 160-130 70-270 70Z";
function Park() {
  return (
    <>
      <path d={road} fill={C.teal} stroke={C.sand} strokeWidth="58" strokeLinejoin="round" />
      <Trace path={road} stroke={C.navy} strokeWidth="5" d={0.1} />
      {/* 25 markers, evenly spaced along the road */}
      <path d={road} pathLength={25} fill="none" stroke={C.navy} strokeWidth="26" strokeLinecap="round" strokeDasharray="0.001 0.999" className="fade" style={wait(0.7)} />
      {[[60, 300, 1], [40, 720, 1.2], [760, 420, 1.1], [735, 760, 1.2], [210, 700, 0], [470, 330, 0.9], [540, 600, 0.9], [420, 560, 1.1], [120, 170, 1.1], [745, 130, 0.9]].map(([x, y, s], i) => (
        s ? <At key={i} x={x} y={y} s={s} className="grow" d={i * 0.06}><Tree fill={i % 3 ? C.pine : C.mint} /></At> : null
      ))}
      <At x={312} y={420} s={1.15}>
        <g className="run">
          <circle cx="14" cy="-164" r="25" fill={C.navy} />
          <path d="M6-128-10-66M-10-66l42 26-6 50M-10-66l-26 40-44 8M4-116l36 28 30-20M4-116l-38 20-6 34" stroke={C.navy} strokeWidth="21" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </At>
    </>
  );
}

function Court() {
  return (
    <>
      {range(6).map((i) => (
        <g key={i} fill={C.pine}>
          <rect x={-70 + i * 175} y="70" width="62" height="560" /><rect x={-86 + i * 175} y="50" width="94" height="26" />
        </g>
      ))}
      <rect x="-800" y="-60" width="2400" height="86" fill={C.pine} />
      {range(7).map((i) => {
        const his = i === 4;
        return (
          <At key={i} x={64 + i * 112} y={610} className="grow" d={i * 0.07}>
            <path d="M-44 0v-150a44 44 0 0 1 88 0V0z" fill={his ? C.gold : C.mint} />
            <path d="M-28 0v-142a28 28 0 0 1 56 0V0z" fill={his ? C.sand : C.teal} />
          </At>
        );
      })}
      <g fill="none" stroke={C.gold} strokeWidth="10" strokeLinecap="round">
        {[66, 112, 158, 204].map((r, i) => (
          <path key={r} d={`M${512 - r} 372a${r} ${r} 0 0 1 ${r * 2} 0`} className="wave" style={wait(0.5 + i * 0.25)} />
        ))}
      </g>
      <rect x="-800" y="560" width="2400" height="40" fill={C.paper} />
      <rect x="-800" y="600" width="2400" height="700" fill={C.olive} />
      {range(8).map((i) => <rect key={i} x={-60 + i * 122} y="636" width="96" height="260" rx="4" fill="none" stroke={C.sand} strokeWidth="5" />)}
    </>
  );
}

function Flint() {
  return (
    <>
      <circle cx="610" cy="180" r="86" fill={C.sand} />
      {/* Tower */}
      <g stroke={C.navy} strokeWidth="13"><path d="M178 360 130 640M382 360l48 280M280 380v260M160 480h240M146 560h268" /></g>
      <path d="M140 210h280v90q0 90-140 90t-140-90z" fill={C.paper} />
      <clipPath id="tank"><path d="M140 210h280v90q0 90-140 90t-140-90z" /></clipPath>
      <g clipPath="url(#tank)"><rect className="fill-up" x="130" y="262" width="300" height="140" fill={C.navy} /></g>
      <path d="M116 214 280 110l164 104z" fill={C.navy} />
      <Ground y={640} fill={C.olive} />
      <path d="M280 640v90h600" stroke={C.deep} strokeWidth="36" fill="none" />
      <Trace path="M280 640v90h600" stroke={C.mint} strokeWidth="14" d={0.7} />
      {[520, 660, 800].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 640v90`} stroke={C.deep} strokeWidth="22" />
          <Trace path={`M${x} 730v-90`} stroke={C.mint} strokeWidth="9" d={1.2 + i * 0.2} />
          <At x={x} y={642} s={0.82} className="grow" d={i * 0.12}><House roof={C.navy} pane={C.gold} door={C.teal} /></At>
        </g>
      ))}
    </>
  );
}

export const scenes = { law: Law, buses: Buses, stadium: Stadium, airport: Airport, park: Park, court: Court, flint: Flint };

export function Backdrop() {
  return (
    <g transform="translate(0 330)">
      <path d={bowl(760, 560)} fill={C.navy} />
      {[720, 670, 620, 570, 520].map((r) => <path key={r} d={bowl(r, r - 200)} fill="none" stroke={C.teal} strokeWidth="3" />)}
      {seats(110, -0.25, 0.25, 695, 495).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={C.gold} className="pop" style={wait(0.2 + i * 0.008)} />)}
    </g>
  );
}
