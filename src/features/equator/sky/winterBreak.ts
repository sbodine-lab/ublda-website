import { wanted, WEATHERS } from "./overhead.ts";

// Through U-M's winter break Ross stands in snow and sunshine, whatever the
// weather is. The hour still follows Ann Arbor. Classes begin again on January
// 13, 2027 (ro.umich.edu, Academic Calendar 2026-2027), and that midnight in
// Ann Arbor the real weather comes back by itself.
const FROM = Date.parse("2026-12-19T00:00:00-05:00");
const OVER = Date.parse("2027-01-13T00:00:00-05:00");
export const onBreak = (time: number) => time >= FROM && time < OVER;

/** Whether to show that snow now. Weather picked in the address goes first. */
export function inWinter() {
  const picked = wanted().find((word) => Object.hasOwn(WEATHERS, word));
  return picked ? picked === "winter" : onBreak(Date.now());
}
