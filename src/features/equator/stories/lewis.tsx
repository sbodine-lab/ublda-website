/* eslint-disable react-refresh/only-export-components */
import { At, C, Ground, Person, range, wait, type SceneProps } from "./kit";

const Hook = () => <path d="M0 0v-26a16 16 0 1 1 16-16M-70 34 0 0l70 34" fill="none" stroke={C.navy} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />;
const Tee = ({ fill }: { fill: string }) => <path d="M-62 26-26 8q26 26 52 0l36 18 50 66-42 32-20-26v166H-50V98l-20 26-42-32z" fill={fill} />;
const Dress = ({ fill }: { fill: string }) => <path d="M-46 26-24 8q24 40 48 0l22 18-12 92 72 232H-94l72-232z" fill={fill} />;
function Suit() {
  return (
    <>
      <path d="M-200 210h1200" stroke={C.navy} strokeWidth="15" />
      <Ground y={700} fill={C.olive} />
      {([[30, "tee", C.teal], [150, "dress", C.paper], [262, "tee", C.olive], [560, "dress", C.teal], [668, "tee", C.paper], [780, "dress", C.mint]] as const).map(([x, kind, fill], i) => (
        <At key={x} x={x} y={262} className="hang" d={i * 0.08}><Hook />{kind === "tee" ? <Tee fill={fill} /> : <Dress fill={fill} />}</At>
      ))}
      <At x={410} y={262} s={1.16} className="hang" d={0.5}>
        <Hook />
        <path d="M-72 34-28 8h56l44 26q26 12 30 44l22 210-42 6-14-120v176H-68V174l-14 120-42-6 22-210q4-32 30-44z" fill={C.navy} />
        <path d="M-28 8 0 128 28 8z" fill={C.paper} /><path d="M-11 20h22l-5 22 13 62L0 122l-19-18 13-62z" fill={C.gold} />
        <path d="M-28 8-46 62l30 14L0 128M28 8l18 54-30 14L0 128V350" stroke={C.teal} strokeWidth="5" fill="none" />
        <g className="fade" style={wait(1)}><path d="M52 190 84 236" stroke={C.sand} strokeWidth="4" /><rect x="66" y="232" width="56" height="78" rx="6" fill={C.sand} transform="rotate(8 94 270)" /></g>
      </At>
    </>
  );
}

function Shirt({ pick }: SceneProps) {
  const spot = [[166, 210], [400, 356], [634, 250]][pick];
  return (
    <>
      <Ground y={640} fill={C.olive} />
      {/* Donation bin */}
      <g><path d="M60 640V390q0-30 30-30h150q30 0 30 30v250z" fill={C.navy} /><rect x="92" y="404" width="146" height="46" rx="10" fill={C.gold} /><path d="M165 480c-22-30-62 0 0 48 62-48 22-78 0-48z" fill={C.teal} /></g>
      {/* Shop rail */}
      <path d="M306 640V340h188v300" fill="none" stroke={C.navy} strokeWidth="12" strokeLinejoin="round" />
      <g transform="translate(340 380) scale(.62)"><Hook /><Dress fill={C.teal} /></g><g transform="translate(462 380) scale(.62)"><Hook /><Dress fill={C.paper} /></g>
      {/* People */}
      {[[566, C.pine, 118], [634, C.navy, 150], [706, C.teal, 104]].map(([x, fill, h], i) => <At key={i} x={x as number} y={640} s={0.9} className="grow" d={0.2 + i * 0.1}><Person fill={fill as string} h={h as number} /></At>)}
      <path d="M166 190Q290 60 400 300Q520 60 634 230" fill="none" stroke={C.navy} strokeWidth="6" strokeDasharray="2 20" strokeLinecap="round" />
      <g className="glide" style={{ transform: `translate(${spot[0]}px, ${spot[1]}px) scale(${pick === 2 ? 0.001 : 0.62})` }}><Tee fill={C.gold} /></g>
      <g className="glide" style={{ transform: `translate(634px, 300px) scale(${pick === 2 ? 1 : 0.001})` }}>
        {[[-70, 20], [0, -20], [70, 20], [-36, -56], [36, -56]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="33" fill={C.gold} stroke={C.navy} strokeWidth="6" /><path d="M9-10q-18-9-18 3t18 7-18 12M0-19v38" stroke={C.navy} strokeWidth="5" fill="none" strokeLinecap="round" /></g>)}
      </g>
    </>
  );
}

