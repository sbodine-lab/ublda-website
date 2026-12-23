/* The events in the scene at the top of /events. The order matches the islands
   in stories/models/events.ts. A new past event needs a row here and an island.
   `blda` marks events that BLDA hosted. We show them without taking credit. */
export const past: { id: string; label: string; line: string; to: string; link: string; ground: string; dark?: boolean; blda?: boolean }[] = [
  { id: "disability-business-opportunity-panel", label: "December panel", line: "Four panelists on hiring, disclosure and who managers see as talented.", to: "/events/december-panel", link: "Read the recap", ground: "#a5d6cf" },
  { id: "lloyd-lewis-arc-thrift", label: "Lloyd Lewis", line: "Running a retail company that employs hundreds of people with intellectual and developmental disabilities.", to: "/events/arc-thrift", link: "Read the recap", ground: "#ebcb8b" },
  { id: "andrew-parker-nestidd", label: "Andrew Parker", line: "Our first fireside chat, on building homes for people with intellectual and developmental disabilities.", to: "/events/nestidd", link: "Read the recap", ground: "#b0d9cf" },
  { id: "rossabilities-conference", label: "BLDA’s RossAbilities", line: "A yearly conference on disability inclusion at work. UBLDA members attended as guests.", to: "/events#rossabilities-conference", link: "Event details", ground: "#0a3658", dark: true, blda: true },
  { id: "adaptive-basketball", label: "BLDA’s adaptive basketball", line: "An afternoon of wheelchair basketball. UBLDA members joined them on the court.", to: "/events#adaptive-basketball", link: "Event details", ground: "#ead69f", blda: true },
];
