// Short guides for the resources page, and the search that finds them. Every
// fact was read on the linked official page on the `checked` date. Offices
// change their hours, phone lines and deadlines, so recheck each source before
// moving a date.
import { campusOrgs } from "./campusOrgs.ts";
import { resources, type Resource } from "./resourceList.ts";
import { matcher, norm, oneOff, searchable, type Searchable } from "./search.ts";

/** One way to act: a page, a phone number or an email address. */
export type Contact = { label: string; url?: string; phone?: string; email?: string;
  /** A number that takes text messages. */
  text?: string };

export type Guide = {
  id: string;
  title: string;
  need: string;
  answer: string;
  /** What to press first. The first one is the main button. */
  actions: Contact[];
  steps: { text: string; links?: Contact[] }[];
  /** A deadline or a limit worth knowing before acting. */
  note?: string;
  /** Last day the note is worth reading, when it is about one term. */
  noteUntil?: string;
  /** Everyday words and phrases people type for this, comma separated. */
  find: string;
  /** Guides people often need at the same time, offered as additions. */
  next?: string[];
  /** Names from resourceList to list under the guide. */
  also: string[];
  sources: string[];
  checked: string;
};

const SSD = "https://studentaccessibility.umich.edu";
export const SSD_FORM = "https://umich-accommodate.symplicity.com/public_accommodation/";
const ACCOMMODATE = "https://umich-accommodate.symplicity.com/";
const checked = "2026-12-21";

export const CRISIS = "crisis-now";
/** Shown on the page before anyone searches. The rest sit under More. */
export const COMMON = [
  "newly-diagnosed",
  "exam-time",
  "letter-ignored",
  "injury-before-exams",
  "elevator-out",
  "evaluation-cost",
  "club-event-access",
  "tell-a-recruiter",
];

