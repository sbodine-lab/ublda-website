// Short answers for the hour someone needs the resources page. Every fact was
// read on the linked official page on the `checked` date. Offices change their
// hours, phone lines and deadlines, so recheck each source before moving a date.

export type GuideStep = {
  text: string;
  url?: string;
  label?: string;
  phone?: string;
};

export type Guide = {
  id: string;
  question: string;
  need: string;
  answer: string;
  steps: GuideStep[];
  timing?: string;
  sources: string[];
  checked: string;
};

export type EmailTemplate = {
  id: string;
  title: string;
  subject: string;
  body: string;
};

// One need beyond the ids already on the page, in the same [id, label] shape.
export const guideNeeds: [string, string][] = [["campus", "Housing and events"]];

const SSD = "https://studentaccessibility.umich.edu";
const SSD_FORM = "https://umich-accommodate.symplicity.com/public_accommodation/";
const ACCOMMODATE = "https://umich-accommodate.symplicity.com/";
const checked = "2026-12-21";

export const guides: Guide[] = [
  {
    id: "crisis-now",
    question: "I’m having a panic attack or a crisis and it’s 2 am. Who picks up?",
    need: "urgent",
    answer:
      "Call CAPS at 734-764-8312 and press 0. When the office is closed, a mental health professional answers. If anyone is in danger, call 911 first.",
    steps: [
      { text: "If you or someone else is in danger, call 911.", phone: "911" },
      {
        text: "Call CAPS and press 0 when prompted. It works day and night and costs students nothing.",
        phone: "734-764-8312",
        label: "CAPS",
      },
      {
        text: "Call or text 988 to reach a crisis counselor anywhere in the country. Deaf and hard of hearing callers can use ASL by videophone, text or chat.",
        phone: "988",
        url: "https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/",
        label: "988 in ASL, text or chat",
      },
      {
        text: "To see someone in person at any hour, go to U-M Psychiatric Emergency Services at 1500 E. Medical Center Drive. Emergency department fees apply.",
        phone: "734-936-5900",
        label: "Psychiatric Emergency Services",
      },
      {
        text: "When CAPS is open, walk in for urgent counseling on the fourth floor of the Michigan Union.",
        url: "https://uhc.umich.edu/emergencyurgent-care",
        label: "All urgent care options",
      },
    ],
    timing: "The CAPS after-hours line and 988 are open day and night.",
    sources: [
      "https://uhc.umich.edu/emergencyurgent-care",
      "https://uhc.umich.edu/counseling-psychological-services",
      "https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/",
    ],
    checked,
  },
  {
    id: "newly-diagnosed",
    question: "I was just diagnosed and the semester already started. Is it too late?",
    need: "start",
    answer:
      "No. You can register with Services for Students with Disabilities (SSD) at any point in the semester and meet a coordinator before your paperwork is ready. Start now, because accommodations do not reach back to earlier exams or assignments.",
    steps: [
      {
        text: "Fill out SSD’s Student Initial Information Form.",
        url: SSD_FORM,
        label: "Start the form",
      },
      { text: "Watch your U-M email for a link to book your welcome meeting, in person or virtual." },
      {
        text: "Bring what you have, such as a clinician’s letter, medical records or an old IEP or 504 plan. If it falls short, ask whether provisional accommodations fit.",
        url: `${SSD}/documentation`,
        label: "What counts as documentation",
      },
      {
        text: "Once you are approved, request letters for your classes in Accommodate. Your instructors get them by email.",
        url: `${SSD}/semesterrequest`,
        label: "Request your letters",
      },
      {
        text: "Stuck at any point? Call or email SSD at SSDOffice@umich.edu.",
        phone: "734-763-3000",
        label: "SSD",
      },
    ],
    timing:
      "SSD says the process is slower at the start of the semester and around midterms and finals. Provisional accommodations are typically approved for one semester.",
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
    id: "injury-before-exams",
    question: "I have a concussion or a broken wrist and exams are close. What do I do?",
    need: "injury",
    answer:
      "SSD supports temporary injuries too, and you can meet with a coordinator before you have paperwork. Contact SSD and your instructors the same day.",
    steps: [
      {
        text: "Get medical advice first. A UHS nurse will call you back day or night. Call 911 in an emergency.",
        phone: "734-764-8320",
        label: "UHS nurse advice",
      },
      {
        text: "Send SSD the initial form. If you are already registered, add a temporary injury request in Accommodate instead.",
        url: SSD_FORM,
        label: "SSD form",
      },
      {
        text: "Email each instructor today. Say you are injured, that you have contacted SSD and which exam or deadline is at risk. Instructors can arrange a one-time change when time is short.",
      },
      {
        text: "If several classes are affected, ask the Dean of Students Office to help you communicate with faculty. You can walk in to Suite 3100 of the Michigan Union.",
        phone: "734-764-7420",
        label: "Dean of Students",
        url: "https://deanofstudents.umich.edu/student-support/critical-incident-response/academic-concerns/",
      },
      {
        text: "If only a final exam or paper is left, ask your instructor about an Incomplete. LSA allows it for serious illness. Other schools set their own rules.",
        url: "https://lsa.umich.edu/lsa/academics/lsa-academic-policies-and-procedures/incompletes.html",
        label: "LSA Incomplete rules",
      },
    ],
    timing:
      "SSD recommends at least one week of notice for testing accommodations and more for finals. On short notice, not everything can be arranged.",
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
    question: "My professor is ignoring my accommodation letter. What now?",
    need: "barrier",
    answer:
      "Tell your SSD coordinator now. Instructors must talk with SSD before denying an accommodation, so you do not have to argue it alone.",
    steps: [
      {
        text: "Check that this semester’s letter went out. You request letters again every semester.",
        url: ACCOMMODATE,
        label: "Open Accommodate",
      },
      { text: "Email your professor to set a time to talk. Our template below gets you started." },
      {
        text: "No answer or a no? Email your coordinator, listed at the bottom of your letter. Include the date you wrote and the next exam or deadline.",
        phone: "734-763-3000",
        label: "SSD",
      },
      {
        text: "If you want help talking with faculty, contact the Dean of Students Office.",
        phone: "734-764-7420",
        label: "Dean of Students",
      },
      {
        text: "If you believe this is discrimination, you can report it to the Equity, Civil Rights and Title IX Office (ECRT).",
        url: "https://ecrt.umich.edu/reporting/",
        phone: "734-763-0235",
        label: "ECRT",
      },
    ],
    timing: "Accommodations are not retroactive, so write before the next exam and not after it.",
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
    question: "SSD turned down something I asked for. Can I push back?",
    need: "barrier",
    answer:
      "Yes. Talk with your coordinator first, then send SSD a written appeal within 15 business days.",
    steps: [
      {
        text: "Email your SSD coordinator to set up a meeting about the written decision. Explain the barrier you still face and ask what else could solve it.",
      },
      {
        text: "Still not settled? Email a written appeal to SSD Leadership at SSDOffice@umich.edu.",
        url: `${SSD}/appeal`,
        label: "Appeal steps",
      },
      {
        text: "The next step is a written appeal to the ADA Coordinator at ADACoordinator@umich.edu, also within 15 business days.",
      },
      {
        text: "For confidential and impartial advice at any stage, talk with the Office of the Student Ombuds.",
        url: "https://ombuds.umich.edu/",
        phone: "734-763-3545",
        label: "Student Ombuds",
      },
    ],
    timing: "SSD Leadership answers in writing within 15 business days of receiving your appeal.",
    sources: [`${SSD}/appeal`, "https://ombuds.umich.edu/"],
    checked,
  },
  {
    id: "elevator-out",
    question: "The elevator is out and I have class or an exam upstairs. Who do I call?",
    need: "barrier",
    answer:
      "Call the Facilities Service Center at 734-647-2059, day or night. Then tell your instructor you cannot reach the room.",
    steps: [
      {
        text: "Call Facilities with the building and which elevator or door is broken. Use the same number for snow or ice blocking your way.",
        phone: "734-647-2059",
        label: "Facilities Service Center",
      },
      {
        text: "Email or call your instructor right away. Say the elevator is out and ask to move the exam or join another way.",
      },
      {
        text: "Call SSD if you cannot reach your instructor or the exam cannot move.",
        phone: "734-763-3000",
        label: "SSD",
      },
      {
        text: "Report it in the Access U-M app with a photo so there is a record. You can stay anonymous.",
        url: "https://disability.umich.edu/resources/access-app/",
        label: "Access U-M app",
      },
      { text: "In a residence hall, tell your RA or building manager too." },
    ],
    timing: "Facilities takes these calls 24 hours a day, 7 days a week.",
    sources: [
      `${SSD}/ssd`,
      `${SSD}/university-resources`,
      `${SSD}/paratransit`,
      "https://cgs.fo.umich.edu/grounds-services/request-snow-removal/",
      "https://disability.umich.edu/resources/access-app/",
    ],
    checked,
  },
  {
    id: "ride-on-crutches",
    question: "I’m on crutches. How do I get across campus?",
    need: "injury",
    answer:
      "U-M paratransit gives free curb-to-curb rides on weekdays once SSD approves you. If you drive, a state placard gets you a free Blue parking permit.",
    steps: [
      {
        text: "Ask SSD for paratransit on the initial form. If you are already registered, use a supplemental request in Accommodate.",
        url: `${SSD}/paratransit`,
        label: "How to get approved",
      },
      {
        text: "Once you are approved, book each ride at least one business day ahead.",
        url: "https://ltp.umich.edu/campus-transit/paratransit/",
        phone: "734-764-7475",
        label: "U-M Paratransit",
      },
      {
        text: "During fall, winter and spring breaks and in spring and summer terms, book with Golden Limousine instead.",
        phone: "734-668-8282",
        label: "Golden Limousine",
      },
      {
        text: "If you drive, ask your clinician to complete the state placard application. Your first placard is free and a temporary one lasts one to six months.",
        url: "https://www.michigan.gov/sos/all-services/disability-parking-placard",
        label: "Michigan placard",
      },
      {
        text: "With a placard, fill out U-M’s online form for your Blue permit.",
        url: "https://ltp.umich.edu/parking/accessible-parking/",
        phone: "734-764-8291",
        label: "Student accessible permit",
      },
    ],
    timing: "Paratransit runs on weekdays only. The booking line is open Monday to Friday, 8 a.m. to 3 p.m.",
    sources: [
      `${SSD}/paratransit`,
      `${SSD}/submitting-a-supplemental-request`,
      "https://ltp.umich.edu/campus-transit/paratransit/",
      "https://ltp.umich.edu/parking/accessible-parking/",
      "https://www.michigan.gov/sos/all-services/disability-parking-placard",
    ],
    checked,
  },
  {
    id: "evaluation-cost",
    question: "I think I have ADHD but I can’t afford an evaluation. What can I do?",
    need: "money",
    answer:
      "Talk with SSD before you pay for anything. You can meet a coordinator without paperwork and ask what documentation would be enough in your case.",
    steps: [
      {
        text: "Send SSD the initial form and book a welcome meeting. Ask whether provisional accommodations fit while you sort out an evaluation.",
        url: SSD_FORM,
        label: "SSD form",
      },
      {
        text: "See a UHC primary care clinician. They evaluate mental health concerns and manage medication. Most visits are covered by the health fee in your tuition.",
        url: "https://uhc.umich.edu/primary-care-clinic",
        phone: "734-764-8320",
        label: "UHC primary care",
      },
      {
        text: "Ask your insurer what it pays for ADHD testing. The Campus Insurance Office helps students who have little or no coverage.",
        url: "https://uhc.umich.edu/insurance",
        phone: "734-764-5182",
        label: "Campus Insurance Office",
      },
      {
        text: "If you need full testing, compare MARI’s price and wait with other clinics. MARI lists $2,245 to $4,500 without coverage, and its financial assistance excludes enrolled college students.",
        url: "https://mari.umich.edu/client-support/fees-insurance/",
        phone: "734-615-7853",
        label: "MARI fees",
      },
      {
        text: "You can get support without a diagnosis. The ADHD Student Group does not ask for one.",
        url: "https://maizepages.umich.edu/organization/adhd_student_group",
        label: "ADHD Student Group",
      },
    ],
    timing: "MARI says its wait for adult testing is over a year.",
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
    question: "I’m too sick to finish the term. What happens to my aid and tuition?",
    need: "money",
    answer:
      "Talk with your academic advisor and the Office of Financial Aid before you drop anything. The date you withdraw decides how much tuition comes back and how much aid you may have to repay.",
    steps: [
      {
        text: "Ask your advisor about every option, including dropping one class or taking an Incomplete.",
      },
      {
        text: "Ask Financial Aid what you would owe. If you leave all your classes before finishing more than 60 percent of the semester, you may have to repay some or all of your aid.",
        url: "https://finaid.umich.edu/managing-your-aid/leaving-u-m/withdrawing-classes",
        label: "Withdrawing and aid",
      },
      {
        text: "On an F-1 or J-1 visa, contact the International Center before you make any change.",
        url: "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load",
        label: "Reduced course load",
      },
      {
        text: "Withdraw through your own school. Ross students contact the Ross Registrar at rossregistrarsoffice@umich.edu. LSA students use MyAdvising.",
        url: "https://rossweb.bus.umich.edu/academics/registration/registration-information/",
        phone: "734-647-4933",
        label: "Ross Registrar",
      },
      {
        text: "If bills are piling up, ask the Dean of Students Office about emergency funding. It can help with medical costs, rent, food and travel but not tuition.",
        url: "https://deanofstudents.umich.edu/student-support/critical-incident-response/financial-concerns/",
        phone: "734-764-7420",
        label: "Emergency funding",
      },
    ],
    timing:
      "For Winter 2027, the Registrar lists a full tuition refund for term withdrawals through February 2, half from February 3 to 22 and none after that. Business students should check the Ross calendar.",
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
    question: "I’m on a student visa and too sick for a full load. Can I drop a class?",
    need: "injury",
    answer:
      "Possibly, but get approval from the U-M International Center before you drop below full time. Dropping first can cost you your F-1 or J-1 status.",
    steps: [
      {
        text: "Stay enrolled and contact the International Center first.",
        url: "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load",
        label: "Reduced course load rules",
      },
      {
        text: "Get a letter from a medical doctor, doctor of osteopathy or licensed clinical psychologist. It must recommend part-time study or no study and name the semester. It does not need to detail your diagnosis.",
      },
      {
        text: "Submit a Reduced Course Load request in M-Passport and wait for the approval before you change your schedule.",
        url: "https://mpassport.umich.edu/_portal/",
        label: "M-Passport",
      },
      {
        text: "Ask the health insurance advisor how your coverage works. You must stay insured.",
        url: "https://internationalcenter.umich.edu/healthins",
        phone: "734-647-2303",
        label: "Insurance advisor",
      },
    ],
    timing:
      "You need a new approval each term, up to 12 months in total per degree level. The letter cannot be dated more than 30 days before the term starts.",
    sources: [
      "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load",
      "https://internationalcenter.umich.edu/healthins",
    ],
    checked,
  },
  {
    id: "tell-a-recruiter",
    question: "Do I have to tell a recruiter about my disability?",
    need: "career",
    answer:
      "No. It is your choice, and an employer generally cannot ask about a disability before making an offer. The usual time to bring it up is when you need an accommodation.",
    steps: [
      {
        text: "Decide what would make the interview work for you, such as captions, extra time or a step-free room.",
      },
      {
        text: "If you need something, ask as soon as you know. You can ask aloud or in writing, in plain English. Our template below keeps it short.",
        url: "https://www.eeoc.gov/laws/guidance/job-applicants-and-ada",
        label: "EEOC guide for applicants",
      },
      {
        text: "Share only the basics. If the need is not obvious, the employer may ask for reasonable documentation and must keep it confidential.",
      },
      {
        text: "Talk it through first with the Job Accommodation Network. It is free and confidential.",
        url: "https://askjan.org/articles/Dos-and-Don-ts-of-Disclosure.cfm",
        phone: "800-526-7234",
        label: "JAN on disclosure",
      },
      {
        text: "If you think an employer broke the rules, call the EEOC.",
        phone: "800-669-4000",
        label: "EEOC",
      },
    ],
    timing: "These federal rules cover employers with 15 or more employees.",
    sources: [
      "https://www.eeoc.gov/laws/guidance/job-applicants-and-ada",
      "https://askjan.org/articles/Dos-and-Don-ts-of-Disclosure.cfm",
      "https://askjan.org/articles/Job-Application-Interview-Stage-Dos-and-Donts.cfm",
    ],
    checked,
  },
  {
    id: "animal-in-housing",
    question: "Can I have my support animal or service animal in the dorm?",
    need: "campus",
    answer:
      "You can request a support animal for campus housing through SSD. A trained service animal can go wherever the public is allowed on campus.",
    steps: [
      {
        text: "For a support animal, send SSD the initial form and say it is about housing. Already registered? Use a supplemental request in Accommodate.",
        url: SSD_FORM,
        label: "SSD form",
      },
      {
        text: "Get documentation from your clinician. SSD asks for it when it reviews housing requests.",
        url: `${SSD}/housing`,
        label: "Housing accommodations",
      },
      {
        text: "Plan for where a support animal cannot go. Dining halls, classrooms and gyms are off limits.",
        url: `${SSD}/animals-on-campus`,
        label: "Animals on campus",
      },
      {
        text: "For a service animal, you do not need a vest, ID or paperwork. Email ADACoordinator@umich.edu if someone turns you away.",
      },
      {
        text: "Skip websites that sell registration. U-M’s Disability Equity Office says there is no state or national registry for service animals.",
        url: "https://disability.umich.edu/assistance-animals/",
        label: "Assistance animals",
      },
    ],
    sources: [
      `${SSD}/animals-on-campus`,
      `${SSD}/housing`,
      "https://disability.umich.edu/assistance-animals/",
    ],
    checked,
  },
  {
    id: "club-event-access",
    question: "Someone needs an interpreter for a club event. Who sets it up?",
    need: "campus",
    answer:
      "The club does. U-M’s Disability Equity Office does not book interpreters or live captions for student organizations, so organizers need to plan and budget early.",
    steps: [
      {
        text: "Going to the event? Tell the organizer what you need as early as you can. If it is for a class, contact SSD at SSDRequest@umich.edu instead.",
        url: "https://disability.umich.edu/services/accommodations/events/",
        label: "Requests for campus events",
      },
      {
        text: "Running it? Check that an interpreter or captioner is free before you announce the date. If a U-M department is hosting with you, ask whether it can make the request.",
        url: "https://disability.umich.edu/services/asl-cart/",
        label: "Who U-M covers",
      },
      {
        text: "Put a name, phone number and email for access requests on every invitation. U-M’s guide has wording you can copy and a full checklist.",
        url: "https://disability.umich.edu/resources/accessible-events/",
        label: "Accessible events guide",
      },
      {
        text: "Ask Central Student Government whether its funding can cover the cost. Its policy does not mention interpreters, so email org.funding@umich.edu first.",
        url: "https://www.csg.umich.edu/funding-policies",
        label: "Student org funding",
      },
      {
        text: "If someone asks for ASL, do not swap in captions without talking with them. ASL and written English are different languages.",
      },
    ],
    timing: "U-M’s sample event notice asks for at least two weeks to arrange live captions.",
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
    id: "parent-helping",
    question: "My parent wants to help. Can they talk to SSD for me?",
    need: "start",
    answer:
      "Only if you say so in writing. You make the request, and a parent can join the conversation after you send SSD a signed consent form.",
    steps: [
      {
        text: "Fill out SSD’s initial form yourself. SSD sends its emails to your U-M address only.",
        url: SSD_FORM,
        label: "SSD form",
      },
      {
        text: "If you want a parent in the meeting, send SSD the FERPA consent form before you book it.",
        url: "https://drive.google.com/file/d/1-sOdjjLusm3QN4kNmEMVZqFt7IT2tN5O/view?usp=sharing",
        label: "Consent form",
      },
      { text: "You can change your mind at any time by emailing SSD from your U-M account." },
      {
        text: "Parents worried about a student’s health can read UHC’s page for families.",
        url: "https://uhc.umich.edu/parents-loved-ones-resources",
        label: "For parents and loved ones",
      },
    ],
    sources: [
      `${SSD}/student-understanding-accommodations`,
      `${SSD}/applying-for-accommodations`,
      "https://uhc.umich.edu/parents-loved-ones-resources",
    ],
    checked,
  },
];

