import { useSyncExternalStore } from "react";

/** Whether the sky is being drawn. "still" means pictures stand in for it. */
type Status = "waiting" | "drawn" | "still";
let status: Status = "waiting";
const listeners = new Set<() => void>();
export const setFlightStatus = (next: Status) => {
  if (next === status) return;
  status = next;
  listeners.forEach((tell) => tell());
};
const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => listeners.delete(tell);
};
export const useFlightStatus = () => useSyncExternalStore<Status>(subscribe, () => status, () => "waiting");
