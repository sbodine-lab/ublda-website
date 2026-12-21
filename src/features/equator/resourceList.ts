export type Resource = { category: string; name: string; summary: string; url: string; needs: string[] };
// Checked against each office's own page on 2026-12-21.
export const resources: Resource[] = [
  {
    "category": "Accommodations and testing",
    "name": "Student Accessibility and Accommodation Services (SAAS)",
    "summary": "U-M's student disability office, home of SSD and the testing centers.",
    "url": "https://studentaccessibility.umich.edu/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Services for Students with Disabilities (SSD)",
    "summary": "Arranges class and campus housing accommodations for disabled students.",
    "url": "https://studentaccessibility.umich.edu/ssd",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Get Connected with SSD",
    "summary": "Steps to register: submit the intake form, then book a welcome meeting.",
    "url": "https://studentaccessibility.umich.edu/applying-for-accommodations",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Accommodate (SSD student portal)",
    "summary": "Log in to request accommodations, upload documents and send letters.",
    "url": "https://umich-accommodate.symplicity.com/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Testing Accommodation Centers (TAC)",
    "summary": "How exam accommodations work and where the campus testing centers are.",
    "url": "https://studentaccessibility.umich.edu/student-testing-accommodations",
    "needs": [
      "exams"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "SSD Housing Accommodations",
    "summary": "Disability-related accommodations for living in campus housing.",
    "url": "https://studentaccessibility.umich.edu/housing",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Ross: Working with Students with Disabilities",
    "summary": "How Ross handles SSD accommodation letters and exams.",
    "url": "https://rossweb.bus.umich.edu/academics/studentresources/working-students-disabilities/",
    "needs": []
  },
  {
    "category": "Accommodations and testing",
    "name": "Temporary Injury or New Condition: SSD Intake Form",
    "summary": "Start here for a broken limb, concussion or surgery recovery; SSD supports temporary conditions too.",
    "url": "https://umich-accommodate.symplicity.com/public_accommodation/",
    "needs": [
      "injury",
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "GMAT, GRE, LSAT and MCAT Accommodations (SSD)",
    "summary": "Plan GMAT, GRE, LSAT or MCAT accommodations six months ahead and get SSD to verify yours.",
    "url": "https://studentaccessibility.umich.edu/tpt",
    "needs": [
      "exams",
      "career"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Accommodations Abroad (SAAS)",
    "summary": "Read before picking a study abroad program; U-M accommodations are not guaranteed overseas.",
    "url": "https://studentaccessibility.umich.edu/getting-involved",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Accommodations and testing",
    "name": "Animals on Campus (SSD)",
    "summary": "Know where service animals can go and how to request a support animal in housing.",
    "url": "https://studentaccessibility.umich.edu/animals-on-campus",
    "needs": []
  },
  {
    "category": "Accommodations and testing",
    "name": "MARI Testing Services",
    "summary": "Get evaluated for ADHD or a learning disability; the adult waitlist is over a year.",
    "url": "https://mari.umich.edu/our-services/testing-services/",
    "needs": [
      "start"
    ]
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
    "summary": "Coaching and workshops on executive function, study skills and stress.",
    "url": "https://studentaccessibility.umich.edu/asap",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Academic support and learning",
    "name": "Sweetland Center for Writing",
    "summary": "Free one-on-one help with writing at any stage.",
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
    "summary": "Accessible formats of library materials, delivery and space support.",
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
    "summary": "Get free accessible ebooks and textbooks if a disability makes print hard to read.",
    "url": "https://www.bookshare.org/",
    "needs": [
      "start"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "SAAS Disability Scholarships",
    "summary": "Funding and scholarships for students with disabilities.",
    "url": "https://studentaccessibility.umich.edu/scholarships",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Withdrawing From Classes (Financial Aid)",
    "summary": "Read before a medical withdrawal or dropping credits to see what aid you would owe back.",
    "url": "https://finaid.umich.edu/managing-your-aid/leaving-u-m/withdrawing-classes",
    "needs": [
      "money",
      "injury"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Dean of Students Emergency Funding",
    "summary": "Ask for help with an unexpected medical bill, rent, food or emergency travel.",
    "url": "https://deanofstudents.umich.edu/student-support/critical-incident-response/financial-concerns/",
    "needs": [
      "money",
      "urgent"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Tuition Refund Insurance for Medical Withdrawal",
    "summary": "Consider before a term if your health could force you to withdraw partway through.",
    "url": "https://uhc.umich.edu/tuition-refund-insurance-plan",
    "needs": [
      "money",
      "injury"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Maize & Blue Cupboard",
    "summary": "Book an appointment for groceries and kitchen supplies at no cost when money is tight.",
    "url": "https://mbc.studentlife.umich.edu/",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "MiABLE",
    "summary": "Save money in a tax-advantaged account without losing SSI or Medicaid eligibility.",
    "url": "https://www.michigan.gov/miable",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "SSA Student Earned Income Exclusion",
    "summary": "See how much you can earn under age 22 while in school without reducing SSI.",
    "url": "https://www.ssa.gov/ssi/spotlights/spot-student-earned-income.htm",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Freedom to Work (Michigan Medicaid)",
    "summary": "Keep Medicaid coverage while working and earning more if you have a disability.",
    "url": "https://www.michigan.gov/mdhhs/assistance-programs/medicaid/portalhome/beneficiaries/programs/freedom-to-work",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Money and benefits",
    "name": "Disability Benefits 101 Michigan",
    "summary": "Estimate how a job or internship would change your benefits and health coverage.",
    "url": "https://mi.db101.org/",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Technology and assistive tools",
    "name": "Knox Center",
    "summary": "Quiet, accessible computer lab with assistive technology for SSD students.",
    "url": "https://accessibility.umich.edu/contact-services/assistive-tech-support/knox-center",
    "needs": []
  },
  {
    "category": "Technology and assistive tools",
    "name": "Adaptive Software & Hardware",
    "summary": "Screen readers, text-to-speech and other assistive tools available at U-M.",
    "url": "https://accessibility.umich.edu/contact-services/assistive-tech-support/software-hardware",
    "needs": []
  },
  {
    "category": "Technology and assistive tools",
    "name": "Digital Accessibility at U-M",
    "summary": "University guidance, tools and help for accessible digital content.",
    "url": "https://accessibility.umich.edu/",
    "needs": []
  },
  {
    "category": "Technology and assistive tools",
    "name": "ASL & CART Services",
    "summary": "Sign language interpreters and live captioning for campus events and work.",
    "url": "https://disability.umich.edu/services/asl-cart/",
    "needs": []
  },
  {
    "category": "Technology and assistive tools",
    "name": "Assistive Technology (SSD)",
    "summary": "Compare note-taking, text-to-speech and dictation tools and see which ones U-M gives you at no cost.",
    "url": "https://studentaccessibility.umich.edu/assistive-technology",
    "needs": []
  },
  {
    "category": "Getting around campus",
    "name": "Paratransit (Logistics, Transportation & Parking)",
    "summary": "Free curb-to-curb rides on campus for people who can't use buses.",
    "url": "https://ltp.umich.edu/campus-transit/paratransit/",
    "needs": [
      "injury"
    ]
  },
  {
    "category": "Getting around campus",
    "name": "SAAS Paratransit Guide",
    "summary": "How students get approved for campus paratransit through SSD.",
    "url": "https://studentaccessibility.umich.edu/paratransit",
    "needs": [
      "injury"
    ]
  },
  {
    "category": "Getting around campus",
    "name": "Accessible Parking",
    "summary": "How to request a disability parking accommodation on campus.",
    "url": "https://ltp.umich.edu/parking/accessible-parking/",
    "needs": [
      "injury"
    ]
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
    "name": "Snow Removal Requests",
    "summary": "Call 734-647-2059 to request snow clearing for mobility access.",
    "url": "https://cgs.fo.umich.edu/grounds-services/request-snow-removal/",
    "needs": [
      "injury",
      "barrier"
    ]
  },
  {
    "category": "Getting around campus",
    "name": "Evacuation If You Cannot Use Stairs (DPSS)",
    "summary": "Learn your options for leaving a building in an alarm if you cannot use stairs.",
    "url": "https://dpss.umich.edu/prevention-and-training/safety-tips/emergency-response/evacuations/",
    "needs": [
      "injury"
    ]
  },
  {
    "category": "Getting around campus",
    "name": "Michigan Stadium Guide for Guests with a Disability",
    "summary": "Check accessible seating, entrances, shuttles and parking before a football game.",
    "url": "https://mgoblue.com/sports/2022/8/23/michigan-stadium-guide-for-guests-with-a-disability",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "University Health & Counseling (UHC)",
    "summary": "Student health care and counseling, formerly UHS and CAPS; mostly free.",
    "url": "https://uhc.umich.edu/",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Health and wellbeing",
    "name": "Counseling and Psychological Services (CAPS)",
    "summary": "Individual, group and relationship counseling for students.",
    "url": "https://uhc.umich.edu/counseling-psychological-services",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Health and wellbeing",
    "name": "Uwill Teletherapy",
    "summary": "Free video, phone or chat therapy sessions for students.",
    "url": "https://uhc.umich.edu/uwill",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Health and wellbeing",
    "name": "Adaptive Sports and Fitness",
    "summary": "Adaptive sport and fitness programs open to disabled and non-disabled people.",
    "url": "https://studentaccessibility.umich.edu/asf",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "Dean of Students Office",
    "summary": "Help in a crisis, including student emergency funds.",
    "url": "https://deanofstudents.umich.edu/",
    "needs": [
      "urgent",
      "money"
    ]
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
    "name": "Allergies & Special Diets (Michigan Dining)",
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
    "summary": "Call 734-544-3050 any hour for mental health crisis help or a mobile crisis team.",
    "url": "https://www.washtenaw.org/need-crisis-support",
    "needs": [
      "urgent"
    ]
  },
  {
    "category": "Health and wellbeing",
    "name": "Kellogg Eye Center Visual Rehabilitation Program",
    "summary": "Low vision exams, magnification devices and occupational therapy at Michigan Medicine.",
    "url": "https://www.uofmhealth.org/our-care/specialties-services/visual-rehabilitation-program",
    "needs": []
  },
  {
    "category": "Health and wellbeing",
    "name": "988 Lifeline for Deaf and Hard of Hearing",
    "summary": "Reach a crisis counselor by ASL videophone, text or chat at any hour.",
    "url": "https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/",
    "needs": [
      "urgent"
    ]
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
    "summary": "Career coaching, Handshake and job fairs; disability toolkits live in Handshake.",
    "url": "https://careercenter.umich.edu/",
    "needs": [
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Workplace Accommodations (Disability Equity Office)",
    "summary": "How U-M employees, including student staff, request job accommodations.",
    "url": "https://disability.umich.edu/services/accommodations/workplace-accommodations/",
    "needs": [
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Michigan Rehabilitation Services",
    "summary": "State program helping people with disabilities prepare for and find work.",
    "url": "https://www.michigan.gov/leo/bureaus-agencies/mrs",
    "needs": [
      "career",
      "money"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Michigan Bureau of Services for Blind Persons",
    "summary": "State agency that may fund training, adaptive equipment and college costs for blind students.",
    "url": "https://www.michigan.gov/leo/bureaus-agencies/bureau-of-services-for-blind-persons",
    "needs": [
      "money",
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "Job Accommodation Network (JAN)",
    "summary": "Free, confidential advice on workplace accommodations and whether to disclose a disability to an employer.",
    "url": "https://askjan.org/",
    "needs": [
      "career"
    ]
  },
  {
    "category": "Career and employment",
    "name": "EEOC: Job Applicants and the ADA",
    "summary": "Check what an employer may ask about disability and how to request interview accommodations.",
    "url": "https://www.eeoc.gov/laws/guidance/job-applicants-and-ada",
    "needs": [
      "career"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Access U-M App",
    "summary": "Report broken elevators, doors or inaccessible websites, even anonymously.",
    "url": "https://disability.umich.edu/resources/access-app/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Report a Barrier Form (Disability Equity Office)",
    "summary": "Online form to report an access barrier or request training.",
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
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Disability Equity Office",
    "summary": "U-M's central ADA office for accessibility and disability inclusion.",
    "url": "https://disability.umich.edu/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Accommodation Appeals Process (SSD)",
    "summary": "Follow these steps if SSD denies a request or an instructor will not honor your letter.",
    "url": "https://studentaccessibility.umich.edu/appeal",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Office of the Student Ombuds",
    "summary": "Talk confidentially with a neutral office when a dispute with the university is stuck.",
    "url": "https://ombuds.umich.edu/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "Student Legal Services",
    "summary": "See a campus lawyer about a lease, landlord or health care power of attorney.",
    "url": "https://studentlegalservices.umich.edu/",
    "needs": [
      "money",
      "barrier"
    ]
  },
  {
    "category": "Reporting barriers and discrimination",
    "name": "A2 Fix It (City of Ann Arbor)",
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
    "summary": "Call for free legal advocacy when your disability rights are denied in Michigan.",
    "url": "https://www.drmich.org/",
    "needs": [
      "barrier"
    ]
  },
  {
    "category": "Community and student groups",
    "name": "U-M Council for Disability Concerns",
    "summary": "Open volunteer council of students, staff and faculty since 1983.",
    "url": "https://cfdc.umich.edu/",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "U-M Initiative on Disability Studies (UMInDS)",
    "summary": "LSA program for disability studies scholarship and events.",
    "url": "https://sites.lsa.umich.edu/uminds/",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Neurodiversity Alliance at the University of Michigan",
    "summary": "Community and career opportunities for students who think differently.",
    "url": "https://maizepages.umich.edu/organization/nd_allianceum",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "ADHD Student Group",
    "summary": "Peer community for students with ADHD; no diagnosis needed.",
    "url": "https://maizepages.umich.edu/organization/adhd_student_group",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Autism Spectrum Club",
    "summary": "Space for autistic students, run by autistic students.",
    "url": "https://maizepages.umich.edu/organization/autismspectrumclub",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "The Chronic Network at the University of Michigan",
    "summary": "Support and education for students with chronic illness.",
    "url": "https://maizepages.umich.edu/organization/thechronicnetworkatuofm",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "American Sign Language Club",
    "summary": "ASL practice and Deaf culture awareness on campus.",
    "url": "https://maizepages.umich.edu/organization/aslclub",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Business Leaders for Diverse Abilities at Ross",
    "summary": "Ross graduate club advocating for disability inclusion in business.",
    "url": "https://maizepages.umich.edu/organization/businessleadersfordiverseabilities",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Visionaries Run Club",
    "summary": "Pairs visually impaired runners with trained guides.",
    "url": "https://maizepages.umich.edu/organization/visionariesrunclub",
    "needs": []
  },
  {
    "category": "Community and student groups",
    "name": "Michigan Association of Blind Students (MIABS)",
    "summary": "Statewide blind student group with regular Zoom meetings and state scholarships.",
    "url": "https://nfbmi.org/chapters-divisions/michigan-association-blind-students-miabs",
    "needs": [
      "money"
    ]
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Disability Network Washtenaw Monroe Livingston",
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
    "summary": "Reservation-based paratransit across Ann Arbor and Ypsilanti.",
    "url": "https://www.theride.org/how-ride/use-ada-accessible-services",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Detroit Metro Airport Accessibility",
    "summary": "Request airport wheelchair help, a Sunflower lanyard or the quiet multi-sensory room before flying home.",
    "url": "https://www.metroairport.com/accessibility-services/",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Washtenaw Library for the Blind and Print Disabled",
    "summary": "Free audiobooks, braille and large print if a visual, physical or reading disability limits print.",
    "url": "https://aadl.org/wlbpd",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Ann Arbor District Library: People with Disabilities",
    "summary": "Book the downtown assistive technology lab or request captioning for library events.",
    "url": "https://aadl.org/peoplewithdisabilities",
    "needs": []
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Michigan Disability Parking Placard",
    "summary": "Apply for a temporary or permanent state disability parking placard with a clinician's signature.",
    "url": "https://www.michigan.gov/sos/all-services/disability-parking-placard",
    "needs": [
      "injury"
    ]
  },
  {
    "category": "Ann Arbor and beyond",
    "name": "Michigan Division on Deaf, DeafBlind and Hard of Hearing",
    "summary": "State guidance on your right to interpreters and effective communication with off campus providers.",
    "url": "https://www.michigan.gov/mdcr/divisions/doddbhh",
    "needs": [
      "barrier"
    ]
  }
];
