import { initials as initialsOf, type Values } from "../../lib/siteForms.ts";

const [mint, teal, navy, gold, sand, green, olive] = ["#b0d9cf", "#67b8b3", "#0a3658", "#d2a54b", "#f0dcb1", "#1a5651", "#8d8839"];

/** What the gradient draws. Five colours run from the ground inward, and
    `grown` is how far they reach toward the words. */
export type Look = { ground: string; shape: Shape; grown: number; colors: string[] };
export type Shape = "corners" | "wave" | "arch" | "circle";

export const years = ["First-year", "Sophomore", "Junior", "Senior"];
/** A member's card grows with each year until it comes full circle. */
const shapes: Shape[] = ["corners", "wave", "arch", "circle"];
/** A name alone starts in these. The deep colours arrive with a major. */
const starts = [
  [sand, gold, gold, sand, teal],
  [mint, teal, teal, mint, sand],
  [sand, gold, teal, teal, mint],
  [mint, teal, gold, gold, sand],
];
/** The initials add a fifth colour in the middle. */
export const majorColors: Record<string, string[]> = {
  Business: [sand, gold, teal, navy],
  "Computer Science": [mint, teal, navy, teal],
  Economics: [teal, navy, gold, gold],
  Psychology: [sand, gold, green, teal],
  Engineering: [gold, navy, navy, teal],
  Information: [mint, teal, teal, navy],
  "Data Science": [mint, green, teal, mint],
  Neuroscience: [mint, teal, green, gold],
  Biology: [mint, green, green, gold],
  "Political Science": [sand, gold, navy, navy],
  Undecided: [mint, teal, navy, gold],
};
/** A major someone types takes one of these by its first letter, so the
    colours hold still while they finish the word. */
const typedColors = [
  [sand, olive, gold, teal],
  [sand, olive, teal, navy],
  [mint, teal, olive, gold],
  [sand, gold, olive, green],
];
const middles = [sand, mint, teal, navy];

const pick = (text: string, count: number) => [...text].reduce((sum, c) => sum + c.codePointAt(0)!, 0) % count;

/** The same answers always give the same card. */
export function memberLook({ name = "", year = "", major = "" }: Values): Look {
  const initials = initialsOf(name);
  const own = major.trim();
  const at = years.indexOf(year);
  let colors = starts[initials ? pick(initials, starts.length) : 1];
  if (own) {
    const four = majorColors[own] ?? typedColors[pick([...own][0].toUpperCase(), typedColors.length)];
    const left = middles.filter((color) => color !== four[3]);
    colors = [...four, left[pick(initials, left.length)]];
  }
  return { ground: "#ffffff", shape: shapes[at] ?? "corners", grown: at < 0 ? 0.55 : own ? 1 : 0.86, colors };
}

/** Black cards for consultants, coloured by year. */
const consultants = [
  ["#1a5651", "#67b8b3", "#f0dcb1", "#d2a54b"],
  ["#0a3658", "#67b8b3", "#b0d9cf", "#faf9f6"],
  ["#6b4a12", "#d2a54b", "#d2a54b", "#f0dcb1"],
  ["#0a3658", "#67b8b3", "#d2a54b", "#d2a54b"],
];
export const consultantLook = ({ year = "" }: Values): Look => ({ ground: "#0c1014", shape: "corners", grown: 1, colors: consultants[Math.max(0, years.indexOf(year))] });

/** The year and major as the card prints them. */
export const studies = ({ year = "", major = "" }: Values) => [year, major.trim()].filter(Boolean);
/** Names with a long word are set smaller. */
export const isLong = (name: string) => name.split(/[\s-]+/).some((word) => word.length > 11);
