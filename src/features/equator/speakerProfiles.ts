// Everything here was read on the linked public page in December 2026. Company
// figures are worded as the company's own ("Arc reports"), so keep that wording
// when you edit. Update a number together with its source.
export type Piece = { kind: "Book" | "Course" | "Film" | "Company" | "Talk" | "Paper" | "Read" | "Profile"; title: string; about: string; url: string };
export type Film = { title: string; text: string; video: string; poster: string };

export type Profile = {
  id: string;
  name: string;
  role: string;
  fullRole?: string;
  date: string;
  event: string;
  topic: string;
  short: string;
  lead?: string;
  atUblda?: string;
  watch?: { title: string; url: string };
  film?: Film;
  start: { label: string; why: string; url: string };
  work: Piece[];
  sources: [label: string, url: string][];
};

const PANEL = { date: "Dec 3, 2026", topic: "Disability, Business & Opportunity" };
const PEOPLE = "https://michiganross.umich.edu/faculty-research/faculty/";
const ARC_REPORT = "https://ss-usa.s3.amazonaws.com/c/204801/media/19006b2966d93925788633410692394/2026%20arc%20Thrift%20Stores%20Annual%20Report.pdf";

export const speakers: Profile[] = [
  {
    id: "page", name: "Scott E. Page", ...PANEL, event: "Opening remarks",
    role: "Distinguished University Professor, U\u2060-\u2060M",
    fullRole: "John Seely Brown Distinguished University Professor of Complexity, Social Science and Management, University of Michigan",
    short: "Page studies how groups solve problems and opened our December panel on why a team gains from people who see a challenge differently.",
    lead: "Page studies how groups of people, and now groups that include AI, solve problems too big for any single expert.",
    atUblda: "Page opened our December panel by explaining why teams need people who approach a problem differently. The panel and dinner that followed took up hiring, disability disclosure and how managers recognize talent.",
    watch: { title: "Becoming a Model Thinker, on The Knowledge Project", url: "https://fs.blog/knowledge-project-podcast/scott-page/" },
    start: { label: "Take Model Thinking on Coursera", why: "It’s free to enroll, needs no background and shows how Page thinks in the first module.", url: "https://www.coursera.org/learn/model-thinking" },
    work: [
      { kind: "Book", title: "The Diversity Bonus", about: "The business case for teams that think in different ways, and when it holds. Princeton, 2017.", url: "https://press.princeton.edu/books/paperback/9780691191539/the-diversity-bonus" },
      { kind: "Book", title: "The Model Thinker", about: "How using several simple models at once leads to better decisions. Basic Books, 2018.", url: "https://www.hachettebookgroup.com/titles/scott-e-page/the-model-thinker/9780465094639/" },
      { kind: "Book", title: "The Difference", about: "How varied perspectives help groups, firms and schools. A Princeton Classic, reissued in 2025.", url: "https://press.princeton.edu/books/paperback/9780691271743/the-difference" },
      { kind: "Book", title: "Diversity and Complexity", about: "What diversity does inside complex systems, from ecosystems to economies. Princeton, 2010.", url: "https://press.princeton.edu/books/paperback/9780691137674/diversity-and-complexity" },
      { kind: "Book", title: "Complex Adaptive Systems", about: "An introduction to modeling social life, written with John H. Miller. Princeton, 2007.", url: "https://press.princeton.edu/books/ebook/9781400835522/complex-adaptive-systems-0" },
      { kind: "Course", title: "The Hidden Factor", about: "Twenty-four lectures on why thinking differently is an asset.", url: "https://shop.thegreatcourses.com/the-hidden-factor-why-thinking-differently-is-your-greatest-asset" },
      { kind: "Read", title: "A New Seat at the Table", about: "A 2026 Ross interview on treating AI as a member of the group.", url: "https://michiganross.umich.edu/news/new-seat-table-why-michigan-ross-researcher-finds-ai-essential-collective-thinking" },
      { kind: "Profile", title: "Ross faculty page", about: "Current titles, research and publications.", url: PEOPLE + "scott-page" },
      { kind: "Paper", title: "AI Is Changing the Physics of Collective Intelligence", about: "How AI could help people who talk problems through and people who model them work together. Written with Jacob Taylor, 2025.", url: "https://www.brookings.edu/articles/ai-is-changing-the-physics-of-collective-intelligence-how-do-we-respond/" },
    ],
    sources: [["Hong and Page, PNAS, 2004", "https://pmc.ncbi.nlm.nih.gov/articles/PMC528939/"], ["Abigail Thompson, 2014", "https://users.wfu.edu/gemmerj/files/S23/FYS/Thompson.pdf"], ["Michigan Today", "https://michigantoday.umich.edu/2012/04/19/a8210"], ["Page’s CV", "https://www.brookings.edu/wp-content/uploads/2025/11/CV-Scott-E-Page.pdf"], ["Michigan Ross, National Academy election", "https://michiganross.umich.edu/news/professor-scott-page-elected-national-academy-sciences"], ["Michigan Ross faculty page", PEOPLE + "scott-page"], ["Coursera", "https://www.coursera.org/learn/model-thinking"], ["Brookings", "https://www.brookings.edu/people/scott-e-page/"], ["UM-Dearborn", "https://umdearborn.edu/news/why-diversity-secret-solving-complex-problems"], ["The Knowledge Project", "https://fs.blog/knowledge-project-podcast/scott-page/"]],
  },
  {
    id: "bernstein", name: "Richard H. Bernstein", ...PANEL, event: "Panelist",
    role: "Justice, Michigan Supreme Court",
    short: "Michigan’s first blind Supreme Court justice spoke at our panel about access at Michigan Stadium and his case involving Delta Air Lines.",
    lead: "Bernstein sued Detroit and his own university over access before voters made him a Michigan Supreme Court justice.",
    atUblda: "Bernstein spoke about his fight for accessible seating at Michigan Stadium and his case involving Delta Air Lines. He also talked about what the courts can do for disability rights.",
    watch: { title: "Blind Justice, from PBS News Student Reporting Labs", url: "https://studentreportinglabs.org/limitless/2017/05/12/blind-justice/" },
    start: { label: "Read the State Court Report interview", why: "One conversation covers his cases, how he works as a blind justice and his advocacy around the world.", url: "https://statecourtreport.org/our-work/analysis-opinion/michigan-supreme-court-justice-richard-bernstein-discusses-disability" },
    work: [
      { kind: "Read", title: "Blind Justice", about: "Michigan Alum follows him from Markley Hall to the bench.", url: "https://alumni.umich.edu/michigan-alum/blind-justice/" },
      { kind: "Paper", title: "Mays v. Governor", about: "The Flint water decision, with his lead opinion.", url: "https://www.courts.michigan.gov/49d896/siteassets/case-documents/uploads/opinions/final/sct/157340_156_01.pdf" },
      { kind: "Read", title: "The Michigan Stadium agreement", about: "What U-M agreed to change, from the Justice Department.", url: "https://www.justice.gov/archive/opa/pr/2008/March/08_crt_186.html" },
      { kind: "Film", title: "Resilience Revealed", about: "Zach Damon’s documentary, in which he explains the stadium case.", url: "https://aadl.org/resiliencerevealed" },
      { kind: "Profile", title: "Michigan Manual biography", about: "The state’s official biography.", url: "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf" },
    ],
    sources: [["Northwestern Magazine", "https://www.northwestern.edu/magazine/northwestern/fall2002/alumninews/bernstein.htm"], ["Stadium consent decree", "https://archive.ada.gov/umichstadium.htm"], ["Detroit bus settlement", "https://archive.ada.gov/detroittransit05.htm"], ["Michigan Daily", "https://www.michigandaily.com/uncategorized/university-offers-double-number-accessible-seats-stadium/"], ["CBS New York", "https://www.cbsnews.com/newyork/news/blind-lawyer-struck-by-cyclist-in-central-park-files-federal-lawsuit-against-nyc/"], ["Mays v. Governor", "https://www.courts.michigan.gov/49d896/siteassets/case-documents/uploads/opinions/final/sct/157340_156_01.pdf"], ["Michigan Manual", "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf"], ["Ballotpedia", "https://ballotpedia.org/Richard_Bernstein"], ["U.S. Department of Justice", "https://www.justice.gov/archive/opa/pr/2008/March/08_crt_186.html"], ["CBS News Detroit", "https://www.cbsnews.com/detroit/news/disabled-fliers-reach-agreement-gain-equal-access/"], ["State Court Report", "https://statecourtreport.org/our-work/analysis-opinion/michigan-supreme-court-justice-richard-bernstein-discusses-disability"], ["Michigan Alum", "https://alumni.umich.edu/michigan-alum/blind-justice/"], ["Ann Arbor District Library", "https://aadl.org/resiliencerevealed"]],
  },
  {
    id: "joshi", name: "Aparna Joshi", ...PANEL, event: "Panelist",
    role: "Professor of Business Administration, Michigan Ross",
    fullRole: "Raymond T. J. Perring Family Professor of Business Administration, Michigan Ross",
    short: "Joshi studies how differences between people become inequalities at work. She asked students to notice the unwritten social rules behind a manager’s idea of talent.",
    lead: "Joshi studies the unwritten rules that decide who gets ahead at work, from autistic professionals to women in the CEO’s office.",
    atUblda: "Joshi talked with students about the unwritten rules managers use when they decide who has potential. She also discussed what interviews really measure and what is at stake in disclosing a disability.",
    watch: { title: "In the Crosshairs, a talk on bias against women leaders", url: "https://positiveorgs.bus.umich.edu/videos/in-the-crosshairs-a-stakeholder-first-framework-for-navigating-bias-and-preempting-backlash-against-women-leaders/" },
    start: { label: "Read what workers with autism need", why: "A short article on her research and the closest to what we talk about.", url: "https://www.aom.org/news/charter-works-what-workers-with-autism-need-from-workplaces/" },
    work: [
      { kind: "Paper", title: "Gender-Inclusive Gatekeeping", about: "The award-winning study of women CEOs, free to read in full.", url: "https://sites.psu.edu/vilmos/files/2018/01/amj.2015.1238.1.full-xyoxip.pdf" },
      { kind: "Read", title: "How predecessors shape women CEOs’ success", about: "Penn State’s plain-language summary of the same study.", url: "https://www.psu.edu/news/research/story/smeal-research-success-female-ceos-influenced-male-predecessors" },
      { kind: "Profile", title: "aparnajoshi.net", about: "Her research themes and publications.", url: "https://www.aparnajoshi.net/" },
      { kind: "Profile", title: "Ross faculty page", about: "Current titles, awards and papers.", url: PEOPLE + "aparna-joshi" },
      { kind: "Talk", title: "Factors of Success", about: "Joshi explains her research on women CEOs on the Ross podcast Business and Society.", url: "https://michiganross.umich.edu/news/episode-402-factors-success-women-executive-leadership" },
      { kind: "Read", title: "Dow’s first woman CEO", about: "How her research reads a 2026 succession at a Michigan company.", url: "https://michiganross.umich.edu/news/aparna-joshi-discusses-dow-s-historic-move-naming-woman-ceo-how-it-follows-recipe-success" },
    ],
    sources: [["U-M Board of Regents", "https://regents.umich.edu/files/meetings/09-26/2026-09-IV-1.pdf"], ["University of Georgia, autism in the workplace", "https://www.terry.uga.edu/autism-in-the-workplace/"], ["Penn State, 2014 study", "https://pure.psu.edu/en/publications/by-whom-and-when-is-womens-expertise-recognized-the-interactive-e/"], ["Dwivedi, Joshi and Misangyi, 2018", "https://sites.psu.edu/vilmos/files/2018/01/amj.2015.1238.1.full-xyoxip.pdf"], ["Academy of Management, autism at work", "https://www.aom.org/news/charter-works-what-workers-with-autism-need-from-workplaces/"], ["Academy of Management, 2025 awards", "https://www.aom.org/about-aom/awards-and-recognition/publication-awards/2025-publication-awards/"], ["CV", "https://www.bus.umich.edu/FacultyBios/CV/aparnajo.pdf"], ["Sanger Leadership Center", "https://sanger.umich.edu/news-aparna-award-8-19-25/"], ["Penn State", "https://www.psu.edu/news/research/story/smeal-research-success-female-ceos-influenced-male-predecessors"], ["Penn State Smeal Magazine", "https://magazine.smeal.psu.edu/the-leadership-trajectory-of-women/"]],
  },
  {
    id: "damon", name: "Zach Damon", ...PANEL, event: "Panelist",
    role: "Filmmaker and disability rights advocate",
    fullRole: "Filmmaker, broadcaster and founder of Ann Arbor Tonight",
    short: "Damon directed Resilience Revealed, a documentary about Ann Arbor’s disability rights movement, and helped bring our December panel together.",
    lead: "Damon makes films and television that put Ann Arbor’s disability community on screen and its history on the record.",
    atUblda: "Damon told the story of Ann Arbor’s disability rights movement through the people who led it. He also put us in touch with Justice Bernstein, which helped make the evening possible.",
    // The library streams the film itself. Its captions are part of the picture.
    film: {
      title: "Resilience Revealed",
      text: "Damon’s 24-minute film about 70 years of disability rights work in Ann Arbor. It has captions.",
      video: "https://media.aadl.com/media/resilience_revealed-streaming.mp4",
      poster: "/film/resilience-revealed.webp",
    },
    start: { label: "Read about the making of the film", why: "Damon explains how it was researched, filmed and edited in Ann Arbor.", url: "https://pulp.aadl.org/node/644983" },
    work: [
      { kind: "Company", title: "Ann Arbor Tonight", about: "The community talk show and its media training.", url: "https://www.annarbortonight.com/about" },
      { kind: "Company", title: "Work with Ann Arbor Tonight", about: "Its services for organizations.", url: "https://www.annarbortonight.com/services" },
      { kind: "Film", title: "Nightmare", about: "A review of the short he directed for the 2025 Easterseals Disability Film Challenge.", url: "https://www.disabilitybelongs.org/2025/04/nightmare-review/" },
      { kind: "Read", title: "Meet Zach Damon", about: "His career in his own words, with how to book him to speak or host.", url: "https://voyagemichigan.com/interview/daily-inspiration-meet-zach-damon/" },
      { kind: "Read", title: "A film for anyone who wants hope", about: "Concentrate talks with him about his childhood, his advocacy and the documentary.", url: "https://concentratemedia.com/new-documentary-examines-ann-arbors-history-of-disability-rights-advocacy/" },
    ],
    sources: [["Scouting Magazine", "https://onscouting.org/2023/03/06/eagle-scout-strives-to-promote-disability-inclusion-in-space-exploration/"], ["Ann Arbor District Library", "https://aadl.org/resiliencerevealed"], ["Pulp", "https://pulp.aadl.org/node/648172"], ["City of Ann Arbor", "https://www.a2gov.org/services/disability-resources/"], ["Voyage Michigan", "https://voyagemichigan.com/interview/daily-inspiration-meet-zach-damon/"], ["Concentrate", "https://concentratemedia.com/new-documentary-examines-ann-arbors-history-of-disability-rights-advocacy/"], ["Current", "https://www.ecurrent.com/film/ann-arbors-role-in-fighting-for-disability-rights-to-be-highlighted-with-the-july-27-aadl-premiere-of-resilience-revealed/"], ["Eastern Michigan University", "https://today.emich.edu/story/story/10270"], ["ClickOnDetroit", "https://www.clickondetroit.com/all-about-ann-arbor/2017/12/20/a-chat-with-zach-damon-of-ann-arbor-tonight"], ["CanvasRebel", "https://canvasrebel.com/meet-zach-damon/"], ["Ann Arbor Tonight", "https://www.annarbortonight.com/about"]],
  },
  {
    id: "wathore", name: "Rashi Wathore", ...PANEL, event: "Panelist",
    role: "MBA student, Michigan Ross · BLDA VP of Finance",
    short: "Wathore worked in audit and IT consulting before her MBA at Ross. She spoke with students about internships and disability at work.",
    lead: "Wathore began her career in audit and IT consulting at PwC and is now a Ross MBA student recruiting for technology.",
    atUblda: "Wathore spoke about internships and disability at work as an MBA student who had already worked in consulting.",
    start: { label: "Ask about the Ross MBA", why: "Read about Wathore’s path on the Ross ambassador page and send a question.", url: "https://michiganross.umich.edu/ambassadors/rashi-wathore" },
    work: [
      { kind: "Talk", title: "RossAbilities Conference", about: "BLDA’s annual conference on disability inclusion at work.", url: "https://businessimpact.umich.edu/event/rossabilities-conference/" },
      { kind: "Read", title: "How BLDA started", about: "Ross admissions on the club’s founding and what it does for students.", url: "https://michiganross.umich.edu/graduate/full-time-mba/admissions/admissions-blog/2024/02/21/supporting-prospective-and-current" },
    ],
    sources: [["RossAbilities 2025", "https://events.umich.edu/event/132273"], ["Michigan Ross student ambassadors", "https://michiganross.umich.edu/ambassadors/rashi-wathore"], ["Michigan Ross admissions blog", "https://michiganross.umich.edu/graduate/full-time-mba/admissions/admissions-blog/2024/02/21/supporting-prospective-and-current"], ["Business+Impact at Michigan Ross", "https://businessimpact.umich.edu/event/rossabilities-conference/"], ["BLDA", "https://mbablda.org/team"]],
  },
  {
    id: "lewis", name: "Lloyd Lewis", date: "Apr 16, 2026", event: "Fireside chat", topic: "Employment at Arc Thrift Stores",
    role: "President and CEO, Arc Thrift Stores",
    short: "Lewis spoke to our members by video from Colorado about employing people with intellectual and developmental disabilities in retail.",
    lead: "Lewis runs Arc Thrift, a store chain that employs hundreds of people with intellectual and developmental disabilities and funds advocacy on their behalf.",
    atUblda: "Lewis explained how Arc employs hundreds of people with intellectual and developmental disabilities and how selling donated goods pays for disability advocacy. The conversation turned to Arc University and whether an online version could reach people across the country and cover its costs. That question became the first UBLDA Consulting project, with seven analysts in fall 2026.",
    watch: { title: "Visible: The Story of Arc", url: "https://www.youtube.com/watch?v=eCq8Tlh8Rz8" },
    start: { label: "Read Chicago Booth’s story", why: "A profile of how he turned a struggling thrift chain around.", url: "https://www.chicagobooth.edu/magazine/distinguished-alumni-awards-2024" },
    work: [
      { kind: "Book", title: "Why Not Them?", about: "His case for hiring people with intellectual and developmental disabilities, drawn from his family and from Arc.", url: "https://lloydlewis.net/" },
      { kind: "Company", title: "Arc Thrift Stores", about: "Shop, donate or see how the stores fund advocacy.", url: "https://arcthrift.com/about" },
      { kind: "Talk", title: "Book Lloyd Lewis to speak", about: "Keynotes and media on his own site.", url: "https://lloydlewis.net/" },
      { kind: "Film", title: "Visible: The Story of Arc", about: "A documentary about Arc and the people who work there.", url: "https://www.youtube.com/watch?v=eCq8Tlh8Rz8" },
      { kind: "Talk", title: "Get Thrifty", about: "Arc’s podcast.", url: "https://arcthrift.com/podcast" },
      { kind: "Read", title: "Hidden crisis of disability rights", about: "His 2024 column in ColoradoBiz.", url: "https://coloradobiz.com/lloyd-lewis-sees-an-hidden-crisis-of-disability-rights/" },
    ],
    sources: [["KKCO 11 News", "https://www.kkco11news.com/2026/02/06/clocking-colorado-arc-thrift-store/"], ["Arc graduation, 2019", "https://arcthrift.com/blog/2019-arc-graduation"], ["Arc warehouse and recycling", "https://arcthrift.com/blog/arc-warehouse-and-recycling-program"], ["Arc University", "https://arcthrift.com/university"], ["Arc Thrift Stores 2026 annual report", ARC_REPORT], ["Arc leadership brochure", "https://arcthrift.com/web/images/ARC-Leadership-Brochure.pdf"], ["Colorado Politics", "https://www.coloradopolitics.com/2023/03/28/ceo-wins-two-major-board-appointments-nonprofit-register-9640712a-ce2a-11ed-aca0-132da05e301a/"], ["lloydlewis.net", "https://lloydlewis.net/aboutlloyd/"], ["Chicago Booth", "https://www.chicagobooth.edu/alumni/distinguished-alumni-award/honorees/lloyd-lewis"], ["Chicago Booth Magazine", "https://www.chicagobooth.edu/magazine/distinguished-alumni-awards-2024"]],
  },
  {
    id: "parker", name: "Andrew Parker", date: "Mar 11, 2026", event: "Fireside chat", topic: "Building Nestidd",
    role: "Co-founder and CEO, Nestidd",
    short: "Parker joined our first fireside chat by video to talk about turning a housing shortage into a real estate company.",
    lead: "Parker co-founded Nestidd, which buys houses, adapts them and leases them to agencies that support people with intellectual and developmental disabilities.",
    atUblda: "Parker told students how he saw that the housing on offer to people with disabilities was often poor or did not exist. The talk was about turning that problem into a company.",
    watch: { title: "Accessible Housing Matters, a podcast interview", url: "https://ahmpod.libsyn.com/nestidd-a-real-estate-business-model-for-providing-accessible-rental-housing" },
    start: { label: "Read the Freddie Mac conversation", why: "Parker tells the whole story, from four homes to hundreds. It reads like a case study.", url: "https://mf.freddiemac.com/docs/MFPodcast_Nestidd_Transcript.pdf" },
    work: [
      { kind: "Company", title: "Nestidd", about: "For care agencies, families and partners.", url: "https://nestidd.com/" },
      { kind: "Company", title: "Find a home", about: "Where a care agency can ask Nestidd for a house.", url: "https://nestidd.com/find-a-home/" },
      { kind: "Read", title: "The Ross alumni story", about: "How two U-M graduates built the company.", url: "https://michiganross.umich.edu/news/ross-alum-acquires-20-million-fund-purchase-homes-individuals-intellectual-and-developmental" },
      { kind: "Talk", title: "Affordable housing podcast", about: "A 2022 episode on the business model.", url: "https://ahmpod.libsyn.com/nestidd-a-real-estate-business-model-for-providing-accessible-rental-housing" },
      { kind: "Read", title: "Where healthcare meets housing", about: "Property Chronicle on the model, 2025.", url: "https://www.propertychronicle.com/where-healthcare-meets-housing/" },
      { kind: "Read", title: "Philadelphia Inquirer profile", about: "How the model works for the agencies that use it, from 2020.", url: "https://www.inquirer.com/business/health/nestidd-andrew-parker-group-home-intellectually-disabled-20200217.html" },
    ],
    sources: [["Navigating Life As We Know It", "https://nlawki.buzzsprout.com/1278224/9237619"], ["Nestidd", "https://nestidd.com/about-us/"], ["Freddie Mac Multifamily", "https://mf.freddiemac.com/docs/MFPodcast_Nestidd_Transcript.pdf"], ["Michigan Ross", "https://michiganross.umich.edu/news/ross-alum-acquires-20-million-fund-purchase-homes-individuals-intellectual-and-developmental"], ["Nestidd, 2022 equity", "https://nestidd.com/news/dividend-magazine-nestidd-is-leading-with-purpose-during-pandemic-copy/"], ["Nestidd, Freddie Mac refinancing", "https://nestidd.com/news/expanding-our-reach-rental-homes-for-people-with-i-dd/"], ["Nestidd, Andrew Parker", "https://nestidd.com/team-member/andrew-parker/"], ["Philadelphia Inquirer", "https://www.inquirer.com/business/health/nestidd-andrew-parker-group-home-intellectually-disabled-20200217.html"], ["Property Chronicle", "https://www.propertychronicle.com/where-healthcare-meets-housing/"]],
  },
];
