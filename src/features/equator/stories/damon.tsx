/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from "react";
import { At, C, Chair, Ground, Trace, range, wait, type SceneProps } from "./kit";

function Fair() {
  return (
    <>
      {/* Art fair awnings */}
      {[-140, 160, 460, 760].map((x, k) => (
        <g key={x} transform={`translate(${x} 60)`}>
          {range(6).map((i) => <path key={i} d={`M${i * 48} 0h48v120a24 24 0 0 1-48 0z`} fill={i % 2 ? C.paper : k % 2 ? C.teal : C.navy} />)}
          <path d="M8 120v480M280 120v480" stroke={C.navy} strokeWidth="9" />
        </g>
      ))}
      <Ground y={650} fill={C.olive} />
      <At x={250} y={660}>
        <path d="M0-250-92 0M0-250 92 0M0-250V0" stroke={C.navy} strokeWidth="15" strokeLinecap="round" />
        <rect x="-112" y="-420" width="224" height="164" rx="20" fill={C.navy} />
        <rect x="-60" y="-450" width="84" height="40" rx="8" fill={C.navy} />
        <circle cy="-338" r="58" fill={C.paper} /><circle cy="-338" r="40" fill={C.teal} /><circle cx="13" cy="-352" r="12" fill={C.paper} />
        <circle cx="82" cy="-396" r="10" fill={C.gold} />
      </At>
      {/* A microphone at a six-year-old's height */}
      <At x={560} y={690} className="grow" d={0.4}>
        <path d="M0 0v-190" stroke={C.navy} strokeWidth="13" /><path d="M-66 6q66-44 132 0z" fill={C.navy} />
        <path d="M0-190l-34-34" stroke={C.navy} strokeWidth="13" strokeLinecap="round" />
        <g transform="rotate(-45 -40 -236)"><rect x="-68" y="-306" width="56" height="92" rx="28" fill={C.paper} /><path d="M-68-262h56" stroke={C.navy} strokeWidth="6" /></g>
      </At>
      <g fill="none" stroke={C.paper} strokeWidth="11" strokeLinecap="round">
        {[40, 76, 112].map((r, i) => <path key={r} className="wave" style={wait(0.8 + i * 0.25)} d={`M${430 - r * 0.72} ${366 + r * 0.5}a${r} ${r} 0 0 1 ${r * 0.98}-${r * 1.16}`} />)}
      </g>
    </>
  );
}

function Show() {
  return (
    <>
      {/* City through the studio window */}
      <rect x="40" y="70" width="720" height="350" rx="10" fill={C.pine} />
      {[[60, 180], [140, 250], [230, 150], [310, 280], [410, 190], [490, 240], [590, 160], [660, 220]].map(([x, h], i) => (
        <g key={x}>
          <rect x={x} y={420 - h} width="82" height={h} fill={C.deep} />
          {range(6).map((k) => <rect key={k} className="fade" style={wait(0.3 + ((i * 7 + k * 3) % 11) * 0.12)} x={x + 14 + (k % 2) * 32} y={440 - h + Math.floor(k / 2) * 38} width="18" height="20" fill={(i + k) % 3 ? C.sand : C.deep} />)}
        </g>
      ))}
      <circle cx="640" cy="130" r="30" fill={C.sand} />
      <g fill={C.gold}><path d="M-60-40h170v700H40Q90 330-60 200z" /><path d="M860-40H690v700h70Q710 330 860 200z" /></g>
      <Ground y={650} fill={C.olive} />
      <ellipse cx="400" cy="672" rx="350" ry="46" fill={C.sand} />
      {/* Desk */}
      <At x={250} y={660} className="drop" d={0.1}>
        <path d="M-150-150h300l-20 150h-260z" fill={C.teal} /><rect x="-172" y="-170" width="344" height="28" rx="8" fill={C.paper} />
        <rect x="70" y="-216" width="34" height="46" rx="6" fill={C.gold} />
        <path d="M-92-170v-50" stroke={C.paper} strokeWidth="9" /><rect x="-108" y="-272" width="32" height="60" rx="16" fill={C.paper} />
      </At>
      <At x={492} y={664} className="drop" d={0.25}>
        <path d="M-58-170a30 30 0 0 1 30-30h56a30 30 0 0 1 30 30v90h-116z" fill={C.gold} /><rect x="-78" y="-112" width="156" height="92" rx="26" fill={C.gold} /><rect x="-46" y="-96" width="92" height="34" rx="14" fill={C.sand} />
        <path d="M-50-20v20M50-20V0" stroke={C.navy} strokeWidth="11" />
      </At>
      {/* The band's kit */}
      <At x={668} y={664} s={0.82} className="drop" d={0.4}>
        <circle cy="-66" r="66" fill={C.paper} /><circle cy="-66" r="50" fill={C.teal} />
        <rect x="-96" y="-170" width="74" height="48" rx="8" fill={C.gold} /><rect x="16" y="-176" width="74" height="48" rx="8" fill={C.gold} />
        <path d="M110 0v-216M-112 0v-206" stroke={C.paper} strokeWidth="7" /><ellipse cx="110" cy="-218" rx="54" ry="9" fill={C.sand} /><ellipse cx="-112" cy="-208" rx="48" ry="8" fill={C.sand} />
      </At>
    </>
  );
}