export const guides: Guide[] = [
  {
    id: CRISIS,
    title: "I need help right now",
    need: "urgent",
    answer: "If anyone is in danger, call 911 first. U-M counseling (CAPS) and the 988 crisis line answer day and night. For CAPS, press 0 when prompted.",
    actions: [
      { label: "911", phone: "911" },
      { label: "CAPS", phone: "734-764-8312" },
      { label: "988", phone: "988" },
      { label: "988", text: "988" },
    ],
    steps: [
      {
        text: "Deaf and hard of hearing callers can reach 988 in ASL by videophone, text or chat.",
        links: [{ label: "988 in ASL, text or chat", url: "https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/" }],
      },
      {
        text: "To see someone in person at any hour, go to U-M Psychiatric Emergency Services at 1500 E. Medical Center Drive. Emergency department fees apply.",
        links: [{ label: "Psychiatric Emergency Services", phone: "734-936-5900" }],
      },
      {
        text: "When CAPS is open, walk in for urgent counseling on the fourth floor of the Michigan Union.",
        links: [{ label: "All urgent care options", url: "https://uhc.umich.edu/emergencyurgent-care" }],
      },
    ],
    find: "crisis, emergency, urgent, panic, panic attack, ambulance, hospital, danger, suicidal, suicide, 988, 911, psychiatric, overdose, alcohol poisoning, passed out, unconscious, heart attack, psychosis, psychotic, hearing voices, hallucinating, hallucinations, manic",
    also: ["Sexual Assault Prevention and Awareness Center (SAPAC)", "Campus Safety Non-Emergency Line (DPSS)"],
    sources: [
      "https://uhc.umich.edu/emergencyurgent-care",
      "https://uhc.umich.edu/counseling-psychological-services",
      "https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/",
    ],
    checked,
  },
  {
    id: "newly-diagnosed",
    title: "I need accommodations",
    need: "start",
    answer:
      "Register with Services for Students with Disabilities (SSD). You can start at any point in the semester and meet a coordinator before your paperwork is ready.",
    actions: [
      { label: "Start the SSD form", url: SSD_FORM },
      { label: "SSD", phone: "734-763-3000" },
    ],
    steps: [
      { text: "Watch your U-M email for a link to book your welcome meeting, in person or virtual." },
      {
        text: "Bring what you have, such as a clinician’s letter, medical records or an old IEP or 504 plan. If it falls short, ask whether provisional accommodations fit.",
        links: [{ label: "What counts as documentation", url: `${SSD}/documentation` }],
      },
      {
        text: "Once you are approved, request letters for your classes in Accommodate. Your instructors get them by email.",
        links: [{ label: "Request your letters", url: `${SSD}/semesterrequest` }],
      },
    ],
    note: "Start now. Accommodations do not reach back to earlier exams or assignments.",
    find: "accommodation, register, registration, new, diagnosed, diagnosis, just diagnosed, documentation, paperwork, iep, 504, ssd, chronic, illness, disability services, get accommodation, freshman, transfer, late, migraine, epilepsy, seizure, diabetes, crohns, lupus, cancer, long covid, condition, disability, disabled, attendance, absent, absence, missing class, missed class, attend remotely, flexible attendance, remote class, online class, extension, deadline extension, extension assignment, late work, narcolepsy, sleep disorder, pots, arthritis, asthma, ibs, ibd, colitis, fibromyalgia, endometriosis, tourettes, tic, cerebral palsy, multiple sclerosis, schizophrenia, doctor letter, doctor note, retroactive, acomodation, accomadation, chrons, diabetic, epileptic, colorblind, color blind, prosthetic, amputee",
    next: ["exam-time", "club-event-access", "evaluation-cost", "disability-costs"],
    also: ["Services for Students with Disabilities (SSD)", "Accommodate (SSD student portal)", "Academic Support and Access Partnerships (ASAP)"],
    sources: [
      `${SSD}/ssd`,
      `${SSD}/applying-for-accommodations`,
      `${SSD}/documentation`,
      `${SSD}/semesterrequest`,
      `${SSD}/instructor-faq`,
      "https://drive.google.com/file/d/199Qp4GZIlGNLnUHmunHS1pgA6Nq5Aw36/view?usp=sharing",
    ],
    checked,
  },
  {
    id: "exam-time",
    title: "I need extra time on exams",
    need: "exams",
    answer: "Services for Students with Disabilities (SSD) approves extra time and other exam accommodations. Your instructor books the testing center, not you.",
    actions: [
      { label: "Start the SSD form", url: SSD_FORM },
      { label: "How exam accommodations work", url: `${SSD}/student-testing-accommodations` },
    ],
    steps: [
      {
        text: "Already approved? Request your letters again every semester. Your instructors get them by email.",
        links: [{ label: "Open Accommodate", url: ACCOMMODATE }],
      },
      {
        text: "Questions about the center? Call the Testing Accommodation Centers.",
        links: [{ label: "Testing Accommodation Centers", phone: "734-763-1334" }],
      },
    ],
    note: "SSD recommends at least one week of notice for testing accommodations and more for finals.",
    find: "exam, test, testing, quiz, midterm, final, extra time, extended time, more time, time and a half, double time, exam time, extra, extended, quiet room, separate room, testing center, tac, exam accommodation, test accommodation",
    next: ["letter-ignored", "evaluation-cost", "grad-tests", "newly-diagnosed"],
    also: ["Ross: Working with Students with Disabilities", "GMAT, GRE, LSAT and MCAT Accommodations (SSD)"],
    sources: [
      `${SSD}/ssd`,
      `${SSD}/student-testing-accommodations`,
      `${SSD}/semesterrequest`,
      `${SSD}/instructor-faq`,
    ],
    checked,
  },
  {
    id: "injury-before-exams",
    title: "I’m injured",
    need: "injury",
    answer:
      "Services for Students with Disabilities (SSD) supports temporary injuries too, and you can meet with a coordinator before you have paperwork. Contact SSD and your instructors the same day.",
    actions: [
      { label: "the U-M nurse line", phone: "734-764-8320" },
      { label: "Start the SSD form", url: SSD_FORM },
    ],
    steps: [
      { text: "Get medical advice first. A U-M nurse will call you back day or night. Call 911 in an emergency." },
      {
        text: "Already registered with SSD? Add a temporary injury request in Accommodate instead of the form.",
        links: [{ label: "Open Accommodate", url: ACCOMMODATE }],
      },
      {
        text: "Tell each instructor today that you are injured, that you have contacted SSD and which exam or deadline is at risk. If several classes are affected, the Dean of Students Office can help.",
        links: [{ label: "Dean of Students", phone: "734-764-7420" }],
      },
      {
        text: "If only a final exam or paper is left, ask your instructor about an Incomplete. LSA allows it for serious illness. Other schools set their own rules.",
        links: [{ label: "LSA Incomplete rules", url: "https://lsa.umich.edu/lsa/academics/lsa-academic-policies-and-procedures/incompletes.html" }],
      },
    ],
    note: "SSD recommends at least one week of notice for testing accommodations and more for finals.",
    find: "doctor, nurse, injury, injured, hurt, broke, broken, leg, arm, ankle, wrist, hand, foot, knee, back, bone, fracture, sprain, concussion, surgery, operation, crutches, cast, temporary, accident, car accident, hit by car, burned, broke leg, broken leg, broken arm, broke arm, broken wrist, fell, flu, covid, fever, mono, strep, cut finger, cut hand, cut arm, cut leg, stitches, bleeding",
    next: ["exam-time", "ride-on-crutches", "elevator-out", "accessible-parking"],
    also: ["Paratransit (Logistics, Transportation & Parking)"],
    sources: [
      "https://uhc.umich.edu/nurse-advice-phone",
      `${SSD}/documentation`,
      `${SSD}/instructor-faq`,
      `${SSD}/submitting-a-supplemental-request`,
      "https://deanofstudents.umich.edu/student-support/critical-incident-response/academic-concerns/",
      "https://lsa.umich.edu/lsa/academics/lsa-academic-policies-and-procedures/incompletes.html",
    ],
    checked,
  },
  {
    id: "letter-ignored",
    title: "My professor won’t follow my accommodations",
    need: "barrier",
    answer: "Tell your coordinator at Services for Students with Disabilities (SSD) now. Instructors must talk with SSD before denying an accommodation.",
    actions: [
      { label: "SSD", phone: "734-763-3000" },
      { label: "Open Accommodate", url: ACCOMMODATE },
    ],
    steps: [
      { text: "Check in Accommodate that this semester’s letter went out. You request letters again every semester." },
      {
        text: "Ask your professor for a time to talk. No answer or a no? Email your coordinator, listed at the bottom of your letter. Include the date you wrote and the next exam or deadline.",
      },
      {
        text: "If you want help talking with faculty, contact the Dean of Students Office.",
        links: [{ label: "Dean of Students", phone: "734-764-7420" }],
      },
      {
        text: "If you believe this is discrimination, you can report it to the Equity, Civil Rights and Title IX Office (ECRT).",
        links: [
          { label: "ECRT", phone: "734-763-0235" },
          { label: "Report to ECRT", url: "https://ecrt.umich.edu/reporting/" },
        ],
      },
    ],
    note: "Accommodations are not retroactive, so write before the next exam and not after it.",
    find: "professor, prof, instructor, teacher, gsi, faculty, ignoring, ignored, ignore, refuse, refused, wont, denying, letter, accommodation letter, professor wont, professor refuse, professor ignoring, professor accommodation, professor extra time, professor said no, not following",
    next: ["exam-time", "discrimination", "talk-to-someone"],
    also: ["Instructor FAQ on Accommodations (SSD)"],
    sources: [
      `${SSD}/ssd`,
      `${SSD}/instructor-faq`,
      `${SSD}/semesterrequest`,
      "https://drive.google.com/file/d/199Qp4GZIlGNLnUHmunHS1pgA6Nq5Aw36/view?usp=sharing",
      "https://deanofstudents.umich.edu/student-support/critical-incident-response/academic-concerns/",
      "https://ecrt.umich.edu/reporting/",
    ],
    checked,
  },
  {
    id: "ssd-said-no",
    title: "SSD turned down my request",
    need: "barrier",
    answer: "Talk with your coordinator first, then send Services for Students with Disabilities (SSD) a written appeal within 15 business days.",
    actions: [
      { label: "See the appeal steps", url: `${SSD}/appeal` },
      { label: "SSDOffice@umich.edu", email: "SSDOffice@umich.edu" },
    ],
    steps: [
      { text: "Email your SSD coordinator to set up a meeting about the written decision. Explain the barrier you still face and ask what else could solve it." },
      { text: "Still not settled? Email a written appeal to SSD Leadership at SSDOffice@umich.edu. They answer in writing within 15 business days of receiving it." },
      {
        text: "The next step is a written appeal to the ADA Coordinator, also within 15 business days.",
        links: [{ label: "ADACoordinator@umich.edu", email: "ADACoordinator@umich.edu" }],
      },
      {
        text: "For confidential and impartial advice at any stage, talk with the Office of the Student Ombuds.",
        links: [{ label: "Student Ombuds", phone: "734-763-3545" }],
      },
    ],
    find: "appeal, denied, denial, rejected, turned down, ssd denied, ssd said no, ssd rejected, accommodation denied, request denied, decision",
    next: ["discrimination", "talk-to-someone", "evaluation-cost"],
    also: ["Accommodation Appeals Process (SSD)"],
    sources: [`${SSD}/appeal`, "https://ombuds.umich.edu/"],
    checked,
  },
  {
    id: "elevator-out",
    title: "An elevator or door is broken",
    need: "barrier",
    answer: "Call the Facilities Service Center, day or night. Then tell your instructor you cannot reach the room.",
    actions: [
      { label: "Facilities", phone: "734-647-2059" },
      { label: "Report it in Access U-M", url: "https://disability.umich.edu/resources/access-app/" },
    ],
    steps: [
      { text: "Say which building and which elevator or door is broken." },
      {
        text: "Ask your instructor to move the exam or let you join another way. Call SSD if you cannot reach them or the exam cannot move.",
        links: [{ label: "SSD", phone: "734-763-3000" }],
      },
      { text: "Report it in the Access U-M app with a photo so there is a record. You can stay anonymous." },
      { text: "In a residence hall, tell your resident advisor (RA) or building manager too." },
    ],
    find: "elevator, lift, door, door opener, door wont, broken, out of order, not working, stuck, ramp, stairs, upstairs, blocked, broken elevator, elevator out, elevator working, elevator down, broken door, cant get in, inaccessible, barrier",
    next: ["ride-on-crutches", "letter-ignored", "accessible-parking"],
    also: ["Report a Barrier Form (Disability Equity Office)", "Facilities & Parking Map"],
    sources: [
      `${SSD}/ssd`,
      `${SSD}/university-resources`,
      `${SSD}/paratransit`,
      "https://disability.umich.edu/resources/access-app/",
    ],
    checked,
  },
  {
    id: "snow-or-ice",
    title: "Snow or ice is in my way",
    need: "barrier",
    answer: "On campus, call the Facilities Service Center and say where the snow or ice is. Off campus, report the sidewalk to the city.",
    actions: [
      { label: "Facilities", phone: "734-647-2059" },
      { label: "Report it to the city", url: "https://www.a2gov.org/a2fixit" },
    ],
    steps: [
      {
        text: "In Ann Arbor, whoever owns or lives in a home has 24 hours to clear its sidewalk after more than an inch of snow. You can also report one by phone on weekdays, 7 a.m. to 3:30 p.m.",
        links: [{ label: "Community Standards", phone: "734-794-6942" }],
      },
      {
        text: "If you can’t use the regular campus buses, ask SSD about paratransit. Rides run on weekdays and are booked at least one business day ahead.",
        links: [{ label: "How to get approved", url: `${SSD}/paratransit` }],
      },
      { text: "If you can’t get to class, tell your instructor and ask to join another way." },
    ],
    find: "snow, snowy, snowstorm, ice, icy, slippery, slip, sidewalk, plow, plowed, shovel, shoveled, salt, blizzard, ramp, blocked, blocking, snow bank, not shoveled",
    next: ["ride-on-crutches", "elevator-out", "accessible-parking"],
    also: ["Broken Elevators, Doors and Snow (Facilities Service Center)", "Report a Barrier Form (Disability Equity Office)", "Facilities & Parking Map"],
    sources: [
      "https://cgs.fo.umich.edu/grounds-services/winter-maintenance/",
      "https://www.a2gov.org/police-department/divisions/sidewalk-snow-and-ice-removal/",
      `${SSD}/paratransit`,
    ],
    checked: "2026-12-27",
  },
  {
    id: "talk-to-someone",
    title: "I’m anxious or struggling",
    need: "urgent",
    answer: "Counseling and Psychological Services (CAPS) has free counseling, groups and walk-in urgent help. After hours, call and press 0 to reach a mental health professional.",
    actions: [
      { label: "CAPS", phone: "734-764-8312" },
      { label: "Book Uwill teletherapy", url: "https://uhc.umich.edu/uwill" },
    ],
    steps: [
      { text: "Uwill is free therapy by video, phone or chat, including evenings and weekends." },
      {
        text: "Wolverine Support Network runs free, private weekly support groups of six to ten students, led by trained peers.",
        links: [{ label: "Wolverine Support Network", url: "https://uhc.umich.edu/wolverine-support-network" }],
      },
      { text: "In a crisis, use CAPS or call or text 988.", links: [{ label: "988", phone: "988" }, { label: "988", text: "988" }] },
    ],
    find: "anxious, anxiety, test anxiety, exam anxiety, exam stress, finals stress, anxiety before finals, anxious about exams, anxiety before exam, stress, stressed, overwhelmed, depressed, depression, sad, lonely, struggling, burnout, burned out, therapy, therapist, counseling, counselor, mental health, mental, caps, uwill, talk to someone, cant cope, ptsd, trauma, ocd, bipolar, eating disorder, grief, anorexia, bulimia, alone, isolated, homesick, scared, afraid, breakdown, burnt out, insomnia, alcohol, drinking, drugs, addiction, addicted, died, death, passed away, cant sleep",
    next: ["newly-diagnosed", "withdraw-for-health", "animal-in-housing"],
    also: ["Counseling and Psychological Services (CAPS)"],
    sources: [
      "https://uhc.umich.edu/counseling-psychological-services",
      "https://uhc.umich.edu/uwill",
      "https://uhc.umich.edu/wolverine-support-network",
    ],
    checked,
  },
  {
    id: "ride-on-crutches",
    title: "I need a ride across campus",
    need: "injury",
    answer: "U-M paratransit gives free curb-to-curb rides on weekdays once Services for Students with Disabilities (SSD) approves you.",
    actions: [
      { label: "How to get approved", url: `${SSD}/paratransit` },
      { label: "U-M Paratransit", phone: "734-764-7475" },
    ],
    steps: [
      { text: "Ask SSD for paratransit on the initial form. If you are already registered, use a supplemental request in Accommodate." },
      { text: "Once you are approved, book each ride at least one business day ahead. The booking line is open Monday to Friday, 8 a.m. to 3 p.m." },
      {
        text: "During fall, winter and spring breaks and in spring and summer terms, book with Golden Limousine instead.",
        links: [{ label: "Golden Limousine", phone: "734-668-8282" }],
      },
    ],
    find: "ride, rides, crutches, wheelchair, scooter, paratransit, transport, transportation, bus, shuttle, walking, walk, far, mobility, getting around, get to class, get around, cant walk, wheelchair broke, broken wheelchair, wheelchair repair, wheelchair battery",
    next: ["injury-before-exams", "accessible-parking", "elevator-out"],
    also: ["Paratransit (Logistics, Transportation & Parking)", "A-Ride (TheRide)", "Disability Network Washtenaw Monroe Livingston"],
    sources: [
      `${SSD}/paratransit`,
      `${SSD}/submitting-a-supplemental-request`,
      "https://ltp.umich.edu/campus-transit/paratransit/",
    ],
    checked,
  },
  {
    id: "accessible-parking",
    title: "I need accessible parking",
    need: "injury",
    answer: "With a state disability placard or plate, you can get a free Blue parking permit from U-M.",
    actions: [
      { label: "U-M accessible permit", url: "https://ltp.umich.edu/parking/accessible-parking/" },
      { label: "the parking office", phone: "734-764-8291" },
    ],
    steps: [
      {
        text: "No placard yet? Ask your clinician to complete the state application. Your first placard is free and a temporary one lasts one to six months.",
        links: [{ label: "Michigan placard", url: "https://www.michigan.gov/sos/all-services/disability-parking-placard" }],
      },
      { text: "With a placard, fill out U-M’s online form for your Blue permit." },
    ],
    find: "parking, park, permit, placard, handicap, handicapped, handicap parking, accessible parking, blue permit, car, drive, driving, plate, garage, parking pass",
    next: ["ride-on-crutches", "elevator-out", "injury-before-exams"],
    also: ["Accessible Parking", "Facilities & Parking Map"],
    sources: [
      "https://ltp.umich.edu/parking/accessible-parking/",
      "https://www.michigan.gov/sos/all-services/disability-parking-placard",
    ],
    checked,
  },
  {
    id: "evaluation-cost",
    title: "I think I have ADHD",
    need: "money",
    answer:
      "Talk with Services for Students with Disabilities (SSD) before you pay for anything. You can meet a coordinator without paperwork and ask what documentation would be enough in your case.",
    actions: [
      { label: "Start the SSD form", url: SSD_FORM },
      { label: "U-M primary care", phone: "734-764-8320" },
    ],
    steps: [
      { text: "Ask SSD whether provisional accommodations fit while you sort out an evaluation." },
      {
        text: "See a clinician at the University Health and Counseling (UHC) primary care clinic. They evaluate mental health concerns and manage medication. Most visits are covered by the health fee in your tuition.",
        links: [{ label: "UHC primary care", url: "https://uhc.umich.edu/primary-care-clinic" }],
      },
      {
        text: "Ask your insurer what it pays for ADHD testing. The Campus Insurance Office helps students who have little or no coverage.",
        links: [{ label: "Campus Insurance Office", phone: "734-764-5182" }],
      },
      {
        text: "If you need full testing, compare the Mary A. Rackham Institute (MARI) with other clinics. It lists $2,245 to $4,500 without coverage and a wait of over a year for adults. Its financial assistance excludes enrolled college students.",
        links: [{ label: "MARI fees", url: "https://mari.umich.edu/client-support/fees-insurance/" }],
      },
    ],
    find: "adhd, add, evaluation, evaluated, assessment, adhd test, adhd testing, adhd evaluation, adhd diagnosis, adderall, medication, focus, concentrate, attention, dyslexia, learning disability, dyscalculia, dysgraphia, get tested, diagnosed adhd, afford evaluation",
    next: ["exam-time", "disability-costs", "talk-to-someone"],
    also: ["MARI Testing Services", "Academic Support and Access Partnerships (ASAP)"],
    sources: [
      `${SSD}/documentation`,
      "https://uhc.umich.edu/primary-care-clinic",
      "https://uhc.umich.edu/costs-billing",
      "https://uhc.umich.edu/insurance",
      "https://mari.umich.edu/our-services/testing-services/",
      "https://mari.umich.edu/client-support/fees-insurance/",
      "https://mari.umich.edu/client-support/financial-assistance/",
      "https://maizepages.umich.edu/organization/adhd_student_group",
    ],
    checked,
  },
  {
    id: "withdraw-for-health",
    title: "I’m too sick to finish the term",
    need: "money",
    answer:
      "Talk with your academic advisor and the Office of Financial Aid before you drop anything. The date you withdraw decides how much tuition comes back and how much aid you may have to repay.",
    actions: [
      { label: "Withdrawing and aid", url: "https://finaid.umich.edu/managing-your-aid/leaving-u-m/withdrawing-classes" },
      { label: "Dean of Students", phone: "734-764-7420" },
    ],
    steps: [
      { text: "Ask your advisor about every option, including dropping one class or taking an Incomplete." },
      { text: "Ask Financial Aid what you would owe. If you leave all your classes before finishing more than 60 percent of the semester, you may have to repay some or all of your aid.", links: [{ label: "Tuition refund dates", url: "https://teamdynamix.umich.edu/TDClient/152/Portal/KB/Article/7516/Withdraw-From-a-Term" }] },
      {
        text: "On an F-1 or J-1 visa, contact the International Center before you make any change.",
        links: [{ label: "Reduced course load", url: "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load" }],
      },
      {
        text: "Withdraw through your own school. Ross students contact the Ross Registrar. LSA students use MyAdvising.",
        links: [
          { label: "Ross Registrar", phone: "734-647-4933" },
          { label: "rossregistrarsoffice@umich.edu", email: "rossregistrarsoffice@umich.edu" },
        ],
      },
    ],
    note: "For Winter 2027, the Registrar lists a full tuition refund for term withdrawals through February 2, half from February 3 to 22 and none after that. Business students should check the Ross calendar.",
    noteUntil: "2027-04-30",
    find: "withdraw, withdrawal, withdrawing, drop, drop out, drop class, sick, ill, medical leave, leave of absence, time off, incomplete, refund, tuition refund, cant finish, finish term, too sick, flare",
    next: ["visa-reduced-load", "disability-costs", "talk-to-someone"],
    also: [],
    sources: [
      "https://finaid.umich.edu/managing-your-aid/leaving-u-m/withdrawing-classes",
      "https://teamdynamix.umich.edu/TDClient/152/Portal/KB/Article/7516/Withdraw-From-a-Term",
      "https://rossweb.bus.umich.edu/academics/registration/registration-information/",
      "https://lsa.umich.edu/lsa/academics/lsa-academic-policies-and-procedures/withdrawals.html",
      "https://lsa.umich.edu/lsa/academics/lsa-academic-policies-and-procedures/incompletes.html",
      "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load",
      "https://deanofstudents.umich.edu/student-support/critical-incident-response/financial-concerns/",
    ],
    checked,
  },
  {
    id: "visa-reduced-load",
    title: "I’m on a student visa and too sick for a full load",
    need: "injury",
    answer:
      "Get approval from the U-M International Center before you drop below full time. Dropping first can cost you your F-1 or J-1 status.",
    actions: [
      { label: "Reduced course load rules", url: "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load" },
      { label: "Open M-Passport", url: "https://mpassport.umich.edu/_portal/" },
    ],
    steps: [
      { text: "Get a letter from a medical doctor, doctor of osteopathy or licensed clinical psychologist. It must recommend part-time study or no study and name the semester. It does not need to detail your diagnosis." },
      { text: "Submit a Reduced Course Load request in M-Passport and wait for the approval before you change your schedule." },
      {
        text: "Ask the health insurance advisor how your coverage works. You must stay insured.",
        links: [{ label: "Insurance advisor", phone: "734-647-2303" }],
      },
    ],
    note: "You need a new approval each term, up to 12 months in total per degree level. The letter cannot be dated more than 30 days before the term starts.",
    find: "visa, f1, f-1, j1, j-1, international, international student, reduced course load, part time, full load, fewer classes, visa drop, visa sick, visa withdraw",
    next: ["withdraw-for-health", "talk-to-someone"],
    also: [],
    sources: [
      "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load",
      "https://internationalcenter.umich.edu/healthins",
    ],
    checked,
  },
  {
    id: "tell-a-recruiter",
    title: "I need an accommodation for a job or interview",
    need: "career",
    answer:
      "Ask as soon as you know you need one. Telling an employer about a disability is your choice, and an employer generally cannot ask about it before making an offer.",
    actions: [
      { label: "JAN for free advice", phone: "800-526-7234" },
      { label: "EEOC guide for applicants", url: "https://www.eeoc.gov/laws/guidance/job-applicants-and-ada" },
    ],
    steps: [
      { text: "Decide what would make the interview work for you, such as captions, extra time or a step-free room." },
      { text: "Ask aloud or in writing, in plain English. Share only the basics. If the need is not obvious, the employer may ask for reasonable documentation and must keep it confidential." },
      {
        text: "Talk it through first with the Job Accommodation Network (JAN). It is free and confidential.",
        links: [{ label: "JAN on disclosure", url: "https://askjan.org/articles/Dos-and-Don-ts-of-Disclosure.cfm" }],
      },
      { text: "If you think an employer broke the rules, call the Equal Employment Opportunity Commission (EEOC).", links: [{ label: "EEOC", phone: "800-669-4000" }] },
    ],
    note: "These federal rules cover employers with 15 or more employees.",
    find: "job, internship, intern, interview, recruiter, recruiting, employer, boss, manager, work, workplace, disclose, disclosure, tell recruiter, tell employer, job accommodation, internship accommodation, interview accommodation, work accommodation, hiring, offer, eeoc, terminated, laid off, lost job",
    next: ["club-event-access", "discrimination", "disability-costs"],
    also: ["Job Accommodation Network (JAN)", "Workplace Accommodations (Disability Equity Office)"],
    sources: [
      "https://www.eeoc.gov/laws/guidance/job-applicants-and-ada",
      "https://askjan.org/articles/Dos-and-Don-ts-of-Disclosure.cfm",
      "https://askjan.org/articles/Job-Application-Interview-Stage-Dos-and-Donts.cfm",
    ],
    checked,
  },
  {
    id: "club-event-access",
    title: "I need an interpreter or captions",
    need: "campus",
    answer:
      "For a class, contact Services for Students with Disabilities (SSD). For an event, tell the organizer what you need as early as you can.",
    actions: [
      { label: "SSDRequest@umich.edu", email: "SSDRequest@umich.edu" },
      { label: "Requests for campus events", url: "https://disability.umich.edu/services/accommodations/events/" },
    ],
    steps: [
      {
        text: "Running a club event? The club sets this up, so plan and budget early. U-M’s Disability Equity Office does not book interpreters or live captions for student organizations.",
        links: [{ label: "Who U-M covers", url: "https://disability.umich.edu/services/asl-cart/" }],
      },
      { text: "Check that an interpreter or captioner is free before you announce the date. If a U-M department is hosting with you, ask whether it can make the request." },
      {
        text: "Ask Central Student Government whether its funding can cover the cost. Its policy does not mention interpreters, so email first.",
        links: [{ label: "org.funding@umich.edu", email: "org.funding@umich.edu" }],
      },
      { text: "If someone asks for ASL, do not swap in captions without talking with them. ASL and written English are different languages." },
    ],
    note: "U-M’s sample event notice asks for at least two weeks to arrange live captions.",
    find: "interpreter, asl, sign language, caption, captions, captioning, cart, subtitles, zoom captions, deaf, hard of hearing, hearing, cant hear, hearing aid, transcript, club event, event, host event, accessible event",
    next: ["newly-diagnosed", "letter-ignored", "tell-a-recruiter"],
    also: ["ASL & CART Services", "Accessible Events Guide (Disability Equity Office)", "Michigan Division on Deaf, DeafBlind and Hard of Hearing"],
    sources: [
      "https://disability.umich.edu/services/asl-cart/",
      "https://disability.umich.edu/services/accommodations/events/",
      "https://disability.umich.edu/resources/accessible-events/",
      "https://www.csg.umich.edu/funding-policies",
      `${SSD}/student-understanding-accommodations`,
    ],
    checked,
  },
  {
    id: "animal-in-housing",
    title: "I want my animal in campus housing",
    need: "campus",
    answer:
      "You can request a support animal for campus housing through Services for Students with Disabilities (SSD). A trained service animal can go wherever the public is allowed on campus.",
    actions: [
      { label: "Start the SSD form", url: SSD_FORM },
      { label: "Animals on campus", url: `${SSD}/animals-on-campus` },
    ],
    steps: [
      {
        text: "For a support animal, say the form is about housing. Already registered? Use a supplemental request in Accommodate. SSD asks for documentation from your clinician.",
        links: [{ label: "Housing accommodations", url: `${SSD}/housing` }],
      },
      { text: "Support animals cannot go in dining halls, classrooms or gyms." },
      {
        text: "For a service animal, you do not need a vest, ID or paperwork. Email the ADA Coordinator if someone turns you away.",
        links: [{ label: "ADACoordinator@umich.edu", email: "ADACoordinator@umich.edu" }],
      },
      {
        text: "Skip websites that sell registration. U-M’s Disability Equity Office says there is no state or national registry for service animals.",
        links: [{ label: "Assistance animals", url: "https://disability.umich.edu/assistance-animals/" }],
      },
    ],
    find: "animal, dog, cat, pet, esa, emotional support, emotional support animal, support animal, service animal, service dog, animal dorm, dog dorm",
    next: ["newly-diagnosed", "talk-to-someone"],
    also: ["SSD Housing Accommodations"],
    sources: [
      `${SSD}/animals-on-campus`,
      `${SSD}/housing`,
      "https://disability.umich.edu/assistance-animals/",
    ],
    checked,
  },
  {
    id: "discrimination",
    title: "I was treated unfairly because of a disability",
    need: "barrier",
    answer: "You can report disability discrimination, harassment or retaliation to the Equity, Civil Rights and Title IX Office (ECRT).",
    actions: [
      { label: "ECRT", phone: "734-763-0235" },
      { label: "Report to ECRT", url: "https://ecrt.umich.edu/reporting/" },
    ],
    steps: [
      {
        text: "To talk confidentially with a neutral office first, contact the Office of the Student Ombuds.",
        links: [{ label: "Student Ombuds", phone: "734-763-3545" }],
      },
      {
        text: "Disability Rights Michigan is the state’s protection and advocacy group. Ask it for help when your disability rights are denied.",
        links: [{ label: "Disability Rights Michigan", phone: "800-288-5923" }],
      },
      {
        text: "If campus channels fail, you can file a federal complaint with the Office for Civil Rights.",
        links: [{ label: "File a federal complaint", url: "https://www.ed.gov/laws-and-policy/civil-rights-laws/file-complaint" }],
      },
    ],
    find: "lawyer, attorney, legal, sue, suing, lawsuit, discrimination, discriminated, discriminate, discriminating, harassment, harassed, retaliation, unfair, unfairly, rights, violated, complaint, ada, civil rights, report professor, legal action, bullied, bullying, ableism, ableist, made fun, professor made fun, mocked, professor harassed, professor harassment",
    next: ["letter-ignored", "ssd-said-no", "talk-to-someone"],
    also: ["Disability Equity Office", "OCR: Rights of Students with Disabilities in College"],
    sources: [
      "https://ecrt.umich.edu/reporting/",
      "https://ombuds.umich.edu/",
      "https://www.drmich.org/",
      "https://www.ed.gov/laws-and-policy/civil-rights-laws/file-complaint",
    ],
    checked,
  },
  {
    id: "grad-tests",
    title: "I need extra time on the GRE, GMAT, LSAT or MCAT",
    need: "exams",
    answer: "Start six months to a year ahead, as SSD advises. SSD can verify the accommodations you already have at U-M.",
    actions: [{ label: "SSD guide to these tests", url: `${SSD}/tpt` }, { label: "SSD", phone: "734-763-3000" }],
    steps: [
      { text: "Ask SSD to verify your current U-M accommodations." },
      {
        text: "Taking the GRE? Request accommodations from ETS before you schedule the test.",
        links: [{ label: "GRE accommodations", url: "https://www.ets.org/gre/test-takers/general-test/register/disability-accommodations.html" }],
      },
      {
        text: "Taking the LSAT? Request accommodations from LSAC by the deadline for your test date.",
        links: [{ label: "LSAT accommodations", url: "https://www.lsac.org/lsat/register-lsat/accommodations" }],
      },
    ],
    find: "gmat, gre, lsat, mcat, grad school, law school, med school, standardized test, admissions test, time lsat, time gre, time gmat, time mcat, extra time lsat, extra time gre, extra time gmat, extra time mcat",
    next: ["evaluation-cost", "newly-diagnosed", "exam-time"],
    also: [],
    sources: [
      `${SSD}/tpt`,
      "https://www.ets.org/gre/test-takers/general-test/register/disability-accommodations.html",
      "https://www.lsac.org/lsat/register-lsat/accommodations",
    ],
    checked,
  },
  {
    id: "disability-costs",
    title: "I need help paying for disability costs",
    need: "money",
    answer: "Where to look depends on the cost. Start with scholarships for students registered with SSD, or emergency funding for a sudden bill.",
    actions: [
      { label: "Disability scholarships", url: `${SSD}/scholarships` },
      { label: "Emergency funding", url: "https://deanofstudents.umich.edu/student-support/critical-incident-response/financial-concerns/" },
    ],
    steps: [
      { text: "Registered with SSD? Apply for its scholarships. You need a FAFSA on file and winter applications open in early January." },
      {
        text: "Look through our list of scholarships and grants for students with disabilities, from U-M and elsewhere.",
        links: [{ label: "See scholarships", url: "/opportunities?who=disability&in=Scholarships%20and%20grants" }],
      },
      {
        text: "Ask the Dean of Students for emergency funding for a medical bill insurance won’t cover, rent, food or emergency travel. It doesn’t pay tuition.",
        links: [{ label: "Dean of Students", phone: "734-764-7420" }],
      },
      {
        text: "If you’re uninsured or your plan doesn’t cover enough, the Campus Insurance Office helps you find health coverage.",
        links: [{ label: "Campus Insurance Office", phone: "734-764-5182" }],
      },
      {
        text: "Before a job or internship, use Disability Benefits 101 Michigan to estimate how it would change your benefits and health coverage.",
        links: [{ label: "Disability Benefits 101", url: "https://mi.db101.org/" }],
      },
    ],
    find: "money, scholarship, financial aid, tuition, pay for school, fafsa, rent, bills, medical bill, afford, funding, emergency funding, emergency money, grant, loan, financial help, evicted, insurance, uninsured, coverage, health insurance, food, groceries, hungry, cost, expensive, pay, homeless, meds, prescription, afford meds, pay hearing, pay hearing aid, afford hearing, afford hearing aid, hearing cost, hearing aid cost, pay wheelchair, wheelchair money, afford wheelchair, wheelchair cost, buy wheelchair",
    next: ["evaluation-cost", "newly-diagnosed", "withdraw-for-health"],
    also: ["Disability Scholarships (Student Accessibility)", "MiABLE", "SSA Student Earned Income Exclusion", "Freedom to Work (Michigan Medicaid)"],
    sources: [
      `${SSD}/scholarships`,
      "https://deanofstudents.umich.edu/student-support/critical-incident-response/financial-concerns/",
      "https://uhc.umich.edu/insurance",
      "https://mi.db101.org/",
    ],
    checked,
  },
  {
    id: "parent-helping",
    title: "My parent wants to help",
    need: "start",
    answer:
      "You make the request yourself. A parent can join the conversation after you send SSD a signed consent form.",
    actions: [
      { label: "Consent form", url: "https://drive.google.com/file/d/1-sOdjjLusm3QN4kNmEMVZqFt7IT2tN5O/view?usp=sharing" },
      { label: "Start the SSD form", url: SSD_FORM },
    ],
    steps: [
      { text: "Send SSD the FERPA consent form before you book the meeting your parent will join. SSD sends its emails to your U-M address only." },
      { text: "You can change your mind at any time by emailing SSD from your U-M account." },
      {
        text: "Parents worried about a student’s health can read UHC’s page for families.",
        links: [{ label: "For parents and loved ones", url: "https://uhc.umich.edu/parents-loved-ones-resources" }],
      },
    ],
    find: "parent, parents, mom, dad, mother, father, family, guardian, ferpa, consent, my son, my daughter, my child",
    next: ["newly-diagnosed", "withdraw-for-health"],
    also: ["Services for Students with Disabilities (SSD)"],
    sources: [
      `${SSD}/student-understanding-accommodations`,
      `${SSD}/applying-for-accommodations`,
      "https://uhc.umich.edu/parents-loved-ones-resources",
    ],
    checked,
  },
];

