import type { ReactNode } from "react";

/** A class someone teaches. Check it each term: `where` gives the course number
    and `art` picks a picture below. */
export type Taught = { title: string; where: string; text: string; url: string; art: "table" | "cells" | "models" | "network" | "peaks" };

/* Scott Page's, from speakerProfiles.ts, as listed in December 2026. */
export const pageClasses: Taught[] = [
  { title: "Seminar in Organizational Studies", where: "Ross, MO 840", text: "Visiting scholars share new research. Ross lists Page for Fall 2026 and Winter 2027. Seniors can take it for one credit.", url: "https://michiganross.umich.edu/courses/seminar-organizational-studies-9442", art: "table" },
  { title: "Computational Methods in Management", where: "Ross, MO 899", text: "A short doctoral course, taught in rotation since 2023.", url: "https://michiganross.umich.edu/phd/areas-of-study/management-organizations/course-structure", art: "cells" },
  { title: "Model Thinking", where: "Coursera", text: "One problem seen through many models, in about 24 hours. It’s free for U\u2060-\u2060M students.", url: "https://online.umich.edu/courses/model-thinking/", art: "models" },
  { title: "Understanding Complexity", where: "The Great Courses", text: "Twelve lectures on how markets, companies and ecosystems behave.", url: "https://shop.thegreatcourses.com/understanding-complexity", art: "network" },
  { title: "The Hidden Factor", where: "The Great Courses", text: "Twenty-four lectures on why groups gain from people who think differently.", url: "https://shop.thegreatcourses.com/the-hidden-factor-why-thinking-differently-is-your-greatest-asset", art: "peaks" },
];

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/* A cut paper picture for each class, on a 240 by 180 sheet. */

/** Rule 90, where each cell looks only at its two neighbours. */
function cells() {
  let row = range(17).map((i) => i === 8);
  const out: ReactNode[] = [];
  for (const y of range(8)) {
    row.forEach((on, x) => on && out.push(<rect key={`${x}-${y}`} x={20 + x * 12} y={43 + y * 12} width="10" height="10" rx="2" fill={(x * 3 + y * 5) % 7 === 0 ? "#fffdf6" : "#0a3658"} />));
    row = row.map((_, i) => !!row[i - 1] !== !!row[i + 1]);
  }
  return out;
}

const chairs = range(9).map((i) => (i * 40 - 90) * (Math.PI / 180));
const nodes = [[44, 58, 7], [84, 30, 6], [98, 84, 15], [58, 126, 9], [122, 146, 7], [150, 50, 10], [168, 108, 12], [206, 72, 7], [204, 142, 8]];
const ties = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4], [2, 4], [2, 5], [2, 6], [5, 6], [5, 7], [6, 7], [6, 8], [4, 6], [1, 5]];
const facts = [[38, 138], [68, 127], [98, 122], [124, 88], [148, 58], [178, 54], [206, 44]];

const art: Record<Taught["art"], [ground: string, picture: ReactNode]> = {
  table: ["#e8c57e", <>
    {chairs.map((a, i) => <circle key={a} cx={120 + Math.cos(a) * 66} cy={90 + Math.sin(a) * 66} r="13" fill={i === 0 ? "#0a3658" : i % 3 === 1 ? "#fffdf6" : "#1a5651"} />)}
    <circle cx="120" cy="90" r="47" fill="#0a3658" />
    {chairs.slice(1).map((a) => <rect key={a} x={-6} y={-4.5} width="12" height="9" rx="1" fill="#fffdf6" transform={`translate(${120 + Math.cos(a) * 35} ${90 + Math.sin(a) * 35}) rotate(${(a * 180) / Math.PI + 90})`} />)}
  </>],
  cells: ["#9fd3cc", cells()],
  models: ["#1a5651", <>
    <path d="M22 158 L218 26" stroke="#e8c57e" />
    <path d="M22 136 C122 136 96 50 218 48" stroke="#67b8b3" />
    <path d="M22 112 C56 170 92 158 122 104 S184 20 218 74" stroke="#9fd3cc" />
    {facts.map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" fill="#fffdf6" stroke="#1a5651" strokeWidth="3" />)}
  </>],
  network: ["#0a3658", <>
    {ties.map(([a, b]) => <path key={`${a}-${b}`} d={`M${nodes[a][0]} ${nodes[a][1]} L${nodes[b][0]} ${nodes[b][1]}`} stroke="#9fd3cc" strokeWidth="1.75" />)}
    {nodes.map(([x, y, r], i) => <circle key={x} cx={x} cy={y} r={r} fill={i % 3 === 2 ? "#e8c57e" : i % 3 ? "#9fd3cc" : "#fffdf6"} />)}
  </>],
  peaks: ["#ead69f", <>
    <path d="M96 180 C124 180 138 36 164 36 S204 180 240 180Z" fill="#d2a54b" />
    <path d="M0 180 V150 C22 142 34 84 58 84 S96 150 122 150 164 112 188 112 218 140 240 146 V180Z" fill="#1a5651" />
    <path d="M0 180 V166 C40 158 58 138 86 138 S150 168 184 164 224 156 240 160 V180Z" fill="#0a3658" />
    <path d="M58 84 V60 M164 36 V12" stroke="#0a3658" strokeWidth="2.5" />
    <path d="M58 60 L76 66 58 73Z M164 12 L182 18 164 25Z" fill="#fffdf6" />
  </>],
};

/** What someone teaches. The whole card is the link. */
export function ClassList({ items }: { items: Taught[] }) {
  return (
    <ul className="classes">
      {items.map(({ title, where, text, url, art: name }) => (
        <li key={title}>
          <svg viewBox="0 0 240 180" fill="none" strokeWidth="4" strokeLinecap="round" aria-hidden="true" style={{ background: art[name][0] }}>{art[name][1]}</svg>
          <div>
            <h3><a href={url}>{title}</a></h3>
            <small>{where}</small>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
