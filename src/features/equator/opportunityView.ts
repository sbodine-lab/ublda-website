import { daysUntil } from "./calendarDay";
import { readHash, readParams } from "./search";
import {
  allOpportunities, calendarFile, countdown, dueBy, fields, notOpen, oldTypes, types, type Opportunity,
} from "./opportunityList";

export type Who = "" | "everyone" | "disability";
export const whoOptions: [Who, string][] = [
  ["", "All"],
  ["everyone", "No disability required"],
  ["disability", "For people with disabilities"],
];

/** What someone has asked to see. All of it is in the address, so a view can be shared. */
export type View = { q: string; field: string; type: string; who: Who; michigan: boolean; open: boolean; paid: boolean };
export const everything: View = { q: "", field: "", type: "", who: "", michigan: false, open: false, paid: false };
export function readView(): View {
  const p = readParams();
  const field = p.get("field") ?? "";
  const type = oldTypes[p.get("in") ?? ""] ?? p.get("in") ?? "";
  const who = p.get("who");
  return {
    q: p.get("q") ?? "",
    field: fields.includes(field) ? field : "",
    type: types.includes(type) ? type : "",
    who: who === "everyone" || who === "disability" ? who : "",
    michigan: p.get("um") === "1" || p.get("in") === "Here at Michigan",
    open: p.get("open") === "1",
    paid: p.get("paid") === "1",
  };
}
/** The Saved view is this browser's own, so it stays out of the address. */
export const inSaved = () => Boolean((history.state as { saved?: boolean } | null)?.saved);
/** /opportunities#program-id opens that write-up, even after the listing has left the page. */
export const inHash = () => allOpportunities.find((o) => o.id === readHash()) ?? null;

/** Days left, only once a deadline is within a month. */
export function nearing(o: Opportunity) {
  const by = dueBy(o);
  return by && !notOpen(o) && daysUntil(by) <= 30 ? countdown(by) : "";
}

/** Saves these listings' dates as a calendar file. */
export function download(list: Opportunity[], name: string) {
  const url = URL.createObjectURL(new Blob([calendarFile(list)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${name}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