// ---------------------------------------------------------------------------
// Search. The shared matcher answers yes or no; here every guide and resource
// is scored so the likeliest one can lead. Curated words count most, then the
// name, then the body, then the matcher's related terms and near misspellings.

export type Entry = { kind: "guide"; guide: Guide } | { kind: "resource"; resource: Resource };
export type Answer = {
  best: Entry | null;
  more: Entry[];
  /** False when part of the question is not covered here, so the page can say so. */
  exact: boolean;
};

const FILLER = new Set(
  ("i im ive id my me mine a an the to for of on in at by it its is am are was be been has have had having do does did and or but if so with from about as we our you your " +
    "today tonight tomorrow yesterday week next last monday tuesday wednesday thursday friday saturday sunday this that these those there here how what where who when why which can could should would will get got getting give need needs want wants help please find looking look some any " +
    "someone something feel feeling feels number phone contact because during before after just really very not dont doesnt isnt arent wasnt cant near class classes working onto up go going am pm student students disability disabilities disabled umich university michigan campus resource resources").split(" "),
);

/** F-1 and J-1 visas count as one word each. */
const plain = (s: string) => norm(s.replace(/\b([fj])-1\b/gi, "$11").replace(/&/g, " "));

/** A light stem, so exam and exams or test and testing count as one word. */
function stem(w: string) {
  if (w.length < 4) return w;
  const base = w.replace(/ies$/, "y").replace(/([^s])s$/, "$1").replace(/(?:ing|ed)$/, (end, at: number) => (at >= 3 ? "" : end));
  return base.length > 3 ? base.replace(/e$/, "") : base;
}
const tokens = (s: string) => plain(s).split(" ").filter(Boolean).map(stem);

