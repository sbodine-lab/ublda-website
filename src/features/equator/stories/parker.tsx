/* eslint-disable react-refresh/only-export-components */
import { At, C, Chair, Ground, House, Person, Trace, Tree, range, wait, type SceneProps } from "./kit";

function Flat() {
  return (
    <>
      <Ground y={660} fill={C.navy} />
      <g fill={C.sand}><rect x="-120" y="330" width="230" height="330" /><rect x="620" y="280" width="330" height="380" /></g>
      <g className="grow">
        <rect x="190" y="130" width="360" height="530" fill={C.olive} /><rect x="172" y="104" width="396" height="36" fill={C.navy} />
        <path d="M210 660V170h136v490z" fill={C.sand} />
        {range(3).map((r) => (
          <g key={r} transform={`translate(0 ${188 + r * 156})`}>
            <path d="M228 0h42v92h-42zM284 0h42v92h-42z" fill={C.teal} />
            {r < 2 && <><rect x="392" width="58" height="92" fill={C.paper} /><rect x="466" width="58" height="92" fill={C.paper} /></>}
          </g>
        ))}
        <path d="M414 660V528a42 42 0 0 1 84 0v132z" fill={C.navy} /><circle cx="484" cy="600" r="7" fill={C.gold} />
        <path d="M398 660h116v-16H398z" fill={C.paper} />
      </g>
      {/* Pooled savings */}
      {[[596, 6], [662, 9], [728, 4]].map(([x, n], k) => range(n).map((i) => (
        <g key={k + "-" + i} className="drop" style={wait(0.4 + (k * 3 + i) * 0.06)}><ellipse cx={x} cy={650 - i * 21} rx="31" ry="12" fill={C.navy} /><ellipse cx={x} cy={643 - i * 21} rx="31" ry="12" fill={C.teal} /></g>
      )))}
    </>
  );
}

function Four() {
  return (
    <>
      <circle cx="640" cy="170" r="70" fill={C.sand} />
      <Ground y={600} fill={C.navy} /><Ground y={650} fill={C.olive} />
      {range(4).map((i) => (
        <g key={i} transform={`translate(${112 + i * 192} 606) scale(1.08)`}>
          <g className="grow" style={wait(i * 0.25)}><House wall={[C.paper, C.sand, C.mint, C.paper][i]} roof={C.navy} pane={C.navy} door={C.pine} />
            <g className="fade" style={wait(0.7 + i * 0.35)} fill={C.gold}><rect x="-52" y="-78" width="24" height="26" /><rect x="28" y="-78" width="24" height="26" /></g></g>
        </g>
      ))}
      <Trace path="M-40 720h880" stroke={C.sand} strokeWidth="8" d={0.4} />
    </>
  );
}

function Lease({ pick }: SceneProps) {
  const dim = (i: number) => ({ className: "part", "data-in": pick === i || (i === 1 && pick === 2) });
  return (
    <>
      <Ground y={650} fill={C.olive} />
      <g transform="translate(70 104) scale(.84)">
      {/* Shell, roof and ramp are the owner's */}
      <g {...dim(0)}>
        <path d="M60 336 390 90l330 246-20 26L390 132 80 362z" fill={C.navy} />
        <path d="M110 340h560v310H110z" fill={C.paper} /><path d="M390 136 126 334h528z" fill={C.sand} />
        <path d="M670 604 860 650H670z" fill={C.gold} /><path d="M676 548 850 592M700 554v54M770 572v54M838 590v50" stroke={C.navy} strokeWidth="7" strokeLinecap="round" />
        <path d="M110 490h560M390 340v310" stroke={C.navy} strokeWidth="10" /><path d="M110 340h560v310H110z" fill="none" stroke={C.navy} strokeWidth="12" />
        {/* Roll-in shower */}
        <path d="M432 486V376h70" stroke={C.teal} strokeWidth="9" fill="none" /><path d="M486 376h36l10 20h-56z" fill={C.teal} />
        {range(4).map((i) => <path key={i} d={`M${484 + i * 13} 406v60`} stroke={C.teal} strokeWidth="5" strokeDasharray="10 9" />)}
        <path d="M420 484h230" stroke={C.gold} strokeWidth="8" />
      </g>
      {/* The people inside, and the support they get */}
      <g {...dim(1)}>
        <g transform="translate(570 476) scale(.62)"><Chair fill={C.pine} wheel={C.navy} /></g>
        <g transform="translate(200 484)"><rect x="-66" y="-44" width="150" height="38" rx="8" fill={C.teal} /><path d="M-66-80V0M84-28V0" stroke={C.navy} strokeWidth="9" /><circle cx="-36" cy="-56" r="17" fill={C.pine} /></g>
        <g transform="translate(212 646) scale(.66)"><Person fill={C.pine} h={118} /></g><g transform="translate(300 646) scale(.66)"><Person fill={C.gold} h={134} /></g>
        <g transform="translate(520 646)"><rect x="-90" y="-66" width="180" height="16" rx="6" fill={C.navy} /><path d="M-70-50V0M70-50V0" stroke={C.navy} strokeWidth="9" /><path d="M-26-66a26 26 0 0 1 52 0z" fill={C.gold} /></g>
      </g>
      {/* Funding arrives at the agency's door */}
      <g {...dim(2)}>
        <path d="M400 806C210 806 90 780 70 700" fill="none" stroke={C.navy} strokeWidth="7" strokeDasharray="2 18" strokeLinecap="round" />
        {[[70, 660], [128, 768], [250, 800]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="36" fill={C.gold} stroke={C.navy} strokeWidth="6" /><path d="M10-11q-20-10-20 3t20 8-20 13M0-21v42" stroke={C.navy} strokeWidth="6" fill="none" strokeLinecap="round" /></g>)}
      </g>
      </g>
    </>
  );
}

