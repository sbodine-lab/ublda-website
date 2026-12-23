import { daysUntil, week } from "./calendarDay.ts";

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

  { id: "deafclinic", fact: "A Michigan Medicine clinic is built for Deaf patients.", detail: "The Deaf Health Clinic in Dexter gives primary care to Deaf and hard of hearing people. Visits can be in person or virtual.", link: "Michigan Medicine Deaf Health Clinic", url: "https://medschool.umich.edu/department-news/deaf-health-clinic-first-its-kind-michigan-care-deaf-and-hard-hearing-patients" },
  { id: "rosscounselor", fact: "Ross has its own mental health counselors.", detail: "Two counselors from Counseling and Psychological Services have offices in the Kresge building. Email one of them to get a scheduling link.", link: "U-M embedded counselors", url: "https://uhc.umich.edu/embedded-counselors" },
  { id: "parkpass", fact: "National parks can be free for life if you have a disability.", detail: "The Access Pass is for U.S. citizens and permanent residents with a permanent disability. It also covers passengers where parks charge per vehicle.", link: "National parks Access Pass", url: "https://store.usgs.gov/access-pass" },
  { id: "trailchair", fact: "You can reserve a trailchair at Matthaei Botanical Gardens.", detail: "Ask in person or call ahead. Regular wheelchairs are at the information desk and admission is free.", link: "Matthaei accessibility", url: "https://mbgna.umich.edu/accessibility" },

  { id: "talkingbooks", fact: "Dyslexia can qualify you for free audiobooks by mail.", detail: "The Ann Arbor District Library runs this Washtenaw County service. It also covers people who can’t read standard print or hold a book.", link: "Washtenaw talking books", url: "https://aadl.org/wlbpd" },
  { id: "ptvisit", fact: "Your first physical therapy visit at U-M is free.", detail: "Enrolled students need an order from a health professional in Michigan. Follow-up visits are $20.", link: "U-M physical therapy", url: "https://uhc.umich.edu/physical-therapy-sports-medicine" },
  { id: "carryon", fact: "Assistive devices don’t count toward your carry-on limit.", detail: "Airlines must let you bring them in the cabin at no charge when safety rules allow. This includes medical devices and medication you need for a disability.", link: "Airline passenger disability rights", url: "https://www.transportation.gov/airconsumer/disabilitybillofrights" },
  { id: "asl", fact: "ASL can count as your LSA language.", detail: "The Residential College’s fourth-semester course may fulfill the LSA requirement. RCASL 100 comes first.", link: "Residential College ASL", url: "https://lsa.umich.edu/rc/curriculum/languages/asl.html" },

  { id: "wellnesszone", fact: "The Michigan Union has light therapy and massage chairs.", detail: "The Student Life Wellness Zone also has yoga and meditation tools. Pierpont Commons has one too.", link: "Student Life Wellness Zone", url: "https://uunions.umich.edu/service/caps-wellness-zone" },
  { id: "freesticker", fact: "A yellow sticker lets some Michigan drivers park free at meters.", detail: "It goes on a permanent blue placard and needs a medical professional’s sign-off. You qualify if you can’t do tasks such as putting coins in a meter.", link: "Michigan disability parking", url: "https://www.michigan.gov/sos/vehicle/disability-parking" },
  { id: "slides", fact: "Google Slides can caption you while you present.", detail: "Your words appear at the bottom of the screen as you talk. You need a microphone, an internet connection and Chrome, Edge or Safari.", link: "Google Slides captions", url: "https://support.google.com/docs/answer/9109474" },
  { id: "noproof", fact: "U-M’s assistive technology evaluation needs no proof.", detail: "It’s free for current U-M community members who aren’t covered by SSD or staff services. Students with SSD can ask their coordinator.", link: "Assistive technology consultations", url: "https://accessibility.umich.edu/contact-services/assistive-tech-support/consultations" },

  { id: "trackchairs", fact: "Michigan state parks lend track chairs for free.", detail: "Most are first come, first served. Waterloo Recreation Area takes reservations by phone.", link: "State park track chairs", url: "https://www.michigan.gov/dnr/about/accessibility/track-chairs" },
  { id: "aidbudget", fact: "Your financial aid budget can include disability costs.", detail: "Federal rules allow for equipment, supplies, transportation and personal assistance that other agencies don’t cover. Ask the Office of Financial Aid what to document.", link: "Federal aid budget rules", url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook/2026-2027/vol3/ch2-cost-attendance-budget" },
  { id: "umma", fact: "U-M’s art museum has noise-cancelling headphones for visitors.", detail: "Sensory kits also have fidget tools and light-filtering glasses. Wheelchairs and walkers are at check-in and admission is free.", link: "Visit the U-M Museum of Art", url: "https://umma.umich.edu/visit/" },
  { id: "stadium", fact: "Staff can bring you to your Michigan Stadium seat by wheelchair.", detail: "Ask any event team member for the free service. Free shuttles with wheelchair-accessible vehicles also run before and after each game.", link: "Michigan Stadium accessibility guide", url: "https://mgoblue.com/sports/2022/8/23/michigan-stadium-guide-for-guests-with-a-disability" },

  { id: "remediation", fact: "The library can make a book or video accessible for you.", detail: "SSD confirms that students qualify. The library aims to send the accessible copy within one to two weeks.", link: "Accessible library materials", url: "https://www.lib.umich.edu/find-borrow-request/request-accessibility-remediation-support-library-materials" },
  { id: "studentpay", fact: "SSI doesn’t count some of what students earn.", detail: "If you’re under 22 and in school regularly, up to $10,080 of your 2027 earnings won’t count. The monthly limit is $2,500.", link: "SSI student earnings rule", url: "https://www.ssa.gov/redbook/eng/student-earned-income-exclusion.htm", until: "2027-12-31" },
  { id: "letstalk", fact: "You can drop in on a U-M counselor without an appointment.", detail: "Let’s Talk visits are free and last 15 to 20 minutes. They’re for non-urgent concerns.", link: "Let’s Talk drop-in counseling", url: "https://uhc.umich.edu/non-urgent-drop-option-lets-talk" },
  { id: "diaglasses", fact: "Detroit’s art museum lends glasses to colorblind visitors.", detail: "The Detroit Institute of Arts also lends wheelchairs, scooters and sensory bags. All of them are free while supplies last.", link: "Detroit Institute of Arts accessibility", url: "https://dia.org/visit/accessibility" },

  { id: "strobe", fact: "Your dorm room can have a strobe light fire alarm.", detail: "SSD reviews housing requests from students with disabilities or chronic conditions. Other options include air conditioners and single rooms.", link: "U-M housing accommodations", url: "https://housing.umich.edu/additional-living-options/" },
  { id: "maps", fact: "Google Maps can find a wheelchair-accessible transit route.", detail: "Choose Directions, then Transit, then Options. Pick the wheelchair-accessible route setting.", link: "Google Maps accessible routes", url: "https://support.google.com/maps/answer/9882117?hl=en" },
  { id: "vocrehab", fact: "A state agency can help pay for college.", detail: "Michigan Rehabilitation Services helps eligible people with disabilities prepare for work. It can cover courses, books and tools after other funding is used.", link: "Michigan Rehabilitation Services", url: "https://www.michigan.gov/leo/bureaus-agencies/mrs/individuals/individualized-services" },
  { id: "policealert", fact: "A free note can tell Michigan police how you communicate.", detail: "Drivers who are Deaf, hard of hearing or autistic can add it to their state record. It’s confidential and needs a provider’s certification.", link: "Communication impediment designation", url: "https://www.michigan.gov/sos/resources/news/2026/07/09/video-secretary-benson-recognizes-5-years-of-communication-impediment-designation" },

  { id: "jaws", fact: "The JAWS screen reader is free on U-M’s public computers.", detail: "You’ll find it at campus computing sites. Knox Center also has free software that turns text into braille.", link: "SSD assistive technology list", url: "https://studentaccessibility.umich.edu/assistive-technology" },
  { id: "able46", fact: "ABLE savings accounts opened to more people in 2026.", detail: "Your disability can now have started any time before age 46. The change took effect on January 1, 2026.", link: "Social Security ABLE guide", url: "https://www.ssa.gov/ssi/spotlights/spot-able.html" },
  { id: "tryout", fact: "You can try adaptive sports in Ann Arbor for free.", detail: "U-M Adaptive Sports and Fitness runs weekly drop-in sessions for the community. Equipment is provided.", link: "U-M Adaptive Sports drop-ins", url: "https://record.umich.edu/articles/u-m-adaptive-sports-fitness-levels-the-playing-field/" },
  { id: "gfpantry", fact: "Four U-M dining halls have locked gluten-free pantries.", detail: "They’re in South Quad, East Quad, Mosher-Jordan and Bursley. Watch the video on the dining page to get access.", link: "U-M dining allergy help", url: "https://dining.umich.edu/about-our-food/allergies-special-diets/" },

  { id: "personalvoice", fact: "An iPhone can speak in a copy of your own voice.", detail: "Personal Voice reads what you type aloud through Live Speech. You record the voice yourself on a supported device.", link: "Apple Personal Voice", url: "https://support.apple.com/en-us/104993" },
  { id: "knoxfund", fact: "A U-M fund pays for technology other SSD funding doesn’t cover.", detail: "It’s open to students registered with SSD who need technology accommodations. Any type of disability qualifies.", link: "Knox Memorial Fund", url: "https://accessibility.umich.edu/contact-services/assistive-tech-support/the-knox-fund" },
  { id: "ballot", fact: "You can mark a Michigan absentee ballot with your screen reader.", detail: "Voters who can’t fill out a paper ballot privately on their own can request an electronic one. Print it and return it to your clerk.", link: "Michigan accessible voting", url: "https://www.michigan.gov/sos/resources/accessibility-and-accommodations" },
  { id: "umsasl", fact: "You can request ASL interpretation for a UMS concert.", detail: "Give the University Musical Society three weeks’ notice. Listening devices are at every venue.", link: "UMS accessibility", url: "https://ums.org/visit/accessibility/" },

  { id: "amtrak", fact: "Amtrak takes 10% off for adults with disabilities.", detail: "A companion who helps you travel gets the same discount.", link: "Amtrak disability discount", url: "https://www.amtrak.com/customers-with-disabilities-discounts" },
  { id: "activists", fact: "A 1971 student committee came before U-M’s disability office.", detail: "Student government created the Committee on Aid to Disabled Students. The office opened two years later and took its current name in 1989.", link: "U-M disability office history", url: "https://michiganintheworld.history.lsa.umich.edu/dangerousexperiment/exhibits/show/fightingforchange/services-for-students-with-dis" },
  { id: "soundalerts", fact: "An Android phone can tell you when someone knocks.", detail: "Sound Notifications also listens for smoke alarms, doorbells and running water. The audio stays on your device.", link: "Android Sound Notifications", url: "https://support.google.com/accessibility/android/answer/10092548?hl=en" },
  { id: "wesleysmith", fact: "U-M has a scholarship for Deaf and hard of hearing students.", detail: "The Wesley Smith Award gives undergraduates $500 or more. Applications are due in the fall and include an essay.", link: "SSD scholarships", url: "https://studentaccessibility.umich.edu/scholarships" },

  { id: "kayak", fact: "Gallup Park has a kayak launch with a boarding bench.", detail: "Rollers and rails help you glide on and off the water. Canoe livery staff can help.", link: "Accessible paddling at Gallup Park", url: "https://www.a2gov.org/media/4jxaotfs/accessiblekayaking.pdf" },
  { id: "wrp", fact: "A federal hiring program recruits students with disabilities.", detail: "The Workforce Recruitment Program puts you in a database that federal managers use to hire. You must be a U.S. citizen and eligible for Schedule A hiring.", link: "Workforce Recruitment Program", url: "https://www.dol.gov/agencies/odep/wrp/students" },
  { id: "dsminor", fact: "You can minor in Disability Studies at U-M.", detail: "It has no prerequisites and takes at least 15 credits. Students outside LSA should see their own advisor first.", link: "Disability Studies minor", url: "https://lsa.umich.edu/english/undergraduate/disability-studies-minor.html" },
  { id: "microsoft", fact: "Microsoft has tech support in ASL.", detail: "Call the Disability Answer Desk by videophone on weekdays. It also takes voice calls every day.", link: "Microsoft Disability Answer Desk", url: "https://www.microsoft.com/en-us/accessibility/disability-answer-desk" },
];

const SHOWN = 4;
const EARLIER = 4;
const monday = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/** One week's four. A listing past its last day gives its place to the one
    half a round away, so no other week moves. */
const picksFor = (w: number, now: Date) =>
  Array.from({ length: SHOWN }, (_, i) => {
    const at = w * SHOWN + i;
    const live = (k: Known) => !k.until || daysUntil(k.until, now) >= 0;
    let k = known[at % known.length];
    for (let step = known.length / 2; !live(k); step += SHOWN) k = known[(at + step) % known.length];
    return k;
  });

/** This week's four and the weeks before it, newest first. New every Monday
    and the same for everyone. */
export function thisWeeksPicks(now = new Date()) {
  const w = Math.max(0, week(now));
  const since = (n: number) => monday.format(new Date(Date.parse("2026-12-21") + n * 7 * 86_400_000));
  const earlier = Array.from({ length: Math.min(w, EARLIER) }, (_, i) => ({ since: since(w - 1 - i), picks: picksFor(w - 1 - i, now) }));
  return { week: w, since: since(w), picks: picksFor(w, now), earlier };
}