// Two emails to copy and send. Neither one names a diagnosis, because neither
// reader needs it: SSD letters leave it out and JAN advises sharing the basics.
export const templates: EmailTemplate[] = [
  {
    id: "professor-letter",
    title: "Talk with a professor about your accommodation letter",
    subject: "Accommodations in [course and section]",
    body: `Hi Professor [last name],

I’m in [course and section] this semester. You should have an email with my accommodation letter from Services for Students with Disabilities (SSD).

Could we find 10 minutes this week to plan how it will work in your class? The accommodations that matter most here are [accommodation] and [accommodation]. The first date they affect is [exam, quiz or deadline and its date].

I’m free [two or three times] and can meet in person or on Zoom. If you have questions about the letter, my SSD coordinator is listed at the bottom of it.

Thank you,
[your name]`,
  },
  {
    id: "recruiter-interview",
    title: "Ask a recruiter for an interview accommodation",
    subject: "Accommodation request for my [role] interview",
    body: `Hi [recruiter’s name],

Thank you for the invitation to interview for [role] on [date]. I’m looking forward to it.

I have a disability and need [accommodation, such as live captions, extra time on the assessment or a step-free room] for the interview. [One sentence on how it works, such as “Captions built into Zoom or Teams are fine.”]

Could you confirm this by [date], or put me in touch with the person who handles accommodations? I’m glad to answer questions about the setup.

Thank you,
[your name]
[phone or email]`,
  },
];