/* One mark per home, 900 in all, drawn in rows so the browser moves dozens of
   shapes instead of hundreds. */
const totals = [4, 65, 750, 900];
const tint = (i: number) => (i < 4 ? C.gold : i % 7 === 3 ? C.sand : i % 5 === 1 ? C.paper : C.teal);
const rows = totals.flatMap((end, step) => {
  const start = step ? totals[step - 1] : 0;
  return range(Math.ceil((end - start) / 30)).map((r) => {
    const paths: Record<string, string> = {};
    for (let i = start + r * 30; i < Math.min(end, start + (r + 1) * 30); i++) {
      const shape = `M${13 + (i % 30) * 26} ${22 + Math.floor(i / 30) * 26}l10-9 10 9v11h-20z`;
      paths[tint(i)] = (paths[tint(i)] ?? "") + shape;
    }
    return { step, order: r, paths };
  });
});
function Homes({ pick }: SceneProps) {
  return (
    <>
      {rows.map(({ step, order, paths }) => (
        <g key={step + "-" + order} className="shop" data-in={pick >= step} style={wait(order * 0.04)}>
          {Object.entries(paths).map(([fill, d]) => <path key={fill} d={d} fill={fill} />)}
        </g>
      ))}
    </>
  );
}

function Garden() {
  return (
    <>
      <circle cx="150" cy="170" r="80" fill={C.gold} />
      <g transform="translate(560 470) scale(2.1)"><House wall={C.paper} roof={C.navy} pane={C.teal} door={C.gold} /></g>
      <At x={250} y={480} s={1.3} className="grow"><Tree fill={C.pine} /></At>
      <path d="M-200 470h1200v90H-200z" fill={C.sand} />{range(20).map((i) => <path key={i} d={`M${-90 + i * 54} 556V420l16-18 16 18v136z`} fill={C.sand} stroke={C.navy} strokeWidth="4" />)}
      <Ground y={550} fill={C.pine} />
      {[[40, 690, 330], [430, 690, 330], [160, 830, 480]].map(([x, y, w], b) => (
        <g key={b} transform={`translate(${x} ${y})`}>
          {range(Math.floor(w / 62)).map((i) => (
            <At key={i} x={34 + i * 64} y={-62} className="grow" d={0.3 + (b * 4 + i) * 0.09}>
              <path d={`M0 4v-${62 + ((i * 31 + b * 17) % 40)}`} stroke={C.mint} strokeWidth="8" strokeLinecap="round" />
              <path d="M0-20q-34-4-34-36 34 2 34 36zM0-36q34-4 34-36-34 2-34 36z" fill={C.mint} />
              {(i + b) % 2 === 0 && <circle cy={-70 - ((i * 31 + b * 17) % 40)} r="15" fill={C.gold} />}
            </At>
          ))}
          <rect y="-64" width={w} height="16" fill={C.navy} /><rect y="-48" width={w} height="60" fill={C.gold} /><path d={`M0-18h${w}`} stroke={C.navy} strokeWidth="4" />
        </g>
      ))}
    </>
  );
}

export const scenes = { flat: Flat, four: Four, lease: Lease, homes: Homes, garden: Garden };

export function Backdrop() {
  return (
    <>
      <circle cx="640" cy="170" r="80" fill={C.sand} />
      {([[-10, 440, 1.5], [220, 400, 1.3], [470, 380, 1.4], [760, 430, 1.6]] as const).map(([x, y, s], i) => <At key={x} x={x} y={y} s={s} className="grow" d={i * 0.08}><House wall={[C.mint, C.paper, C.sand, C.paper][i]} roof={C.navy} /></At>)}
      <rect x="-200" y="430" width="1200" height="700" fill={C.olive} />
      {([[60, 650, 1.9], [730, 660, 2]] as const).map(([x, y, s], i) => <At key={x} x={x} y={y} s={s} className="grow" d={0.3 + i * 0.1}><House wall={i ? C.sand : C.paper} roof={C.navy} /></At>)}
      <rect x="-200" y="650" width="1200" height="500" fill={C.navy} />
    </>
  );
}
