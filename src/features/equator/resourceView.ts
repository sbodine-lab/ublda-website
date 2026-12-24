import type { Resource } from "./resourceList";
import type { Contact, Entry } from "./resourceGuides";

/** What someone has searched for, picked and taken off their plan, and whether More situations is open. */
export type Saved = { q?: string; need?: string; added?: string[]; removed?: string[]; more?: boolean };

// Filters that older shared links carry as ?need=.
export const NEEDS: Record<string, string> = {
  start: "New to this",
  urgent: "Help now",
  injury: "Injury or sudden illness",
  barrier: "Something is blocking me",
  money: "Money",
  career: "Jobs and internships",
  exams: "Exams",
  campus: "Housing and events",
};

export const title = (e: Entry) => (e.kind === "guide" ? e.guide.title : e.resource.name);
export const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, "")}`;
export const officeActions = (r: Resource): Contact[] => [{ label: "Visit the website", url: r.url }, ...(r.phone ? [{ label: "", phone: r.phone }] : [])];
