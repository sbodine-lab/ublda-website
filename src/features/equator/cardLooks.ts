import { initials as initialsOf } from "../../lib/siteForms";

/** Colours from the ground outward. The membership card is white and the
    consulting card is black. */
export const looks = {
  membership: {
    ground: "#ffffff",
    tones: [
      ["#f0dcb1", "#d2a54b", "#67b8b3", "#0a3658"],
      ["#b0d9cf", "#b0d9cf", "#67b8b3", "#0a3658"],
      ["#b0d9cf", "#67b8b3", "#0a3658", "#0a3658"],
      ["#b0d9cf", "#67b8b3", "#f0dcb1", "#d2a54b"],
    ],
  },
  consulting: {
    ground: "#0c1014",
    tones: [
      ["#1a5651", "#67b8b3", "#f0dcb1", "#d2a54b"],
      ["#0a3658", "#67b8b3", "#b0d9cf", "#faf9f6"],
      ["#6b4a12", "#d2a54b", "#d2a54b", "#f0dcb1"],
      ["#0a3658", "#67b8b3", "#d2a54b", "#d2a54b"],
    ],
  },
};
export const years = ["First-year", "Sophomore", "Junior", "Senior"];
export const memberTone = (name: string) => {
  const initials = initialsOf(name);
  return initials ? [...initials].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4 : 1;
};
/** The colours of a member's card, for its picture. */
export const memberColors = (name: string) => looks.membership.tones[memberTone(name)];
/** Names with a long word are set smaller. */
export const isLong = (name: string) => name.split(/[\s-]+/).some((word) => word.length > 11);
