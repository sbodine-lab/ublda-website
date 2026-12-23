import { page } from "./pageLoading";

/* Each page's code is its own file, so the first page opens sooner. The home
   page is not here because it comes with the shell. scripts/prepare-github-pages.mjs
   preloads the right file from each page's HTML. */
const editions = () => import("./Editions");
const consulting = () => import("../../pages/Consulting");
const speakers = () => import("./Speakers");

export const About = page(() => import("./About").then((m) => m.About));
export const EventsPage = page(() => import("./EventsPage").then((m) => m.EventsPage));
export const JoinPage = page(() => import("./JoinPage").then((m) => m.JoinPage));
export const Consulting = page(() => consulting().then((m) => m.default));
export const ConsultingFooter = page(() => consulting().then((m) => m.ConsultingFooter));
export const Speakers = page(() => speakers().then((m) => m.Speakers));
export const SpeakerPage = page(() => speakers().then((m) => m.SpeakerPage));
export const Roster = page(() => editions().then((m) => m.Roster));
export const Partnerships = page(() => import("./Partnerships").then((m) => m.Partnerships));
export const Contact = page(() => editions().then((m) => m.Contact));
export const Opportunities = page(() => import("./Opportunities").then((m) => m.Opportunities));
export const Resources = page(() => import("./Resources").then((m) => m.Resources));
export const DidYouKnow = page(() => import("./DidYouKnow").then((m) => m.DidYouKnow));
export const EventRecap = page(() => import("./EventRecap").then((m) => m.EventRecap));
export const Community = page(() => import("./Community").then((m) => m.Community));
export const Roadmap = page(() => import("./Roadmap").then((m) => m.Roadmap));
export const Accessibility = page(() => import("./Accessibility").then((m) => m.Accessibility));
export const Privacy = page(() => import("./Privacy").then((m) => m.Privacy));