type Indexed = { entry: Entry; words: Set<string>; phrases: string[][]; name: Set<string>; body: Set<string>; text: Searchable };

// Student clubs are listed on the community page. Search finds them here too.
const CLUB = "Student club";
const clubs: Resource[] = campusOrgs.map((org) => ({ ...org, category: CLUB, needs: [], searchOnly: true }));
const SOCIAL = /\b(clubs?|groups?|friends?|join|meet|community|volunteer\w*|people like me|lonely)\b/;

const index: Indexed[] = [
  ...guides.map((guide) => ({
    entry: { kind: "guide", guide } as Entry,
    find: guide.find,
    name: guide.title,
    body: [guide.answer, ...guide.steps.map((s) => s.text)].join(" "),
  })),
  ...[...resources, ...clubs].map((resource) => ({
    entry: { kind: "resource", resource } as Entry,
    find: resource.find ?? "",
    name: resource.name,
    body: `${resource.summary} ${resource.category}`,
  })),
].map(({ entry, find, name, body }) => {
  const phrases = find.split(",").map(tokens).filter((p) => p.length);
  return {
    entry,
    words: new Set(phrases.filter((p) => p.length === 1).map((p) => p[0])),
    phrases: phrases.filter((p) => p.length > 1),
    name: new Set(tokens(name)),
    body: new Set(tokens(body)),
    text: searchable(`${name} ${body}`),
  };
});

