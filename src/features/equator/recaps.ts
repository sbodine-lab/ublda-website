import type { Beat } from "./stories/copy";

/* Event recaps. Everything here happened at the event or comes from a source in
   speakerProfiles.ts. Nobody recorded the talks, so nothing is quoted and no
   answer is reported. Each part's key matches a model in stories/models/<id>. */
export type Recap = {
  /** Names the file of models and the folder of still pictures. */
  id: string;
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
  /** Photos from the room for EveningPhotos. The first one ends up filling the frame. */
  evening?: { id: string; widths: number[]; width: number; height: number; alt: string }[];
  parts: Beat[];
  next: [label: string, to: string];
};

export const recaps: Record<string, Recap> = {
  "/events/december-panel": {
    id: "december-panel",
    title: "Who gets noticed?",
    date: "December 3, 2026",
    isoDate: "2026-12-03",
    where: "Room R1210, Michigan Ross",
    intro: "At Disability, Business & Opportunity, a Michigan Supreme Court justice, a Ross professor, a filmmaker and an MBA student talked about hiring, disclosure and who managers see as talented.",
    people: ["page", "bernstein", "joshi", "damon", "wathore"],
    evening: [
      { id: "together", widths: [1100, 2000, 3000], width: 3000, height: 1636, alt: "Rashi Wathore, Scott Page, Richard Bernstein and Zach Damon with UBLDA members after the panel, arms around each other" },
      { id: "page", widths: [900], width: 900, height: 900, alt: "Scott Page sits on the edge of a desk and gives the opening remarks" },
      { id: "wathore", widths: [1100], width: 1100, height: 750, alt: "Rashi Wathore gestures while speaking beside Richard Bernstein" },
      { id: "panel", widths: [1100, 1600], width: 1600, height: 696, alt: "Rashi Wathore and Zach Damon turn toward Richard Bernstein as he speaks" },
      { id: "hosts", widths: [1100, 1600], width: 1600, height: 699, alt: "Aparna Joshi talks with moderators Sam Bodine and Alexa Chiang" },
      { id: "damon", widths: [1000], width: 1000, height: 680, alt: "Zach Damon smiles beside Richard Bernstein" },
      { id: "joshi", widths: [880], width: 880, height: 880, alt: "Aparna Joshi speaks from a chair among the panelists" },
    ],
    parts: [
      {
        key: "room", stop: "Arrive", when: "6:00 PM", ground: "navy",
        title: "Four jobs, one classroom",
        line: "Justice Richard H. Bernstein, Professor Aparna Joshi, filmmaker Zach Damon and MBA student Rashi Wathore shared the front of one room at Ross.",
        more: ["UBLDA co-presidents Sam Bodine and Alexa Chiang moderated. The Michigan Ross Office of Community, Culture and Belonging co-sponsored the evening."],
        picture: "Five people come into a Ross classroom with maple walls and three big screens and sit down facing the students. When one of them talks, everyone turns to look.",
        choices: { label: "Who is talking", options: [
          { label: "Scott Page", text: "Professor Page teaches at the University of Michigan and wrote The Diversity Bonus." },
          { label: "Richard Bernstein", text: "Justice Bernstein sits on the Michigan Supreme Court." },
          { label: "Aparna Joshi", text: "Professor Joshi teaches at Ross." },
          { label: "Zach Damon", text: "Damon makes films." },
          { label: "Rashi Wathore", text: "Wathore is an MBA student at Ross." },
        ] },
      },
      {
        key: "opening", stop: "Opening", ground: "sea",
        title: "Many paths to one table",
        line: "Professor Scott E. Page opened the evening. He explained why a team gains from people who approach a problem in different ways.",
        picture: "Four people set out from a court, a business school, a film set and a study. Each follows a path of their own to the same round table, where Scott Page opens the evening.",
      },
      {
        key: "topics", stop: "Panel", ground: "honey",
        title: "Five topics from the panel",
        line: "The conversation ran from the first job application to daily life at work.",
        picture: "A building is cut open like a dollhouse. Each topic is a moment in one of its rooms, from a job interview to two shops on the street.",
        choices: { label: "Topics from the panel", options: [
          { label: "Getting hired", text: "The panel discussed the barriers people with disabilities face when looking for internships and jobs." },
          { label: "Managers", text: "Managers and coworkers do a lot to decide whether a workplace feels supportive." },
          { label: "Unwritten rules", text: "Social expectations such as small talk can shape who gets seen as talented." },
          { label: "Disclosure", text: "Whether to tell an employer about a disability is a personal decision." },
          { label: "Business and duty", text: "Inclusion can help a business. The panel weighed that alongside the responsibility to give everyone equal access." },
        ] },
      },
      {
        key: "cases", stop: "Cases", ground: "mint",
        title: "A stadium and an airline",
        line: "Justice Bernstein talked about two cases from his years as a lawyer and what it takes to turn legal protections into real access.",
        more: ["One was over accessible seating at Michigan Stadium, the Big House. The other was against Northwest Airlines, which Delta later bought."],
        picture: "Wheelchair users sit next to their friends in a stadium, with a clear view of the field. At an airport gate, a traveler in a wheelchair rolls through the open door to a parked plane.",
      },
      {
        key: "dinner", stop: "Dinner", when: "7:00 PM", ground: "sand",
        title: "Questions over dinner",
        line: "Dinner opened the floor to students. They kept talking about internships, disclosing a disability and making campus more accessible.",
        picture: "Students pass salad and bread from hand to hand at a long table while it gets dark outside. A guide dog lies beside its handler’s chair.",
      },
    ],
    next: ["Find an internship or scholarship", "/opportunities"],
  },
  "/events/arc-thrift": {
    id: "arc-thrift",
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
        key: "call", stop: "The call", when: "6:00 PM", ground: "sea",
        title: "A video call from Colorado",
        line: "Lloyd Lewis joined us on screen from Colorado. He explained how selling donated goods pays for disability advocacy.",
        picture: "Lloyd Lewis waves from three big screens in a Ross classroom. Students raise their hands and a host brings one of them the microphone.",
      },
      {
        key: "hiring", stop: "Hiring", when: "2005 to 2026", ground: "honey",
        title: "A growing team",
        line: "Lewis described how Arc employs people with intellectual and developmental disabilities. By Arc’s count, that team has grown from about 10 to about 600 since he arrived.",
        picture: "People at work spread over a map of Colorado, New Mexico and Texas as Arc stores open. They grow from 10 to 300 to 600.",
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
        picture: "Employees take a class in the back room of a store. The poster, the table and what people do change with each subject.",
        choices: { label: "Classes at Arc University", options: [
          { label: "Finance" },
          { label: "Transportation" },
          { label: "Photography" },
          { label: "Sign language" },
        ] },
      },
      {
        key: "question", stop: "Next", when: "Fall 2026", ground: "mint",
        title: "Could it go online?",
        line: "Lewis asked whether an online Arc University could reach people across the country and cover its costs. It became our first consulting project.",
        picture: "Laptops light up one after another in homes and break rooms on a map of the United States. Everyone puts on a graduation cap.",
      },
    ],
    next: ["See the consulting project", "/consulting/work"],
  },
  "/events/nestidd": {
    id: "nestidd",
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
        picture: "Andrew Parker talks on two big screens in a Ross classroom with a slate wall. Two hosts with microphones sit in front of the class, a third sits by the whiteboard and a student raises a hand.",
      },
      {
        key: "path", stop: "Path", when: "2011 to 2017", ground: "mint",
        title: "From Ross to Nestidd",
        line: "Parker went from Ross to law school, then worked in law and affordable housing. In 2017 he co-founded Nestidd with fellow U-M graduate Tad Ritter.",
        picture: "Parker walks a footpath from Ross past a law school and an apartment building to a house, where Tad Ritter comes out to shake hands.",
      },
      {
        key: "street", stop: "Problem", ground: "honey",
        title: "A run-down house on the street",
        line: "Housing for people with disabilities was often poor or did not exist.",
        picture: "Someone in a wheelchair waits by a run-down house for sale. Parker buys it, a crew paints it and builds a ramp and two people move in with their own keys.",
        choices: { label: "From run-down to home", options: [
          { label: "Problem", text: "Someone needs a home and can’t find one." },
          { label: "Buy", text: "Nestidd buys a house." },
          { label: "Adapt", text: "It renovates the house for the people who will live there. Some homes get a ramp." },
          { label: "Lease", text: "A care agency leases the house and supports the residents." },
        ] },
      },
      {
        key: "rules", stop: "Rules", ground: "sand",
        title: "Paperwork before the front door",
        line: "Disability housing comes with complicated regulations. Parker talked about working through them.",
        picture: "Parker carries a growing pile of papers past three counters until a clerk stamps it. Outside, someone in a wheelchair goes up a ramp to an open front door.",
      },
      {
        key: "advice", stop: "Advice", ground: "sea",
        title: "Advice for students",
        line: "Parker gave advice on using your time in college to prepare for a career in social impact.",
        picture: "A student in a wheelchair ends a video call with Parker and goes up a long ramp to a community center, where someone opens the door.",
      },
    ],
    next: ["Meet our other speakers", "/speakers"],
  },
};
