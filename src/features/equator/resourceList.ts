export type Resource = {
  category: string;
  name: string;
  summary: string;
  url: string;
  needs: string[];
  phone?: string;
  where?: string;
  /** Everyday words people type for this, comma separated. Search only. */
  find?: string;
};
// Checked on 2026-12-21 against each office's own page. Three federal pages
// (two on ed.gov, one on ssa.gov) block automated checks, so open those by hand.
export const resources: Resource[] = [
  {
    "category": "Accommodations and testing",
    "name": "Services for Students with Disabilities (SSD)",
    "summary": "Get extra time, note-taking support, housing changes and other accommodations approved by U-M's disability office.",
    "url": "https://studentaccessibility.umich.edu/ssd",
    "needs": [
      "start"
    ],
    "phone": "734-763-3000",
    "where": "G-664 Haven Hall, 505 S. State St., 8 a.m. to 5 p.m."
  },
  {
    "category": "Accommodations and testing",
    "name": "Get Connected with SSD",
    "summary": "Register in three steps: send the initial form, book a welcome meeting and meet your coordinator.",
    "url": "https://studentaccessibility.umich.edu/applying-for-accommodations",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Accommodate (SSD student portal)",
    "summary": "Request your accommodation letters each semester and ask for paratransit, housing or temporary injury support.",
    "url": "https://umich-accommodate.symplicity.com/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Testing Accommodation Centers (TAC)",
    "find": "tac, testing center, test center",
    "summary": "See how extra time and other exam accommodations work. Your instructor books the center, not you.",
    "url": "https://studentaccessibility.umich.edu/student-testing-accommodations",
    "needs": [
      "exams"
    ],
    "phone": "734-763-1334",
    "where": "CCCB 0350, 1225 Geddes Ave. and MLB B119, 812 Washington St."
  },
  {
    "category": "Accommodations and testing",
    "name": "SSD Housing Accommodations",
    "find": "housing, dorm, dorms, room, roommate, single room, residence hall, live, air conditioning, housing accommodation",
    "summary": "Request a campus housing accommodation and see which reasons SSD usually turns down.",
    "url": "https://studentaccessibility.umich.edu/housing",
    "needs": [
      "start",
      "campus"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Ross: Working with Students with Disabilities",
    "summary": "See how Ross handles accommodation letters and exams, including the one week of notice for testing.",
    "url": "https://rossweb.bus.umich.edu/academics/studentresources/working-students-disabilities/",
    "needs": [
      "exams"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Temporary Injury or New Condition: SSD Intake Form",
    "summary": "Start here for a concussion, a broken limb, crutches or surgery recovery. SSD supports temporary conditions too.",
    "url": "https://umich-accommodate.symplicity.com/public_accommodation/",
    "needs": [
      "injury",
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "GMAT, GRE, LSAT and MCAT Accommodations (SSD)",
    "find": "gmat, gre, lsat, mcat, grad school, law school, med school, standardized test, admissions test, time lsat, time gre, time gmat, time mcat, extra time lsat, extra time gre, extra time gmat, extra time mcat",
    "summary": "Start six months to a year ahead, and ask SSD to verify the accommodations you already have.",
    "url": "https://studentaccessibility.umich.edu/tpt",
    "needs": [
      "exams",
      "career"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Reduced Course Load for International Students",
    "summary": "Get International Center approval before you drop below full time for a medical reason on an F-1 or J-1 visa.",
    "url": "https://internationalcenter.umich.edu/isss/enrollment/reduced-course-load",
    "needs": [
      "injury"
    ],
    "where": "1500 Student Activities Building"
  },
  {
    "category": "Accommodations and testing",
    "name": "Accommodations Abroad (SAAS)",
    "find": "abroad, study abroad, overseas, travel",
    "summary": "Read before you pick a study abroad program. U-M accommodations are not guaranteed overseas.",
    "url": "https://studentaccessibility.umich.edu/getting-involved",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Animals on Campus (SSD)",
    "summary": "Learn where service animals can go and how to request a support animal in campus housing.",
    "url": "https://studentaccessibility.umich.edu/animals-on-campus",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "MARI Testing Services",
    "find": "evaluation, learning disability, dyslexia, mari",
    "summary": "Get tested for ADHD or a learning disability. The adult wait is over a year and MARI does not test adults for autism.",
    "url": "https://mari.umich.edu/our-services/testing-services/",
    "needs": [
      "start",
      "money"
    ],
    "phone": "734-615-7853"
  },
  {
    "category": "Accommodations and testing",
    "name": "GRE Disability Accommodations",
    "summary": "Request GRE accommodations from ETS before scheduling your test.",
    "url": "https://www.ets.org/gre/test-takers/general-test/register/disability-accommodations.html",
    "needs": [
      "exams"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "LSAT Accommodations",
    "summary": "Request LSAT accommodations from LSAC by the deadline for your test date.",
    "url": "https://www.lsac.org/lsat/register-lsat/accommodations",
    "needs": [
      "exams"
    ]
  },
  {
    "category": "Academic support and learning",
    "name": "Academic Support and Access Partnerships (ASAP)",
    "find": "coaching, tutor, tutoring, planning, time management, executive function, organized, study skills, procrastinate, neurodivergent, autism, autistic",
    "summary": "Get coaching and workshops on planning, focus, study skills and stress if you are a disabled or neurodivergent student.",
    "url": "https://studentaccessibility.umich.edu/asap",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Academic support and learning",
    "name": "Sweetland Center for Writing",
    "find": "writing, essay, paper",
    "summary": "Meet with a writing consultant in person or online about any stage of a course paper.",
    "url": "https://lsa.umich.edu/sweetland",
    "needs": []
  },
  {
    "category": "Academic support and learning",
    "name": "Ross BBA Coaching and Advising",
    "summary": "Ross academic advisors, peer coaches and career coaches for BBA students.",
    "url": "https://michiganross.umich.edu/undergraduate/bba/curriculum/coaching-and-advising",
    "needs": []
  },
  {
    "category": "Academic support and learning",
    "name": "U-M Library Accessibility Support",
    "find": "library, books, sensory",
    "summary": "Get library materials in accessible formats, have books pulled from shelves or borrow a sensory kit or weighted lap pad.",
    "url": "https://www.lib.umich.edu/about-us/about-library/accessibility/accessibility-support/",
    "needs": []
  },
  {
    "category": "Academic support and learning",
    "name": "Navigating College (Autistic Self Advocacy Network)",
    "summary": "Handbook written by autistic adults on self-advocacy in college.",
    "url": "https://autisticadvocacy.org/book/navigating-college/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Academic support and learning",
    "name": "Bookshare",
    "find": "textbook, ebook, audiobook, reading, print, dyslexia, dyslexic",
    "summary": "Get free accessible ebooks and textbooks if a disability makes print hard to read.",
    "url": "https://www.bookshare.org/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "SAAS Disability Scholarships",
    "find": "scholarship, financial aid, tuition, pay for school, fafsa",
    "summary": "Find scholarships for students registered with SSD. You need a FAFSA on file, and winter applications open in early January.",
    "url": "https://studentaccessibility.umich.edu/scholarships",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Withdrawing From Classes (Financial Aid)",
    "summary": "Read before a medical withdrawal or a dropped class to see what aid you might have to repay.",
    "url": "https://finaid.umich.edu/managing-your-aid/leaving-u-m/withdrawing-classes",
    "needs": [
      "money",
      "injury"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Term Withdrawal Refund Dates (Registrar)",
    "summary": "Check how much tuition you get back by the date you withdraw. Business students follow the Ross calendar.",
    "url": "https://teamdynamix.umich.edu/TDClient/152/Portal/KB/Article/7516/Withdraw-From-a-Term",
    "needs": [
      "money",
      "injury"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Dean of Students Emergency Funding",
    "find": "money, rent, bills, medical bill, afford, funding, emergency funding, emergency money, grant, loan, financial help, evicted",
    "summary": "Apply for help with a medical bill insurance won't cover, rent, food or emergency travel. It does not pay tuition.",
    "url": "https://deanofstudents.umich.edu/student-support/critical-incident-response/financial-concerns/",
    "needs": [
      "money",
      "urgent"
    ],
    "phone": "734-764-7420"
  },
  {
    "category": "Money and benefits",
    "name": "Tuition Refund Insurance for Medical Withdrawal",
    "summary": "Insure your tuition against a medical withdrawal. Buy before the first day of classes and read the pre-existing condition rules first.",
    "url": "https://uhc.umich.edu/tuition-refund-insurance-plan",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Campus Insurance Office (UHC)",
    "find": "insurance, uninsured, coverage, health insurance",
    "summary": "Get help finding health coverage if you are uninsured or your plan does not cover enough.",
    "url": "https://uhc.umich.edu/insurance",
    "needs": [
      "money"
    ],
    "phone": "734-764-5182"
  },
  {
    "category": "Money and benefits",
    "name": "Maize & Blue Cupboard",
    "find": "food, groceries, hungry, hunger, pantry, eat, afford food, snap",
    "summary": "Book an appointment for groceries and kitchen supplies at no cost when money is tight.",
    "url": "https://mbc.studentlife.umich.edu/",
    "needs": [
      "money"
    ],
    "where": "Betsy Barbour basement, 417 Maynard St."
  },
  {
    "category": "Money and benefits",
    "name": "MiABLE",
    "find": "savings, able account, benefits",
    "summary": "Save money in a tax-advantaged account without losing SSI or Medicaid eligibility.",
    "url": "https://www.michigan.gov/miable",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "SSA Student Earned Income Exclusion",
    "find": "ssi, social security, benefits",
    "summary": "See how much you can earn under age 22 while in school without reducing SSI.",
    "url": "https://www.ssa.gov/ssi/spotlights/spot-student-earned-income.htm",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Freedom to Work (Michigan Medicaid)",
    "find": "medicaid",
    "summary": "See Michigan's Medicaid coverage for people with disabilities who work.",
    "url": "https://www.michigan.gov/mdhhs/assistance-programs/medicaid/portalhome/beneficiaries/programs/freedom-to-work",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Disability Benefits 101 Michigan",
    "find": "benefits, ssdi, ssi, lose benefits",
    "summary": "Estimate how a job or internship would change your benefits and health coverage.",
    "url": "https://mi.db101.org/",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Technology and assistive tools",
    "name": "Knox Center",
    "find": "computer lab, quiet space, computer, quiet",
    "summary": "Work in a quiet, accessible computer lab with assistive technology and lockers. SSD students get in with an Mcard.",
    "url": "https://accessibility.umich.edu/contact-services/assistive-tech-support/knox-center",
    "needs": [],
    "where": "Room 2064, Shapiro Library"
  },
  {
    "category": "Technology and assistive tools",
    "name": "Adaptive Software & Hardware",
    "find": "screen reader, jaws, nvda, zoomtext, magnifier, software, text to speech, blind, vision",
    "summary": "Find the screen readers, magnifiers and text-to-speech tools on campus computers and the ones you can download.",
    "url": "https://accessibility.umich.edu/contact-services/assistive-tech-support/software-hardware",
    "needs": []
  },
  {
    "category": "Technology and assistive tools",
    "name": "Digital Accessibility at U-M",
    "find": "website, pdf, document, slides, canvas",
    "summary": "Get help making a website, document or slide deck accessible.",
    "url": "https://accessibility.umich.edu/",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Technology and assistive tools",
    "name": "ASL & CART Services",
    "summary": "See who can get ASL interpreters or live captions from U-M. Student organizations are not covered, and SSD arranges them for classes.",
    "url": "https://disability.umich.edu/services/asl-cart/",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Technology and assistive tools",
    "name": "Accessible Events Guide (Disability Equity Office)",
    "summary": "Plan a club event people can attend, with checklists and invitation wording to copy.",
    "url": "https://disability.umich.edu/resources/accessible-events/",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Technology and assistive tools",
    "name": "Assistive Technology (SSD)",
    "find": "laptop, computer, tablet, ipad, equipment, borrow, technology, assistive technology, notes, note taking, notetaking, take notes, smartpen, dictation, recording, record lecture, genio, read write, software",
    "summary": "Compare note-taking, text-to-speech and dictation tools, borrow equipment and get Read&Write free.",
    "url": "https://studentaccessibility.umich.edu/assistive-technology",
    "needs": []
  },
  {
    "category": "Getting around campus",
    "name": "Paratransit (Logistics, Transportation & Parking)",
    "summary": "Get free curb-to-curb rides on weekdays if you can't use campus buses. SSD approves students, then you book one business day ahead.",
    "url": "https://ltp.umich.edu/campus-transit/paratransit/",
    "needs": [
      "injury"
    ],
    "phone": "734-764-7475"
  },
  {
    "category": "Getting around campus",
    "name": "Accessible Parking",
    "summary": "Get a free Blue parking permit if you have a state disability placard or plate, or ask for another parking accommodation.",
    "url": "https://ltp.umich.edu/parking/accessible-parking/",
    "needs": [
      "injury"
    ],
    "phone": "734-764-8291"
  },
  {
    "category": "Getting around campus",
    "name": "Facilities & Parking Map",
    "summary": "Campus map with accessibility layers and a high-contrast view.",
    "url": "https://map.fo.umich.edu/",
    "needs": []
  },
  {
    "category": "Getting around campus",
    "name": "Broken Elevators, Doors and Snow (Facilities Service Center)",
    "summary": "Call any hour about a broken elevator, a dead door opener or snow and ice blocking your way.",
    "url": "https://cgs.fo.umich.edu/grounds-services/request-snow-removal/",
    "needs": [
      "barrier",
      "urgent",
      "injury"
    ],
    "phone": "734-647-2059"
  },
  {
    "category": "Getting around campus",
    "name": "Evacuation If You Cannot Use Stairs (DPSS)",
    "find": "fire, fire alarm, evacuation, evacuate, stairs",
    "summary": "Plan ahead for a fire alarm: who to tell, how to use a buddy and when to move sideways instead of down.",
    "url": "https://dpss.umich.edu/prevention-and-training/safety-tips/emergency-response/evacuations/",
    "needs": [
      "injury",
      "campus"
    ]
  },
  {
    "category": "Getting around campus",
    "name": "Michigan Stadium Guide for Guests with a Disability",
    "find": "football, stadium, game, big house, tickets",
    "summary": "Check accessible seating, entrances, shuttles and parking before a football game.",
    "url": "https://mgoblue.com/sports/2022/8/23/michigan-stadium-guide-for-guests-with-a-disability",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "University Health & Counseling (UHC)",
    "find": "doctor, nurse, clinic, clinician, sick, health, prescription, pharmacy, medicine, appointment, flu",
    "summary": "See a clinician, counselor or pharmacist. Most visits cost enrolled students nothing extra, and a nurse returns calls day or night.",
    "url": "https://uhc.umich.edu/",
    "needs": [
      "urgent",
      "injury"
    ],
    "phone": "734-764-8320",
    "where": "207 Fletcher St."
  },
  {
    "category": "Health and wellbeing",
    "name": "Counseling and Psychological Services (CAPS)",
    "find": "caps, counseling, therapy, therapist",
    "summary": "Get free counseling, groups or walk-in urgent help. After hours, press 0 to reach a mental health professional.",
    "url": "https://uhc.umich.edu/counseling-psychological-services",
    "needs": [
      "urgent"
    ],
    "phone": "734-764-8312",
    "where": "Michigan Union, 4th floor"
  },
  {
    "category": "Health and wellbeing",
    "name": "Uwill Teletherapy",
    "find": "teletherapy, online therapy, therapy, uwill",
    "summary": "Book free therapy by video, phone or chat, including evenings and weekends. Use CAPS or 988 in a crisis.",
    "url": "https://uhc.umich.edu/uwill",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Health and wellbeing",
    "name": "Wolverine Support Network",
    "find": "support group, peer support, lonely",
    "summary": "Join a free, private weekly support group of six to ten students, led by trained peers.",
    "url": "https://uhc.umich.edu/wolverine-support-network",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "Adaptive Sports and Fitness",
    "find": "sport, sports, gym, exercise, fitness, basketball, tennis, workout, recreation",
    "summary": "Adaptive sport and fitness programs open to disabled and non-disabled people.",
    "url": "https://studentaccessibility.umich.edu/asf",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "Dean of Students Office",
    "find": "missed exam, sick exam, missed class, missing class, absent, absence, family emergency, death in family, funeral, dean",
    "summary": "Walk in when life is getting in the way of class. Staff can help you talk with faculty and find support.",
    "url": "https://deanofstudents.umich.edu/",
    "needs": [
      "urgent",
      "money",
      "injury"
    ],
    "phone": "734-764-7420",
    "where": "Michigan Union, Suite 3100, Monday to Friday, 8 a.m. to 5 p.m."
  },
  {
    "category": "Health and wellbeing",
    "name": "Emergency/Urgent Care (UHC)",
    "summary": "Find who to call right now for a medical or mental health emergency, day or night.",
    "url": "https://uhc.umich.edu/emergencyurgent-care",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Health and wellbeing",
    "name": "Campus Safety Non-Emergency Line (DPSS)",
    "find": "unsafe, police, safety, followed, theft, stolen",
    "summary": "Call or text 377911 at any hour when you feel unsafe but it is not an emergency. Call 911 if it is.",
    "url": "https://dpss.umich.edu/about/contact-us/",
    "needs": [
      "urgent"
    ],
    "phone": "734-763-1131"
  },
  {
    "category": "Health and wellbeing",
    "name": "Sexual Assault Prevention and Awareness Center (SAPAC)",
    "find": "rape, raped, sexual assault, assault, assaulted, stalking, stalker, stalked, abuse, abusive, partner violence, domestic violence, sexual harassment, sapac",
    "summary": "Reach free, confidential support after sexual assault, stalking, harassment or partner violence, day or night.",
    "url": "https://sapac.umich.edu/",
    "needs": [
      "urgent"
    ],
    "phone": "734-936-3333"
  },
  {
    "category": "Health and wellbeing",
    "name": "Allergies & Special Diets (Michigan Dining)",
    "find": "allergy, allergies, celiac, gluten, diet, dining, dining hall, food allergy, peanut",
    "summary": "Contact the dining dietitians about allergies, celiac disease or a medical diet in the dining halls.",
    "url": "https://dining.umich.edu/about-our-food/allergies-special-diets/",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "Ross Student Wellness",
    "summary": "Ross students can book wellness coaching, reach the CAPS counselor at Ross and get Calm.",
    "url": "https://rossweb.bus.umich.edu/student-life/ross-student-wellness/",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "Washtenaw County CMH Crisis Line",
    "summary": "Call any hour for mental health crisis help or a mobile crisis team in Washtenaw County.",
    "url": "https://www.washtenaw.org/need-crisis-support",
    "needs": [
      "urgent"
    ],
    "phone": "734-544-3050"
  },
  {
    "category": "Health and wellbeing",
    "name": "Kellogg Eye Center Visual Rehabilitation Program",
    "find": "low vision, eye, eyes, vision, visual",
    "summary": "Try low vision technology and work with an occupational therapist on daily living skills.",
    "url": "https://www.uofmhealth.org/our-care/specialties-services/visual-rehabilitation-program",
    "needs": [],
    "phone": "734-764-4190",
    "where": "1000 Wall St."
  },
  {
    "category": "Health and wellbeing",
    "name": "988 Lifeline for Deaf and Hard of Hearing",
    "summary": "Reach a crisis counselor by ASL videophone, text or chat at any hour.",
    "url": "https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/",
    "needs": [
      "urgent"
    ],
    "phone": "988"
  },
  {
    "category": "Health and wellbeing",
    "name": "Crisis Text Line",
    "summary": "Text HOME to 741741 for free crisis support at any hour without making a call.",
    "url": "https://www.crisistextline.org/",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Career and employment",
    "name": "University Career Center",
    "find": "career, resume, career advising, find job, handshake, cover letter",
    "summary": "Book a career advising appointment, prepare for interviews and find jobs and internships in Handshake.",
    "url": "https://careercenter.umich.edu/",
    "needs": [
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Workplace Accommodations (Disability Equity Office)",
    "find": "campus job, work study, employee, staff",
    "summary": "Request an accommodation for a campus job or when you apply to work at U-M.",
    "url": "https://disability.umich.edu/services/accommodations/workplace-accommodations/",
    "needs": [
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Michigan Rehabilitation Services",
    "find": "vocational, job training, rehabilitation",
    "summary": "Get career counseling, training, assistive technology and job support from the state.",
    "url": "https://www.michigan.gov/leo/bureaus-agencies/mrs",
    "needs": [
      "career",
      "money"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Michigan Bureau of Services for Blind Persons",
    "find": "blind, low vision",
    "summary": "Get job training and independent living services from the state if you are blind or have low vision.",
    "url": "https://www.michigan.gov/leo/bureaus-agencies/bureau-of-services-for-blind-persons",
    "needs": [
      "money",
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Job Accommodation Network (JAN)",
    "summary": "Get free, confidential advice on accommodations at work and when to disclose a disability.",
    "url": "https://askjan.org/",
    "needs": [
      "career"
    ],
    "phone": "800-526-7234"
  },
  {
    "category": "Career and employment",
    "name": "EEOC: Job Applicants and the ADA",
    "summary": "Check what an employer may ask about disability and how to request an interview accommodation.",
    "url": "https://www.eeoc.gov/laws/guidance/job-applicants-and-ada",
    "needs": [
      "career"
    ],
    "phone": "800-669-4000"
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Access U-M App",
    "summary": "Report a broken elevator, door or website with a photo. You can stay anonymous.",
    "url": "https://disability.umich.edu/resources/access-app/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Report a Barrier Form (Disability Equity Office)",
    "summary": "Report an access barrier online or ask for captioning or training.",
    "url": "https://deo-umich-accommodate.symplicity.com/activity_provider_request/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Equity, Civil Rights & Title IX Office (ECRT) Reporting",
    "summary": "Report disability discrimination, harassment or retaliation.",
    "url": "https://ecrt.umich.edu/reporting/",
    "needs": [
      "barrier"
    ],
    "phone": "734-763-0235"
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Disability Equity Office",
    "summary": "Find U-M's ADA Coordinator and the rules on access for events, visitors and employees.",
    "url": "https://disability.umich.edu/",
    "needs": [
      "barrier"
    ],
    "where": "2030 Administrative Services, 1009 Greene St."
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Accommodation Appeals Process (SSD)",
    "summary": "Follow these steps and deadlines if SSD denies an accommodation you asked for.",
    "url": "https://studentaccessibility.umich.edu/appeal",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Instructor FAQ on Accommodations (SSD)",
    "find": "show professor",
    "summary": "Share this with a professor who is unsure. It says to talk with SSD before denying an accommodation.",
    "url": "https://studentaccessibility.umich.edu/instructor-faq",
    "needs": [
      "barrier",
      "exams"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Office of the Student Ombuds",
    "summary": "Talk confidentially with a neutral office when a dispute with the university is stuck.",
    "url": "https://ombuds.umich.edu/",
    "needs": [
      "barrier"
    ],
    "phone": "734-763-3545",
    "where": "3100 Michigan Union"
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Student Legal Services",
    "find": "lawyer, attorney, legal, house, lease, landlord, eviction, evicted, apartment, contract",
    "summary": "Meet with a campus lawyer about a lease, a landlord or a power of attorney for health care.",
    "url": "https://studentlegalservices.umich.edu/",
    "needs": [
      "money",
      "barrier"
    ],
    "phone": "734-763-9920"
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "A2 Fix It (City of Ann Arbor)",
    "find": "city sidewalk, crosswalk",
    "summary": "Report snow or ice blocking city sidewalks and crosswalk problems off campus.",
    "url": "https://www.a2gov.org/services/report-a-problem-a2-fix-it/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "OCR: Rights of Students with Disabilities in College",
    "summary": "Read how your rights and responsibilities change from high school to college.",
    "url": "https://www.ed.gov/higher-education/students-disabilities-preparing-postsecondary-education",
    "needs": [
      "start",
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "File a Complaint with the Office for Civil Rights",
    "summary": "File a federal complaint if a college discriminates on disability and campus channels fail.",
    "url": "https://www.ed.gov/laws-and-policy/civil-rights-laws/file-complaint",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Disability Rights Michigan",
    "summary": "Ask the state's protection and advocacy group for help when your disability rights are denied.",
    "url": "https://www.drmich.org/",
    "needs": [
      "barrier"
    ],
    "phone": "800-288-5923"
  },
  {
    "category": "Community and student groups",
    "name": "Neurodiversity Alliance at the University of Michigan",
    "find": "neurodivergent, neurodiversity, friends, community",
    "summary": "Meet students who think and learn differently and hear about internships and scholarships.",
    "url": "https://maizepages.umich.edu/organization/nd_allianceum",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "ADHD Student Group",
    "find": "adhd group, adhd club, adhd friends",
    "summary": "Meet other students and share tools for managing college. You do not need a diagnosis.",
    "url": "https://maizepages.umich.edu/organization/adhd_student_group",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Autism Spectrum Club",
    "find": "autism, autistic, asperger, spectrum, autism club",
    "summary": "Join a space for autistic people that is run by autistic people.",
    "url": "https://maizepages.umich.edu/organization/autismspectrumclub",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "The Chronic Network at the University of Michigan",
    "find": "chronic, chronic illness, chronic pain, friends, community, pots, crohns, diabetes",
    "summary": "Connect with students who live with chronic illness or know it well.",
    "url": "https://maizepages.umich.edu/organization/thechronicnetworkatuofm",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "American Sign Language Club",
    "find": "learn asl, asl club",
    "summary": "Practice ASL and learn about Deaf culture.",
    "url": "https://maizepages.umich.edu/organization/aslclub",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Business Leaders for Diverse Abilities at Ross",
    "find": "club, clubs, friends, community, meet people, business club, join",
    "summary": "Join a Ross community that advocates for people with visible and invisible disabilities in business.",
    "url": "https://maizepages.umich.edu/organization/businessleadersfordiverseabilities",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Visionaries Run Club",
    "find": "run, running",
    "summary": "Join an adaptive running group that pairs visually impaired runners with trained guides.",
    "url": "https://maizepages.umich.edu/organization/visionariesrunclub",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Michigan Association of Blind Students (MIABS)",
    "find": "blind",
    "summary": "Meet blind students from around the state on monthly Zoom calls and find state scholarships.",
    "url": "https://nfbmi.org/chapters-divisions/michigan-association-blind-students-miabs",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Disability Network Washtenaw Monroe Livingston",
    "find": "independent living, wheelchair",
    "summary": "Local center for independent living, formerly Ann Arbor CIL.",
    "url": "https://dnwml.org/",
    "needs": [
      "barrier",
      "career"
    ]
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "A-Ride (TheRide)",
    "find": "off campus ride, city bus, theride, ypsilanti",
    "summary": "Book paratransit rides around Ann Arbor and Ypsilanti one to three days ahead with an A-Ride ID.",
    "url": "https://www.theride.org/how-ride/use-ada-accessible-services",
    "needs": [],
    "phone": "734-996-0400"
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Detroit Metro Airport Accessibility",
    "find": "airport, flight, flying, fly, plane, dtw, travel, travel home, flying wheelchair, wheelchair airport, wheelchair flight",
    "summary": "Plan wheelchair help and other access before you fly. Order a Sunflower lanyard at least ten business days ahead.",
    "url": "https://www.metroairport.com/accessibility-services/",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Washtenaw Library for the Blind and Print Disabled",
    "find": "braille, large print, audiobook, blind",
    "summary": "Free audiobooks, braille and large print if a visual, physical or reading disability limits print.",
    "url": "https://aadl.org/wlbpd",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Ann Arbor District Library: People with Disabilities",
    "summary": "Use assistive technology, magnifiers and hearing loops, or request captions or ASL for a library event.",
    "url": "https://aadl.org/peoplewithdisabilities",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Michigan Disability Parking Placard",
    "summary": "Get a placard with your clinician's signature. The first is free and temporary ones last one to six months.",
    "url": "https://www.michigan.gov/sos/all-services/disability-parking-placard",
    "needs": [
      "injury"
    ]
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Michigan Division on Deaf, DeafBlind and Hard of Hearing",
    "summary": "Read the state guidance on your right to interpreters and clear communication from providers off campus.",
    "url": "https://www.michigan.gov/mdcr/divisions/doddbhh",
    "needs": [
      "barrier"
    ]
  }
];
