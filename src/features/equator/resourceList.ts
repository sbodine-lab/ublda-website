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
  /** Safety lines that search must find but the directory leaves out. */
  searchOnly?: boolean;
};
// Checked on 2026-12-21 against each office's own page. Three federal pages
// (two on ed.gov, one on ssa.gov) block automated checks, so open those by hand.
// Only disability and access services belong here. General offices that help in
// one situation (financial aid, the clinic, crisis lines) sit in that guide.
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
    "category": "Learning and technology",
    "name": "Academic Support and Access Partnerships (ASAP)",
    "find": "coaching, tutor, tutoring, planning, time management, executive function, organized, study skills, procrastinate, neurodivergent, autism, autistic",
    "summary": "Get coaching and workshops on planning, focus, study skills and stress if you are a disabled or neurodivergent student.",
    "url": "https://studentaccessibility.umich.edu/asap",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Learning and technology",
    "name": "U-M Library Accessibility Support",
    "find": "library, books, sensory",
    "summary": "Get library materials in accessible formats, have books pulled from shelves or borrow a sensory kit or weighted lap pad.",
    "url": "https://www.lib.umich.edu/about-us/about-library/accessibility/accessibility-support/",
    "needs": []
  },
  {
    "category": "Learning and technology",
    "name": "Navigating College (Autistic Self Advocacy Network)",
    "summary": "Handbook written by autistic adults on self-advocacy in college.",
    "url": "https://autisticadvocacy.org/book/navigating-college/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Learning and technology",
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
    "category": "Learning and technology",
    "name": "Knox Center",
    "find": "computer lab, quiet space, computer, quiet",
    "summary": "Work in a quiet, accessible computer lab with assistive technology and lockers. SSD students get in with an Mcard.",
    "url": "https://accessibility.umich.edu/contact-services/assistive-tech-support/knox-center",
    "needs": [],
    "where": "Room 2064, Shapiro Library"
  },
  {
    "category": "Learning and technology",
    "name": "Adaptive Software & Hardware",
    "find": "screen reader, jaws, nvda, zoomtext, magnifier, software, text to speech, blind, vision",
    "summary": "Find the screen readers, magnifiers and text-to-speech tools on campus computers and the ones you can download.",
    "url": "https://accessibility.umich.edu/contact-services/assistive-tech-support/software-hardware",
    "needs": []
  },
  {
    "category": "Learning and technology",
    "name": "Digital Accessibility at U-M",
    "find": "website, pdf, document, slides, canvas",
    "summary": "Get help making a website, document or slide deck accessible.",
    "url": "https://accessibility.umich.edu/",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Learning and technology",
    "name": "ASL & CART Services",
    "summary": "See who can get ASL interpreters or live captions from U-M. Student organizations are not covered, and SSD arranges them for classes.",
    "url": "https://disability.umich.edu/services/asl-cart/",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Learning and technology",
    "name": "Accessible Events Guide (Disability Equity Office)",
    "summary": "Plan a club event people can attend, with checklists and invitation wording to copy.",
    "url": "https://disability.umich.edu/resources/accessible-events/",
    "needs": [
      "campus"
    ]
  },
  {
    "category": "Learning and technology",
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
    "name": "Adaptive Sports and Fitness",
    "find": "sport, sports, gym, exercise, fitness, basketball, tennis, workout, recreation",
    "summary": "Adaptive sport and fitness programs open to disabled and non-disabled people.",
    "url": "https://studentaccessibility.umich.edu/asf",
    "needs": []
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
    "name": "Campus Safety Non-Emergency Line (DPSS)",
    "searchOnly": true,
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
    "searchOnly": true,
    "find": "rape, raped, sexual assault, assault, assaulted, stalking, stalker, stalked, abuse, abusive, partner violence, domestic violence, sexual harassment, sapac",
    "summary": "Reach free, confidential support after sexual assault, stalking, harassment or partner violence, day or night.",
    "url": "https://sapac.umich.edu/",
    "needs": [
      "urgent"
    ],
    "phone": "734-936-3333"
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
    "summary": "Join a Ross MBA community for disability awareness, career preparation and networking.",
    "url": "https://mbablda.org/",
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
