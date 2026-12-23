/* Student clubs at U-M that work on disability. This is the only list: the
   community page shows it and the resources search reads it.
   Each club was listed as active on Maize Pages on December 22, 2026. */
export interface CampusOrg {
  name: string;
  summary: string;
  url: string;
  /** Everyday words people search for, comma separated. */
  find: string;
}

export const campusOrgGroups: { heading: string; orgs: CampusOrg[] }[] = [
  {
    heading: "Shared experience",
    orgs: [
      {
        name: "Neurodiversity Alliance",
        summary: "Join club activities as a neurodivergent student or ally, with access to paid internships and scholarships.",
        url: "https://maizepages.umich.edu/organization/nd_allianceum",
        find: "neurodivergent, neurodiversity, friends, community",
      },
      {
        name: "ADHD Student Group",
        summary: "Go to movie nights, crafts or hikes and find study partners. No diagnosis needed, undergraduate or graduate.",
        url: "https://maizepages.umich.edu/organization/adhd_student_group",
        find: "adhd group, adhd club, adhd friends",
      },
      {
        name: "Autism Spectrum Club",
        summary: "A low-commitment, low-stress space only for autistic people, run by autistic people.",
        url: "https://maizepages.umich.edu/organization/autismspectrumclub",
        find: "autism, autistic, asperger, spectrum, autism club, autism group, autism friends",
      },
      {
        name: "The Chronic Network",
        summary: "Find peer support and learn to advocate if you have or are familiar with chronic illness.",
        url: "https://maizepages.umich.edu/organization/thechronicnetworkatuofm",
        find: "chronic, chronic illness, chronic pain, friends, community, pots, crohns, diabetes",
      },
      {
        name: "American Sign Language Club",
        summary: "Practice ASL and learn about Deaf culture.",
        url: "https://maizepages.umich.edu/organization/aslclub",
        find: "learn asl, asl club, deaf, sign language",
      },
      {
        name: "Ann Arbor Stuttering Awareness and Research Club",
        summary: "Join stuttering outreach and support groups through a club that works with a U\u2060-\u2060M speech lab.",
        url: "https://maizepages.umich.edu/organization/a2star",
        find: "stutter, stuttering, speech",
      },
    ],
  },
  {
    heading: "Business, law and health",
    orgs: [
      {
        name: "Business Leaders for Diverse Abilities",
        summary: "Join the disability affinity club for Ross MBA students and meet peers, alumni and employers.",
        url: "https://mbablda.org/",
        find: "club, clubs, friends, community, meet people, business club, join, mba",
      },
      {
        name: "Runway of Dreams",
        summary: "Work on adaptive clothing and disability inclusion in fashion through design workshops and awareness events.",
        url: "https://maizepages.umich.edu/organization/runwayofdreamsattheuniversityofmichigan",
        find: "fashion, clothes, adaptive clothing",
      },
      {
        name: "Disability Rights Organization",
        summary: "Advocate for law students with disabilities and support disability law scholarship at Michigan Law.",
        url: "https://maizepages.umich.edu/organization/dro",
        find: "law school, law student, disability law",
      },
      {
        name: "Disability Advocacy Coalition of Health Professions",
        summary: "Work against ableism in health care with graduate and professional health students, staff and faculty.",
        url: "https://maizepages.umich.edu/organization/dachp",
        find: "nursing, health student, ableism",
      },
      {
        name: "Medical Students for Disability Health and Advocacy",
        summary: "Learn about disability health and support medical students who have a disability or chronic illness.",
        url: "https://maizepages.umich.edu/organization/msdha",
        find: "medical school, med student",
      },
      {
        name: "Dentistry for Disability",
        summary: "Do outreach and volunteering for inclusive dental care as a pre-dental student.",
        url: "https://maizepages.umich.edu/organization/dentistry4disabilities",
        find: "dentist, dental, predental",
      },
    ],
  },
  {
    heading: "Sport and friendship",
    orgs: [
      {
        name: "Adaptive Sports Student Interest Group",
        summary: "Volunteer or play sled hockey, wheelchair softball or amputee soccer with U\u2060-\u2060M Adaptive Sports and Fitness.",
        url: "https://maizepages.umich.edu/organization/adaptivesports",
        find: "sled hockey, wheelchair softball, sports, volunteer",
      },
      {
        name: "Visionaries Run Club",
        summary: "Train as a guide for blind and low vision runners, or join the group runs if you are blind or have low vision.",
        url: "https://maizepages.umich.edu/organization/visionariesrunclub",
        find: "run, running, blind runner, guide",
      },
      {
        name: "Best Buddies",
        summary: "Make a one-to-one friendship with someone in Washtenaw County who has intellectual and developmental disabilities.",
        url: "https://maizepages.umich.edu/organization/bestbuddies",
        find: "buddy, friendship, intellectual disability, volunteer",
      },
      {
        name: "Special Olympics College",
        summary: "Play or coach unified flag football, dance, soccer or basketball with Special Olympics athletes.",
        url: "https://maizepages.umich.edu/organization/socollege",
        find: "special olympics, unified sports, volunteer",
      },
      {
        name: "Motley Crew",
        summary: "Help with themed events for children with disabilities and their families in Southeast Michigan.",
        url: "https://maizepages.umich.edu/organization/motleycrew",
        find: "children, kids, down syndrome, volunteer",
      },
    ],
  },
  {
    heading: "Design and engineering",
    orgs: [
      {
        name: "BLUElab EASE",
        summary: "Build engineering projects for people with disabilities, now with Ann Arbor Public Schools and in Nicaragua.",
        url: "https://maizepages.umich.edu/organization/bluelabease",
        find: "engineering, build, design team",
      },
      {
        name: "TOM Club",
        summary: "Team up with someone who lives with a disability and build a solution at a make-a-thon. Non-engineers welcome.",
        url: "https://maizepages.umich.edu/organization/tom_um",
        find: "tikkun olam makers, makeathon, maker",
      },
      {
        name: "MedLaunch",
        summary: "Design assistive technology with community partners with disabilities. All majors can join.",
        url: "https://maizepages.umich.edu/organization/medlaunch",
        find: "assistive technology, biomedical, design team",
      },
    ],
  },
];

export const campusOrgs: CampusOrg[] = campusOrgGroups.flatMap(({ orgs }) => orgs);
