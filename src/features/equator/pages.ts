import { createElement } from "react";
import { isClubPath } from "../../lib/publicRoutes";
import { page } from "./pageLoading";
import { recaps } from "./recaps";

/* Each page's code is its own file, so the first page opens sooner. The home
   page is not here because it comes with the shell. scripts/prepare-github-pages.mjs
   preloads the right file from each page's HTML. */
const at = page<{ path: string }>;
const editions = () => import("./Editions");
const speakers = () => import("./Speakers");
const consulting = () => import("../../pages/Consulting");

const Consulting = at(() => consulting().then((m) => m.default));
export const ConsultingFooter = page(() => consulting().then((m) => m.ConsultingFooter));
const SpeakerPage = at(() =>
  speakers().then(({ SpeakerPage }) => ({ path }) => createElement(SpeakerPage, { id: path.slice("/speakers/".length) })),
);
const EventRecap = at(() => import("./EventRecap").then((m) => m.EventRecap));

const PAGES = {
  "/about": at(() => import("./About").then((m) => m.About)),
  "/accessibility": at(() => import("./Accessibility").then((m) => m.Accessibility)),
  "/community": at(() => import("./Community").then((m) => m.Community)),
  "/contact": at(() => editions().then((m) => m.Contact)),
  "/events": at(() => import("./EventsPage").then((m) => m.EventsPage)),
  "/join": at(() => import("./JoinPage").then((m) => m.JoinPage)),
  "/opportunities": at(() => import("./Opportunities").then((m) => m.Opportunities)),
  "/partnerships": at(() => import("./Partnerships").then((m) => m.Partnerships)),
  "/privacy": at(() => import("./Privacy").then((m) => m.Privacy)),
  "/resources": at(() => import("./Resources").then((m) => m.Resources)),
  "/resources/did-you-know": at(() => import("./DidYouKnow").then((m) => m.DidYouKnow)),
  "/roadmap": at(() => import("./Roadmap").then((m) => m.Roadmap)),
  "/speakers": at(() => speakers().then((m) => m.Speakers)),
  "/team": at(() => editions().then(({ Roster }) => () => createElement(Roster))),
};
const NotFound = at(() => import("./NotFound").then((m) => m.NotFound));

/** The page for an address. Home has none, because it comes with the shell. */
export function pageAt(path: string) {
  if (path === "/") return undefined;
  if (/^\/consulting(\/|$)/.test(path)) return Consulting;
  if (path in recaps) return EventRecap;
  if (path in PAGES) return PAGES[path as keyof typeof PAGES];
  return path.startsWith("/speakers/") && isClubPath(path) ? SpeakerPage : NotFound;
}