function Space() {
  return (
    <>
      <rect x="-800" y="-400" width="2400" height="2000" fill={C.paper} />
      {range(5).map((i) => <circle key={i} cx="400" cy="400" r={560 - i * 40} fill={i % 2 ? C.mint : C.teal} />)}
      <circle cx="400" cy="400" r="360" fill={C.navy} />
      {range(26).map((i) => {
        const a = i * 2.399, r = 60 + ((i * 53) % 280);
        return <circle key={i} cx={400 + Math.cos(a) * r} cy={400 + Math.sin(a) * r} r={2.5 + (i % 3) * 2} fill={C.sand} className="fade" style={wait(i * 0.04)} />;
      })}
      <path d="M400 760a360 360 0 0 0 312-180q-300-90-624 0a360 360 0 0 0 312 180z" fill={C.teal} />
      <g className="float">
        {/* Stretched out and drifting */}
        <g transform="translate(400 380) rotate(-14)">
          <path d="M-96-34Q-150-120-250-128" stroke={C.gold} strokeWidth="38" strokeLinecap="round" fill="none" />
          <path d="M84 8Q170 30 214-8T330 6" stroke={C.gold} strokeWidth="46" strokeLinecap="round" fill="none" />
          <path d="M84 22Q160 78 224 66T322 100" stroke={C.gold} strokeWidth="46" strokeLinecap="round" fill="none" />
          <rect x="-140" y="-52" width="262" height="104" rx="52" fill={C.gold} />
          <path d="M-70 30Q-20 110 66 116" stroke={C.sand} strokeWidth="38" strokeLinecap="round" fill="none" />
          <circle cx="-206" cy="-14" r="52" fill={C.sand} />
        </g>
      </g>
      <g className="float" style={wait(-2)} stroke={C.paper} strokeWidth="12" strokeLinecap="round" fill="none">
        <path d="M470 250 640 120M555 185l26 34" /><path d="M640 120a26 26 0 0 0-8-38" />
        <path d="M170 560 372 600M270 580l-8 42" /><path d="M170 560a26 26 0 0 1-20 34" />
      </g>
    </>
  );
}

function Archive() {
  return (
    <>
      <path d="M-800 150H1600" stroke={C.navy} strokeWidth="16" /><path d="M-800 384h2400" stroke={C.navy} strokeWidth="16" />
      {range(7).map((i) => (
        <g key={i} transform={`translate(${-60 + i * 134} 384)`}>
          <rect y="-176" width="118" height="168" fill={i % 3 === 1 ? C.teal : i % 3 ? C.sand : C.gold} /><rect x="30" y="-140" width="58" height="32" fill={C.paper} /><circle cx="59" cy="-60" r="13" fill={C.navy} />
        </g>
      ))}
      {range(7).map((i) => <rect key={i} x={-60 + i * 134} y="-40" width="118" height="182" fill={i % 2 ? C.sand : C.teal} />)}
      <Ground y={640} fill={C.navy} />
      {/* Beam and page */}
      <path className="fade" style={wait(0.7)} d="M96 566 700 380v290L96 596z" fill={C.sand} opacity=".55" />
      <At x={60} y={640}>
        <rect x="-60" y="-104" width="104" height="78" rx="12" fill={C.navy} /><circle cx="-34" cy="-128" r="34" fill={C.navy} /><circle cx="28" cy="-122" r="28" fill={C.navy} />
        <circle cx="-34" cy="-128" r="13" fill={C.gold} /><circle cx="28" cy="-122" r="10" fill={C.gold} /><path d="M-50-26-70 0M34-26 52 0" stroke={C.navy} strokeWidth="11" />
      </At>
      <At x={520} y={640} className="grow" d={0.2}>
        <path d="M-200 0-176-190H-60l26 30h230L180 0z" fill={C.gold} />
      </At>
      <At x={528} y={600} className="rise" d={0.5}>
        <g transform="rotate(4)"><rect x="-112" y="-300" width="224" height="296" fill={C.paper} />
          {[150, 110, 164, 128, 0, 156, 96, 140].map((w, i) => w ? <Trace key={i} path={`M-82 ${-258 + i * 30}h${w}`} stroke={C.navy} strokeWidth="8" d={0.9 + i * 0.12} /> : null)}
        </g>
      </At>
      <path d="M306 640 336 520h380l-26 120z" fill={C.sand} />
    </>
  );
}