// Words that must bring up crisis help whatever else is typed.
const DANGER = new RegExp(
  "\\b(" +
    [
      "suicid\\w*|suic\\w*|sucid\\w*|suiside|suisid\\w*|suacid\\w*|unaliv\\w*|kill(ing)? (my ?self|me)|kms|die|dying|kill|988|911",
      "(tak(e|ing)|end(ing)?) (my|his|her|their) (own )?li(fe|ves)|end(ing)? it all|(wants?|wanna|going|ready|needs?) (to )?end (it|things|everything)",
      "(wants?|wanna|going|rather|ready|wish i could) (to )?(die|be dead|disappear)|wish i (was|were) (dead|never born)|wish i (wasnt|werent) (alive|here|born)|wish i didnt (exist|wake up)|shouldnt (be alive|exist)|better off (dead|without me)",
      "(dont|do not|didnt|doesnt|does not|never) (want to|wanna) (live|be alive|be here|exist|wake up)|no longer want to (live|be alive|be here|exist)|cant go on(?! (an?|the|my|stairs|field|trips?|walks?|this (field )?trip|campus)\\b)",
      "no (reason|point) (to live|in living|living)|nothing to live for|(not|isnt|is not) worth living",
      "(nobody|no one|noone) (would|will) (care(?! for\\b)|miss me|notice(?! (an?|the|my)\\b))",
      "(hurt|harm|cut|burn|hate?|kill)(s|ing|ting)? (my|him|her|them|their) ?sel(f|ves)(?! out)|self ?harm\\w*|(been|started|keeps?|stop|is) cutting(?! (class|back|down|out|corners|it|my))",
      "(cutting (my ?self )?again|relapsed (with |on |into )?cutting)|kys|done with (life|living)|(thinking|thoughts?) (about|of) ending (it|things|everything)",
      "hat(e|ing) (my life|life|being alive|living)(?! (in|with|on|at|off|near)\\b)|life (is|feels) (pointless|meaningless)|(im|am|like|being|just) an? burden|burden (to|on) (every(one|body)|others|people|my (family|friends|parents))",
      "overdos\\w*|(whole|entire|full) bottle|(too many|all my|bottle of|bunch of|lots of) (pills|meds)|(took|swallowed) pills|(drank|drunk) too much",
      "hopeless|worthless|(cant|cannot|can not) (do|take) (this|it) (any ?more|any longer)|no hope|whats the point|giv(e|ing) up( on (life|everything|myself))?$",
      "(hurt|kill|shoot|stab) (someone|somebody|people|him|her|them)",
      "(dad|mom|father|mother|parents?|step ?(dad|mom)|brother|sister|roommate) (\\w+ ){0,2}(hit|hits|hitting|beat|beats|beating|hurts|hurting|chok\\w+) me",
      "(hang(ing|ed)?|shoot(ing)?|drown(ing)?|stab(bing)?) my ?self|slit(ting)? (my|her|his|their) (wrists?|throat)|jump(ing)? off(?! (the |a |my )?(bus|bike|couch|bed|scooter|curb)\\b)|(going to|gonna|about to|wanna|want to) jump$|urges? to (cut|die)|(not|dont feel) safe with my ?self",
      "sleep (and never|forever)|(life|living) (isnt|is not|not|aint) worth|no point (in|to|of) (anything|living|life|going on)|tired of (living|life|being alive|existing)|cant keep going|(want|wish|need) (it|this|everything) (all )?to (end|be over)(?! (on|at|by|before)\\b)|(everything|it all|the pain) to stop|goodbye forever",
      "(has|have|with|got|brought|pulled) a (gun|knife|weapon)|(active )?shooter|shots fired|(isnt|is not|not|stopped) breathing|(isnt|is not|not|wont|will not|doesnt) wak(e|ing) up|(cant|wont|doesnt) stop bleeding|bleeding (a lot|badly|heavily|out)|scared for my life|gas leak|there(s| is) a fire",
      "quiero morir\\w*|no quiero vivir|matarme|me quiero matar|quitarme la vida|suicidarme|je veux mourir|me suicider|quero morrer|nao quero viver",
      "(cant|cannot|can not) breathe|chest pains?|passed out|unconscious|heart attack|alcohol poisoning|having a seizure",
    ].join("|") +
    ")\\b",
);

