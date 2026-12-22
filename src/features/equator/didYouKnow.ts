import { week } from "./opportunityPicks.ts";

// Lesser-known U-M disability resources. Four lead the page each week and the
// rest wait below. To add one, read its official page first, then put it
// anywhere in the list. Checked on 2026-12-22.
export type Known = {
  id: string;
  fact: string;
  detail: string;
  link: string;
  url: string;
  /** Last day it is worth showing. */
  until?: string;
};

const SSD = "https://studentaccessibility.umich.edu";
const LIB = "https://www.lib.umich.edu";

export const known: Known[] = [
  { id: "pass", fact: "U-M runs weekly study sessions for students with disabilities.", detail: "A peer academic coach helps everyone stay accountable. Request forms open in the second week of each semester.", link: "Peer Assisted Study Sessions", url: `${SSD}/asap-home` },
  { id: "retrieval", fact: "The library will pull books off the shelf for you.", detail: "Ask U-M Library staff for help. They can also deliver library materials.", link: "Library retrieval and delivery", url: `${LIB}/about-us/about-library/accessibility/accessibility-support/` },
  { id: "sports", fact: "You don’t need a disability to play wheelchair basketball.", detail: "U-M Adaptive Sports and Fitness is open to all students. It also has rugby and tennis.", link: "U-M Adaptive Sports teams", url: "https://www.umadaptivesports.com/" },
  { id: "readwrite", fact: "A tool that reads text aloud is free at U-M.", detail: "Everyone at U-M can use Read&Write, which also helps with writing.", link: "Get Read&Write at U-M", url: `${SSD}/assistive-technology` },

  { id: "carrels", fact: "You can check out a key to a private carrel.", detail: "Students connected with SSD can show an MCard at the Hatcher North information desk. The carrels aren’t wheelchair accessible and the floors lack automatic doors.", link: "Hatcher Library study carrels", url: `${LIB}/visit-and-study/study-spaces/quiet-study-spaces/hatcher-south-designated-ssd-carrels` },
  { id: "parking", fact: "A state disability placard gets you a free U-M parking permit.", detail: "A state disability plate works too. Either one qualifies you for a Blue permit.", link: "U-M Blue parking permits", url: "https://ltp.umich.edu/parking/accessible-parking/" },
  { id: "app", fact: "You can report a broken elevator with a photo.", detail: "The Access U-M app also takes reports about doors and websites. You can stay anonymous.", link: "Access U-M app", url: "https://disability.umich.edu/resources/access-app/" },
  { id: "neilsen", fact: "A spinal cord injury scholarship can cover your tuition.", detail: "Neilsen Scholars get in-state tuition and fees plus $16,000 a year for housing and basic support. Undergraduate and master’s students apply by February 26, 2027.", link: "Neilsen Scholarship details", url: `${SSD}/scholarships`, until: "2027-02-26" },

  { id: "knox", fact: "Shapiro Library has a quiet lab with reclining chairs.", detail: "Students connected with SSD can use an MCard to enter Knox Center in Room 2064. It also has adjustable-height desks and personal lockers.", link: "Knox Center in Shapiro", url: "https://accessibility.umich.edu/contact-services/assistive-tech-support/knox-center" },
  { id: "funding", fact: "SSD funding can go toward equipment, clubs and activities.", detail: "Apply any time. Applications aren’t processed in April, August or December.", link: "SSD disability funding", url: `${SSD}/scholarships` },
  { id: "bookshare", fact: "Textbooks can be free if print is hard to read.", detail: "Bookshare offers accessible ebooks and textbooks to U.S. students whose disability affects reading print.", link: "Bookshare accessible books", url: "https://www.bookshare.org/" },
  { id: "lanyard", fact: "A lanyard can tell airport staff about a hidden disability.", detail: "Detroit Metro Airport has Sunflower lanyards. Order yours at least ten business days before you fly.", link: "Detroit Metro Sunflower lanyards", url: "https://www.metroairport.com/accessibility-services/" },

  { id: "sensory", fact: "You can borrow a weighted lap pad for a day.", detail: "Pick up a pad or a sensory kit at the Shapiro lobby or the Art, Architecture and Engineering Library.", link: "Library sensory item loans", url: `${LIB}/find-borrow-request/borrow-and-return/check-out-special-items-and-equipment` },
  { id: "paratransit", fact: "Free rides are available if you can’t use campus buses.", detail: "SSD approves students for weekday curb-to-curb service. Once approved, book one business day ahead.", link: "U-M paratransit rides", url: "https://ltp.umich.edu/campus-transit/paratransit/" },
  { id: "injury", fact: "SSD can help with a broken arm or concussion.", detail: "Support covers temporary injuries. You can meet with an SSD coordinator before you have paperwork.", link: "SSD temporary injury support", url: `${SSD}/documentation` },
  { id: "caregivers", fact: "Students who care for someone with a disability can win a scholarship.", detail: "Central Student Government offers it. Nominate yourself or someone else in the fall.", link: "Student government caregiver scholarship", url: `${SSD}/scholarships` },

  { id: "adss", fact: "Graduate students have their own weekly study session.", detail: "Advanced Degree Study Sessions are peer-led and for graduate and PhD students. Request forms open in the second week of each semester.", link: "Advanced Degree Study Sessions", url: `${SSD}/asap-home` },
  { id: "modules", fact: "You can work on time management at your own pace.", detail: "These Canvas modules also cover organization and prioritizing tasks. They’re for students connected with SSD.", link: "Self-paced Canvas modules", url: `${SSD}/asap-home` },
  { id: "furniture", fact: "SSD can arrange adaptive furniture in your classroom or lab.", detail: "Ask your SSD coordinator for a referral to the specialist who arranges it.", link: "SSD adaptive furniture help", url: `${SSD}/node/74` },
  { id: "miable", fact: "You can save money without losing SSI or Medicaid.", detail: "A MiABLE account lets you keep your eligibility while you save.", link: "MiABLE savings accounts", url: "https://www.michigan.gov/miable" },
];

const SHOWN = 4;

/** This week's four and the rest. New picks every Monday, the same for everyone. */
export function thisWeeksPicks(now = new Date()) {
  const live = known.filter((k) => !k.until || now < new Date(`${k.until}T23:59:59`));
  const start = Math.max(0, week(now)) * SHOWN;
  const picks = Array.from({ length: SHOWN }, (_, i) => live[(start + i) % live.length]);
  return { picks, rest: live.filter((k) => !picks.includes(k)) };
}