const counts = [1, 17, 22, 30, 37, 40];
function Stores({ pick }: SceneProps) {
  return (
    <>
      {range(40).map((i) => (
        <g key={i} transform={`translate(${42 + (i % 5) * 148} ${22 + Math.floor(i / 5) * 96})`}>
          <g className="shop" data-in={i < counts[pick]} style={wait((i % 20) * 0.03)}>
            <rect y="22" width="122" height="54" fill={C.paper} /><rect x="12" y="40" width="54" height="24" fill={C.teal} /><rect x="80" y="38" width="28" height="38" fill={C.navy} />
            {range(6).map((k) => <path key={k} d={`M${k * 20.3} 4h20.4v22a10.2 9 0 0 1-20.4 0z`} fill={k % 2 ? C.sand : i === 0 ? C.teal : C.gold} />)}
          </g>
        </g>
      ))}
    </>
  );
}

function Pay() {
  return (
    <>
      <Ground y={660} fill={C.navy} />
      <g transform="translate(40 660)">
        <rect y="-330" width="300" height="330" fill={C.paper} /><rect x="24" y="-216" width="252" height="216" fill={C.olive} />
        {range(7).map((i) => <path key={i} d={`M24 ${-188 + i * 30}h252`} stroke={C.navy} strokeWidth="5" />)}
        {range(6).map((k) => <path key={k} d={`M${-10 + k * 53.4}-330h53.4v66a26.7 22 0 0 1-53.4 0z`} fill={k % 2 ? C.paper : C.teal} stroke={C.navy} strokeWidth="3" />)}
        <g transform="translate(150 -118) rotate(-4)"><rect x="-74" y="-28" width="148" height="56" rx="6" fill={C.gold} /><text className="svg-label" fill={C.navy} textAnchor="middle" y="10">Closed</text></g>
      </g>
      {([["Lewis", 0.5], ["Salaried", 0.75], ["Ambassadors", 1]] as const).map(([name, share], i) => (
        <g key={name} transform={`translate(${424 + i * 132} 660)`}>
          <rect x="-46" y="-440" width="92" height="440" fill="none" stroke={C.navy} strokeWidth="4" strokeDasharray="8 10" />
          <rect x="-46" y={-440 * share} width="92" height={440 * share} fill={i === 2 ? C.gold : C.teal} className="grow" style={wait(0.3 + i * 0.25)} />
          <text className="svg-label" fill={C.navy} textAnchor="middle" y={-440 * share + 42}>{share * 100}%</text>
          <text className="svg-label is-small" fill={C.paper} textAnchor="middle" y="38">{name}</text>
        </g>
      ))}
    </>
  );
}

const Cap = ({ fill }: { fill: string }) => <><path d="M-34 4v26q34 24 68 0V4z" fill={C.navy} /><path d="M0-30 70 0 0 30-70 0z" fill={fill} /><path d="M0 0 50 12v34" stroke={C.gold} strokeWidth="5" fill="none" /><circle cx="50" cy="50" r="7" fill={C.gold} /></>;
function Caps() {
  return (
    <>
      <Ground y={640} fill={C.pine} />
      {range(9).map((i) => <At key={i} x={-10 + i * 104} y={808 - (i % 2) * 34} className="grow" d={i * 0.04}><circle cy="-132" r="37" fill={i % 2 ? C.gold : C.mint} /><path d="M-56 60V-28a56 56 0 0 1 112 0V60z" fill={i % 2 ? C.gold : C.mint} /></At>)}
      {range(23).map((i) => (
        <g key={i} transform={`translate(${64 + (i % 6) * 134 + (Math.floor(i / 6) % 2) * 34} ${70 + Math.floor(i / 6) * 116 + ((i * 37) % 34)}) rotate(${((i * 41) % 50) - 25}) scale(.8)`}>
          <g className="rise" style={wait(0.2 + ((i * 7) % 23) * 0.04)}><Cap fill={i % 3 ? C.navy : C.paper} /></g>
        </g>
      ))}
    </>
  );
}

export const scenes = { suit: Suit, shirt: Shirt, stores: Stores, pay: Pay, caps: Caps };

export function Backdrop() {
  return (
    <>
      <rect x="-200" y="250" width="1200" height="900" fill={C.sand} />
      <path d="M-200 420h1200" stroke={C.navy} strokeWidth="13" />
      {([[-20, C.teal], [96, C.paper], [700, C.gold], [812, C.teal]] as const).map(([x, fill], i) => <At key={x} x={x} y={470} s={1.1} className="hang" d={i * 0.1}><Hook /><Tee fill={fill} /></At>)}
      {range(12).map((i) => <path key={i} d={`M${-200 + i * 100}-100h100v300a50 46 0 0 1-100 0z`} fill={i % 2 ? C.paper : C.gold} />)}
    </>
  );
}