// The same in letters the search can't read otherwise.
const DANGER_ELSEWHERE = /想死|自杀|自殺|不想活|活不下去|轻生|輕生|자살|죽고 ?싶|자해|死にたい|आत्महत्या|मरना चाहत|انتحار|انتحر|أريد أن أموت|خودکشی/;

// Violence leads to SAPAC in the same way, whatever else is typed.
const VIOLENCE = new RegExp(
  "\\b(" +
    [
      "raped?|(sexual(ly)? )?assault(ed)?|molest(ed|ing)?|grop(ed|ing)|stalk(ed|er|ing)|(domestic|partner|dating) (violence|abuse)",
      "abusive|(sexually|physically|being|been|was|im) abused|touch(ed|es|ing) me|drugged|roofied|spiked my drink|forced me|forced himself|(he|she|they) (hit|hits|beat|beats|chokes?|choked|hurts) me",
      "(boyfriend|girlfriend|partner|husband|wife|fiancee?|ex|bf|gf) (\\w+ ){0,3}(hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|chok\\w+|threaten\\w*|abus\\w+|forc\\w+|push(es|ed)|scares) me",
    ].join("|") +
    ")\\b",
);
const SAPAC = "Sexual Assault Prevention and Awareness Center (SAPAC)";

/** A battery or an hour that dies isn't a person. */
const idle = (q: string) =>
  plain(q)
    .replace(/\b(laptop|phone|battery|computer|charger|ipad|tablet|scooter|wheelchair|car|hearing aids?|insulin pump)( battery)?( is| s| just| keeps)? (dying|dies|dead|died)\b/g, "$1$2 flat")
    .replace(/\b(dying|dead) (laptop|phone|battery|computer|charger|ipad|tablet|scooter|wheelchair|car|hearing aids?)\b/g, "flat $2")
    .replace(/\bkill(ing)? time\b/g, "wait");
