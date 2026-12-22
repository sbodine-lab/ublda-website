/* Event recaps. Everything here happened at the event or comes from a source in
   speakerProfiles.ts. Nobody recorded the talks, so nothing is quoted and no
   answer is reported. Each part's key matches a model in stories/recapModels. */
export type RecapPart = {
  key: string;
  /** Short label on the timeline. */
  stop: string;
  when: string;
  title: string;
  line: string;
  more?: string;
  ground: "navy" | "teal" | "mint" | "gold" | "sand" | "olive" | "paper";
  /** Describes the model for anyone who can't see it. */
  picture: string;
  note?: string;
  choices?: { label: string; play?: boolean; options: { label: string; figure?: string; text: string }[] };
};
export type Recap = {
  title: string;
  date: string;
  isoDate: string;
  where: string;
  intro: string;
  people: string[];
  /** Joined on a screen, so the portrait is set in one. */
  byVideo?: boolean;
  /** `focus` is the part of the picture to keep when it is cropped. */
  photo?: { focus: string; src: string; width: number; height: number; alt: string };
  parts: RecapPart[];
  next: [label: string, to: string];
};

export const recaps: Record<string, Recap> = {
  "/events/december-panel": {
    title: "Who gets noticed?",
    date: "December 3, 2026",
    isoDate: "2026-12-03",
    where: "Room R1210, Michigan Ross",
    intro: "A Michigan Supreme Court justice, a Ross professor, a filmmaker and an MBA student talked about hiring, disclosure and who managers see as talented.",
    people: ["page", "bernstein", "joshi", "damon", "wathore"],
    photo: {
      focus: "50% 72%", src: "/events/panel-four.webp", width: 1600, height: 1442,
      alt: "Rashi Wathore, Richard Bernstein, Zach Damon and Aparna Joshi seated beneath a slide that introduces the panel",
    },
    parts: [
      {
        key: "room", stop: "Arrive", when: "6:00 PM", ground: "navy",
        title: "Four jobs, one classroom",
        line: "Justice Richard H. Bernstein, Professor Aparna Joshi, filmmaker Zach Damon and MBA student Rashi Wathore shared the front of one room at Ross.",
        more: "UBLDA co-presidents Sam Bodine and Alexa Chiang moderated. The Michigan Ross Office of Community, Culture and Belonging co-sponsored the evening.",
        picture: "Four chairs face the rising rows of a lecture hall.",
      },
      {
        key: "opening", stop: "Opening", when: "Opening remarks", ground: "teal",
        title: "Many paths up one hill",
        line: "Professor Scott E. Page opened the evening. He explained why a team gains from people who approach a problem in different ways.",
        picture: "Four people climb the same hill, each by a different path.",
      },
      {
        key: "topics", stop: "Panel", when: "The panel", ground: "gold",
        title: "Five topics on the table",
        line: "The conversation ran from the first job application to daily life at work. Pick a topic to see what came up.",
        picture: "Four people sit around a table. The object on it changes with each topic.",
        choices: { label: "Topics from the panel", options: [
          { label: "Getting hired", text: "The panel discussed the barriers people with disabilities face when looking for internships and jobs." },
          { label: "Managers", text: "Managers and coworkers do a lot to decide whether a workplace feels supportive." },
          { label: "Unwritten rules", text: "Social expectations such as small talk can shape who gets seen as talented." },
          { label: "Disclosure", text: "Whether to tell an employer about a disability is a personal decision." },
          { label: "Business and duty", text: "Inclusion can help a business. The panel weighed that alongside the responsibility to give everyone equal access." },
        ] },
      },
      {
        key: "cases", stop: "Cases", when: "Two court cases", ground: "mint",
        title: "A stadium and an airline",
        line: "Justice Bernstein talked about two cases from his years as a lawyer and what it takes to turn legal protections into real access.",
        more: "One was over accessible seating at Michigan Stadium, the Big House. The other was against Northwest Airlines, which Delta later bought.",
        picture: "A plane passes over a stadium with a row of accessible seats lit up.",
      },
      {
        key: "dinner", stop: "Dinner", when: "7:00 PM", ground: "sand",
        title: "Questions over dinner",
        line: "Dinner opened the floor to students. They kept talking about internships, disclosing a disability and making campus more accessible.",
        picture: "People talk around a long dinner table.",
      },
    ],
    next: ["Find an internship or scholarship", "/opportunities"],
  },
  "/events/arc-thrift": {
    title: "Learning at work",
    date: "April 16, 2026",
    isoDate: "2026-04-16",
    where: "Room R1240, Michigan Ross",
    intro: "The CEO of Arc Thrift Stores talked about running a retail company that employs hundreds of people with intellectual and developmental disabilities.",
    people: ["lewis"],
    byVideo: true,
    photo: {
      focus: "50% 12%", src: "/events/after-lewis-close.webp", width: 1600, height: 1067,
      alt: "Students together after the fireside chat with Lloyd Lewis",
    },
    parts: [
      {
        key: "call", stop: "The call", when: "6:00 PM", ground: "teal",
        title: "A video call from Colorado",
        line: "Lloyd Lewis joined us on screen from Colorado. He explained how selling donated goods pays for disability advocacy.",
        picture: "A large screen shows mountains to a classroom of students.",
      },
      {
        key: "hiring", stop: "Hiring", when: "2005 to 2026", ground: "gold",
        title: "A growing team",
        line: "Lewis described how Arc employs people with intellectual and developmental disabilities. Watch the team grow after he arrived.",
        picture: "A crowd of small figures grows from 10 to 300 to 600.",
        note: "These are Arc’s own figures.",
        choices: { label: "Employees with intellectual and developmental disabilities", play: true, options: [
          { label: "2005", figure: "About 10", text: "Lewis joined Arc and became CEO within months." },
          { label: "2019", figure: "About 300", text: "The team had grown to about thirty times its earlier size." },
          { label: "2026", figure: "About 600", text: "Arc’s latest count is twice as large as the one from 2019." },
        ] },
      },
      {
        key: "classes", stop: "Classes", when: "Since 2012", ground: "navy",
        title: "Class meets at work",
        line: "The conversation turned to Arc University, the monthly classes employees take on the job.",
        picture: "A classroom table changes with each subject.",
        choices: { label: "Look in on a class", options: [
          { label: "Finance", text: "Finance is one of the subjects employees can study." },
          { label: "Transportation", text: "Another class covers transportation." },
          { label: "Photography", text: "Employees can also pick up a camera." },
          { label: "Sign language", text: "Sign language is on the list too." },
        ] },
      },
      {
        key: "question", stop: "Next", when: "Fall 2026", ground: "mint",
        title: "Could it go online?",
        line: "Lewis asked whether an online Arc University could reach people across the country and cover its costs. It became our first consulting project.",
        picture: "Lines spread from an open laptop to people around it.",
      },
    ],
    next: ["See the consulting project", "/consulting/work"],
  },
  "/events/nestidd": {
    title: "Building Nestidd",
    date: "March 11, 2026",
    isoDate: "2026-03-11",
    where: "Room B0560, Michigan Ross",
    intro: "Ross alum Andrew Parker joined by video to talk about building a housing company for people with intellectual and developmental disabilities.",
    people: ["parker"],
    byVideo: true,
    parts: [
      {
        key: "fireside", stop: "Fireside", when: "7:00 PM", ground: "navy",
        title: "Our very first event",
        line: "UBLDA’s first fireside chat brought Parker, Ross class of 2011, onto the big screen. Sam Bodine and Cooper Perry asked the questions.",
        picture: "Two chairs and a small fire sit in front of a large screen.",
      },
      {
        key: "path", stop: "Path", when: "2011 to 2017", ground: "mint",
        title: "From Ross to Nestidd",
        line: "Parker went from Ross to law school, then worked in law and affordable housing. In 2017 he co-founded Nestidd with fellow U-M graduate Tad Ritter.",
        picture: "A road runs past a school, a courthouse and an apartment building to a house.",
      },
      {
        key: "street", stop: "Problem", when: "The problem", ground: "gold",
        title: "An empty spot on the street",
        line: "Housing for people with disabilities was often poor or did not exist. Fill the empty lot to see how Nestidd responds.",
        picture: "A street of houses has one empty lot, which fills with a home, then a ramp, then the people who live there.",
        choices: { label: "Fill the empty lot", options: [
          { label: "Problem", text: "Someone needs a home and can’t find one." },
          { label: "Buy", text: "Nestidd buys a house." },
          { label: "Adapt", text: "It renovates the house for the people who will live there. Some homes get a ramp." },
          { label: "Lease", text: "A care agency leases the house and supports the residents." },
        ] },
      },
      {
        key: "rules", stop: "Rules", when: "The hard part", ground: "olive",
        title: "Paperwork before the front door",
        line: "Disability housing comes with complicated regulations. Parker talked about working through them.",
        picture: "Stacks of paper make a maze in front of a house.",
      },
      {
        key: "advice", stop: "Advice", when: "For students", ground: "teal",
        title: "Advice for students",
        line: "Parker gave advice on using your time in college to prepare for a career in social impact.",
        picture: "A student walks up steps made of books toward an open door.",
      },
    ],
    next: ["Meet our other speakers", "/speakers"],
  },
};
