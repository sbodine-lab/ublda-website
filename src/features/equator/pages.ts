import { createElement } from "react";
import { isClubPath } from "../../lib/publicRoutes";
import { page } from "./pageLoading";

/* Each page's code is its own file, so the first page opens sooner.
   scripts/prepare-github-pages.mjs preloads the right file from each page's HTML. */
const at = page<{ path: string }>;
const speakers = () => import("./Speakers");
const consulting = () => import("../../pages/Consulting");

const Consulting = at(() => consulting().then((m) => m.default));
export const ConsultingFooter = page(() => consulting().then((m) => m.ConsultingFooter));
/** The banner and invitation for the next event, only loaded while one is coming up. */
export const EventPromo = page(() => import("./EventPromo").then((m) => m.EventPromo));
const SpeakerPage = at(() =>
  speakers().then(({ SpeakerPage }) => ({ path }) => createElement(SpeakerPage, { id: path.slice("/speakers/".length) })),
);
const EventRecap = at(() => import("./EventRecap").then((m) => m.EventRecap));

const PAGES = {
  "/": at(() => import("./Home").then((m) => m.Home)),
  "/about": at(() => import("./About").then((m) => m.About)),
  "/accessibility": at(() => import("./Accessibility").then((m) => m.Accessibility)),
  "/community": at(() => import("./Community").then((m) => m.Community)),
  "/contact": at(() => import("./Contact").then((m) => m.Contact)),
  "/events": at(() => import("./EventsPage").then((m) => m.EventsPage)),
  "/join": at(() => import("./JoinPage").then((m) => m.JoinPage)),
  "/opportunities": at(() => import("./Opportunities").then((m) => m.Opportunities)),
  "/partnerships": at(() => import("./Partnerships").then((m) => m.Partnerships)),
  "/privacy": at(() => import("./Privacy").then((m) => m.Privacy)),
  "/resources": at(() => import("./Resources").then((m) => m.Resources)),
  "/resources/did-you-know": at(() => import("./DidYouKnow.tsx").then((m) => m.DidYouKnow)),
  "/roadmap": at(() => import("./Roadmap").then((m) => m.Roadmap)),
  "/speakers": at(() => speakers().then((m) => m.Speakers)),
  "/team": at(() => import("./Roster").then(({ Roster }) => () => createElement(Roster))),
};
const NotFound = at(() => import("./NotFound").then((m) => m.NotFound));

/** Only warm the primary actions. The Explore menu, catalogs and profiles
    load on pointer, touch or keyboard intent instead of on every visit. */
export const primaryPages = [PAGES["/join"], PAGES["/events"], Consulting];

/** The page for an address. */
export function pageAt(path: string) {
  if (/^\/consulting(\/|$)/.test(path)) return Consulting;
  if (path in PAGES) return PAGES[path as keyof typeof PAGES];
  if (!isClubPath(path)) return NotFound;
  return path.startsWith("/speakers/") ? SpeakerPage : path.startsWith("/events/") ? EventRecap : NotFound;
}