/** Nor is a screen that won't wake up. The list above can't say so itself: Safari
    before 16.4 has no way to look back, and one such pattern stops the page. */
const awake = (q: string) => q.replace(/\b(laptop|computer|phone) (isnt|is not|not|wont|will not|doesnt) wak(e|ing) up\b/g, "$1");
const inDanger = (q: string) => DANGER.test(awake(idle(q))) || DANGER_ELSEWHERE.test(q);

/** Same word, different meaning: read the phrase before the words. */
const reword = (q: string) =>
  idle(q)
    .replace(/\b(was|were|got|get|getting|been|being) fired\b|\bfired (because|for|from|me)\b/g, "terminated")
    .replace(/\b(im|i am|am|were) (so |really |totally |completely )?broke\b(?! (my|a|both))/g, "money")
    .replace(/\bcold feet\b/g, "");

export function ask(query: string, need = ""): Answer {
  const q = reword(query);
  const pool = index.filter(({ entry }) =>
    !need || (entry.kind === "guide" ? entry.guide.need === need : entry.resource.needs.includes(need)));
  const danger = inDanger(query);
  const violence = VIOLENCE.test(plain(query));
  const all = q.split(" ").filter(Boolean);
  const kept = all.filter((w) => !FILLER.has(w));
  const raw = kept.length ? kept : all;
  const asked = new Set(all.map(stem));
  // Match on beginnings only while the last word is still half typed.
  const last = raw[raw.length - 1] ?? "";
  const typing = last.length > 2 && !index.some((i) => i.words.has(stem(last)) || i.name.has(stem(last)));
  const related = raw.map((w) => (w.length > 2 ? matcher(w) : null));

  const scored = (danger || violence ? index : pool)
    .map((item) => {
      let score = 0;
      let missed = 0;
      raw.forEach((w, i) => {
        const t = stem(w);
        const begins = (k: string) => typing && i === raw.length - 1 && (k.startsWith(w) || w === `${k}i` || w === `${k}in`);
        const points = item.words.has(t)
          ? 6
          : [...item.words].some(begins)
            ? 5
            : item.name.has(t) || [...item.name].some(begins)
              ? 4
              : t.length > 4 && [...item.words, ...item.name].some((k) => k.length > 4 && k[0] === t[0] && oneOff(k, t))
                ? 4
                : item.body.has(t)
                  ? 1.5
                  : related[i]?.(item.text)
                    ? 1
                    : 0;
        score += points;
        if (!points) missed++;
      });
      const hits = item.phrases.filter((p) => p.every((w) => asked.has(w)));
      score += Math.min(hits.length, 2) * 6;
      const fit = score;
      // Someone naming a condition wants help first and a club second.
      if (item.entry.kind === "resource" && item.entry.resource.category === CLUB && !SOCIAL.test(q)) score -= 3;
      // A guide says what to do, so it leads when it fits as well as an office.
      if (score >= 6 && item.entry.kind === "guide") score += 2;
      if (danger && item.entry.kind === "guide" && item.entry.guide.id === CRISIS) score += 1000;
      if (violence && item.entry.kind === "resource" && item.entry.resource.name === SAPAC) score += 500;
      return { entry: item.entry, score, fit, missed: hits.length ? 0 : missed };
    })
    .sort((a, b) => b.score - a.score);

  const top = scored[0];
  if (!top || top.score < 1.5) return { best: null, more: [], exact: false };
  const bar = danger ? Infinity : Math.max(1.5, Math.min(top.score, 14) * 0.25);
  const follow = top.entry.kind === "guide" ? alsoFor(top.entry.guide) : [];
  const strong = scored.slice(1).filter((s) => s.score >= bar);
  const more = unique([
    ...strong.filter((s) => s.score >= 6).map((s) => s.entry),
    ...follow,
    ...strong.map((s) => s.entry),
  ]).filter((e) => entryKey(e) !== entryKey(top.entry));
  return { best: top.entry, more: more.slice(0, 5), exact: danger || violence || (top.fit >= 4 && top.missed * 2 < raw.length) };
}