const Kerb = () => <><path d="M-100 40H-20L60 78h60V110h-220z" fill={C.navy} /><path d="M-20 40 60 78" stroke={C.gold} strokeWidth="9" /><g transform="translate(-36 36) scale(.62)"><Chair /></g></>;
const moments: ReactNode[] = [
  <Kerb key="40" />,
  <g key="69">{[-66, 0, 66].map((x) => <g key={x}><circle cx={x} cy="-36" r="21" fill={C.navy} /><path d={`M${x - 30} 40v-26a30 30 0 0 1 60 0v26z`} fill={C.navy} /></g>)}<rect x="-116" y="38" width="232" height="20" fill={C.gold} /><path d="M-100 58h200v44h-200z" fill={C.olive} /></g>,
  <g key="73"><path d="M-104 14h84l34 40h90v52h-208z" fill={C.navy} /><path d="M-20 14 14 54" stroke={C.gold} strokeWidth="10" /><g fill={C.teal}><path d="M-64-80h50l30 40-20 44h-60z" /><circle cx="60" cy="-32" r="34" /></g><path d="M44-32l12 13 24-27" stroke={C.paper} strokeWidth="9" fill="none" strokeLinecap="round" /></g>,
  <g key="76"><rect x="-74" y="-90" width="128" height="180" fill={C.paper} stroke={C.navy} strokeWidth="8" />{[-56, -26, 4].map((y) => <path key={y} d={`M-48 ${y}h76`} stroke={C.navy} strokeWidth="8" />)}<path d="M-46 54q20-30 34-4t40-10" stroke={C.gold} strokeWidth="8" fill="none" /><path d="M96-60 40 48" stroke={C.navy} strokeWidth="12" strokeLinecap="round" /></g>,
  <g key="90"><path d="M-110-22 0-92l110 70z" fill={C.navy} /><path d="M-86-12v84M-30-12v84M30-12v84M86-12v84" stroke={C.navy} strokeWidth="20" /><path d="M-116 74h232v24h-232z" fill={C.gold} /></g>,
  <g key="25"><circle cx="64" cy="-62" r="30" fill={C.gold} /><path d="M34-62h60M64-92v60" stroke={C.navy} strokeWidth="5" /><g transform="translate(-30 96) scale(.86)"><Chair /></g><path d="M4-40l36-14" stroke={C.navy} strokeWidth="16" strokeLinecap="round" /></g>,
];
function Reel({ pick }: SceneProps) {
  return (
    <>
      <circle cx="400" cy="400" r="300" fill={C.teal} />
      <g className="glide" style={{ transform: `translate(400px, 400px) rotate(-6deg) translateX(${-pick * 400}px)` }}>
        <rect x="-2600" y="-200" width="5600" height="400" fill={C.navy} />
        {range(70).map((i) => <g key={i} fill={C.mint}><rect x={-2580 + i * 80} y="-184" width="36" height="26" rx="6" /><rect x={-2580 + i * 80} y="158" width="36" height="26" rx="6" /></g>)}
        {range(6).map((i) => (
          <g key={i} transform={`translate(${i * 400} 0)`}>
            <rect x="-184" y="-136" width="368" height="272" rx="10" fill={i === pick ? C.paper : C.teal} className="tint" />
            {moments[i]}
          </g>
        ))}
      </g>
    </>
  );
}

export const scenes = { fair: Fair, show: Show, space: Space, archive: Archive, reel: Reel };

export function Backdrop() {
  return (
    <>
      <path d="M400-120-160 900H960z" fill={C.sand} className="fade" style={wait(0.2)} />
      <g fill={C.navy}>{[-60, 40, 760, 860].map((x, i) => <path key={x} d={`M${x - 60}-60h120v900h-120q${i < 2 ? 90 : 20}-400 0-900z`} />)}</g>
      <g fill={C.pine}><rect x="-20" y="-60" width="34" height="900" /><rect x="786" y="-60" width="34" height="900" /></g>
      <path d="M-100-40h1000v90q-62 70-125 0-62 70-125 0-62 70-125 0-62 70-125 0-62 70-125 0-62 70-125 0-62 70-125 0-62 70-125 0z" fill={C.navy} />
    </>
  );
}