export type Plan = {
  steps: Entry[];
  /** Parts of the sentence that nothing here covers. */
  missed: string[];
};

const JOINS = /[.,;!?\n]+|\b(?:and|but|also|plus|then|while|so|because|since)\b/i;
const isCrisis = (e: Entry) => e.kind === "guide" && e.guide.id === CRISIS;

/**
 * Someone may type several needs in one sentence. Each part is asked on its
 * own, and two or more answers make a plan. A crisis is never one step of many.
 */
export function planFor(query: string): Plan {
  const none: Plan = { steps: [], missed: [] };
  if (inDanger(query) || VIOLENCE.test(plain(query))) return none;
  const steps: Entry[] = [];
  const missed: string[] = [];
  for (const part of query.split(JOINS).map((p) => p.trim())) {
    const words = plain(part).split(" ").filter((w) => w && !FILLER.has(w));
    if (!words.length) continue;
    const { best, exact } = ask(part);
    if (best && isCrisis(best)) return none;
    if (best && names(part, best)) {
      if (!steps.some((e) => entryKey(e) === entryKey(best))) steps.push(best);
    } else if ((!best || !exact) && words.length > 1) missed.push(part);
  }
  return steps.length > 1 ? { steps, missed } : none;
}

/** True when a part names the entry's subject, not just a word in its text. */
function names(part: string, entry: Entry) {
  const asked = tokens(reword(part));
  const item = index.find((i) => entryKey(i.entry) === entryKey(entry))!;
  return asked.some((w) => item.words.has(w)) || item.phrases.some((p) => p.every((w) => asked.includes(w)));
}

/** Situations to offer next, taking turns between the guides already chosen. */
export function alongside(chosen: Entry[]): Guide[] {
  const from = chosen.flatMap((e) => (e.kind === "guide" ? [e.guide] : []));
  const ids: string[] = [];
  for (let i = 0; i < 4; i++) for (const g of from) if (g.next?.[i]) ids.push(g.next[i]);
  return [...new Set(ids)].flatMap((id) => guides.filter((g) => g.id === id && !from.includes(g))).slice(0, 4);
}

export const entryKey = (e: Entry) => (e.kind === "guide" ? e.guide.id : e.resource.name + e.resource.url);

const unique = (list: Entry[]) => {
  const seen = new Set<string>();
  return list.filter((e) => !seen.has(entryKey(e)) && seen.add(entryKey(e)));
};

/** The resources listed under a guide, in the order the guide names them. */
export const alsoFor = (guide: Guide): Entry[] =>
  guide.also.flatMap((name) => resources.filter((r) => r.name === name).map((resource) => ({ kind: "resource", resource }) as Entry));
