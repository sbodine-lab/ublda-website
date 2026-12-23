// Everything here was read on the linked public page in December 2026. Company
// figures are worded as the company's own ("Arc reports"), so keep that wording
// when you edit. Update a number together with its source.
/** How a piece stands on the shelf in 3D. `tall` compares its height with the
    shelf's and `thick` its depth with its own height. `side` colours its edge.
    Covers and stills are in public/work, from whoever published them. */
export type Show = { tall: number; thick: number; side: string } & (
  | { form: "book" | "film" | "audio"; image: string; width: number; height: number }
  | { form: "paper"; from: string; by: string }
);
export type Piece = { kind: "Book" | "Course" | "Film" | "Company" | "Talk" | "Paper" | "Read" | "Profile" | "Podcast"; title: string; url: string; show?: Show };

/** A class someone teaches. Check it each term: `where` gives the course number
    and `art` picks a picture in ClassList.tsx. */
export type Taught = { title: string; where: string; text: string; url: string; art: "table" | "cells" | "models" | "network" | "peaks" };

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
  start: { label: string; why: string; url: string };
  classes?: Taught[];
  work: Piece[];
  sources: [label: string, url: string][];
};

const PANEL = { date: "Dec 3, 2026", topic: "Disability, Business & Opportunity" };
const PEOPLE = "https://michiganross.umich.edu/faculty-research/faculty/";
const ARC_REPORT = "https://ss-usa.s3.amazonaws.com/c/204801/media/19006b2966d93925788633410692394/2026%20arc%20Thrift%20Stores%20Annual%20Report.pdf";

/** Every width of someone's cut-out headshot, for srcset. scripts/images/cutouts.py makes the smaller two. */
export const cutoutSet = (id: string) => [420, 640, 900].map((w) => `/guests/${id}-cut-${w}.webp ${w}w`).join(", ");

export const speakers: Profile[] = [
  {
    id: "page", name: "Scott E. Page", ...PANEL, event: "Opening remarks",
    role: "Distinguished University Professor, U\u2060-\u2060M",
    fullRole: "John Seely Brown Distinguished University Professor of Complexity, Social Science and Management, University of Michigan",
    short: "Page studies how groups solve problems and opened our December panel on why a team gains from people who see a challenge differently.",
    lead: "Page studies how groups of people, and now groups that include AI, solve problems too big for any single expert.",
    atUblda: "Page opened our December panel by explaining why teams need people who approach a problem differently. The panel and dinner that followed took up hiring, disability disclosure and how managers recognize talent.",
    start: { label: "Read A New Seat at the Table", why: "In a short interview, Page explains how AI can sharpen a group’s thinking without replacing it.", url: "https://michiganross.umich.edu/news/new-seat-table-why-michigan-ross-researcher-finds-ai-essential-collective-thinking" },
    classes: [
      { title: "Seminar in Organizational Studies", where: "Ross, MO 840", text: "Visiting scholars share new research. Ross lists Page for Fall 2026 and Winter 2027. Seniors can take it for one credit.", url: "https://michiganross.umich.edu/courses/seminar-organizational-studies-9442", art: "table" },
      { title: "Computational Methods in Management", where: "Ross, MO 899", text: "A short doctoral course, taught in rotation since 2023.", url: "https://michiganross.umich.edu/phd/areas-of-study/management-organizations/course-structure", art: "cells" },
      { title: "Model Thinking", where: "Coursera", text: "One problem seen through many models, in about 24 hours. It’s free for U\u2060-\u2060M students.", url: "https://online.umich.edu/courses/model-thinking/", art: "models" },
      { title: "Understanding Complexity", where: "The Great Courses", text: "Twelve lectures on how markets, companies and ecosystems behave.", url: "https://shop.thegreatcourses.com/understanding-complexity", art: "network" },
      { title: "The Hidden Factor", where: "The Great Courses", text: "Twenty-four lectures on why groups gain from people who think differently.", url: "https://shop.thegreatcourses.com/the-hidden-factor-why-thinking-differently-is-your-greatest-asset", art: "peaks" },
    ],
    work: [
      { kind: "Book", title: "The Difference", url: "https://press.princeton.edu/books/paperback/9780691271743/the-difference", show: { form: "book", image: "the-difference", width: 640, height: 975, tall: 0.96, thick: 0.15, side: "#a03c97" } },
      { kind: "Book", title: "Complex Adaptive Systems", url: "https://press.princeton.edu/books/ebook/9781400835522/complex-adaptive-systems-0", show: { form: "book", image: "complex-adaptive-systems", width: 640, height: 973, tall: 1, thick: 0.12, side: "#2f1f3c" } },
      { kind: "Book", title: "Diversity and Complexity", url: "https://press.princeton.edu/books/paperback/9780691137674/diversity-and-complexity", show: { form: "book", image: "diversity-and-complexity", width: 640, height: 995, tall: 0.88, thick: 0.13, side: "#e08a34" } },
      { kind: "Book", title: "The Diversity Bonus", url: "https://press.princeton.edu/books/paperback/9780691191539/the-diversity-bonus", show: { form: "book", image: "the-diversity-bonus", width: 640, height: 966, tall: 0.9, thick: 0.13, side: "#10a3ad" } },
      { kind: "Book", title: "The Model Thinker", url: "https://www.hachettebookgroup.com/titles/scott-e-page/the-model-thinker/9780465094639/", show: { form: "book", image: "the-model-thinker", width: 640, height: 960, tall: 0.98, thick: 0.17, side: "#e3bd00" } },
      { kind: "Profile", title: "Ross faculty page", url: PEOPLE + "scott-page" },
      { kind: "Paper", title: "AI Is Changing the Physics of Collective Intelligence", url: "https://www.brookings.edu/articles/ai-is-changing-the-physics-of-collective-intelligence-how-do-we-respond/" },
      { kind: "Podcast", title: "Becoming a Model Thinker", url: "https://fs.blog/knowledge-project-podcast/scott-page/" },
    ],
    sources: [["The Diversity Bonus, on the Netflix Prize", "https://prod.lsa.umich.edu/social-solutions/diversity-democracy/oci-series/excerpts/volume-ii/the-netflix-prize.html"], ["Hong and Page, PNAS, 2004", "https://pmc.ncbi.nlm.nih.gov/articles/PMC528939/"], ["Abigail Thompson, 2014", "https://users.wfu.edu/gemmerj/files/S23/FYS/Thompson.pdf"], ["Michigan Today", "https://michigantoday.umich.edu/2012/04/19/a8210"], ["Page’s CV", "https://www.brookings.edu/wp-content/uploads/2025/11/CV-Scott-E-Page.pdf"], ["Michigan Ross, National Academy election", "https://michiganross.umich.edu/news/professor-scott-page-elected-national-academy-sciences"], ["Michigan Ross faculty page", PEOPLE + "scott-page"], ["Michigan Ross course page", "https://michiganross.umich.edu/courses/seminar-organizational-studies-9442"], ["ICOS, on taking the seminar", "https://icos.umich.edu/about/icos-course"], ["Michigan Online", "https://online.umich.edu/courses/model-thinking/"], ["Coursera", "https://www.coursera.org/learn/model-thinking"], ["Brookings", "https://www.brookings.edu/people/scott-e-page/"], ["UM-Dearborn", "https://umdearborn.edu/news/why-diversity-secret-solving-complex-problems"], ["The Knowledge Project", "https://fs.blog/knowledge-project-podcast/scott-page/"]],
  },
  {
    id: "bernstein", name: "Richard H. Bernstein", ...PANEL, event: "Panelist",
    role: "Justice, Michigan Supreme Court",
    short: "Michigan’s first blind Supreme Court justice spoke at our panel about access at Michigan Stadium and his case involving Delta Air Lines.",
    lead: "Bernstein sued Detroit and his own university over access before voters made him a Michigan Supreme Court justice.",
    atUblda: "Bernstein spoke about his fight for accessible seating at Michigan Stadium and his case involving Delta Air Lines. He also talked about what the courts can do for disability rights.",
    start: { label: "Read the State Court Report interview", why: "One conversation covers his cases, how he works as a blind justice and his advocacy around the world.", url: "https://statecourtreport.org/our-work/analysis-opinion/michigan-supreme-court-justice-richard-bernstein-discusses-disability" },
    work: [
      { kind: "Film", title: "Blind Justice on PBS", url: "https://studentreportinglabs.org/limitless/2017/05/12/blind-justice/", show: { form: "film", image: "blind-justice", width: 960, height: 540, tall: 0.62, thick: 0.1, side: "#06233b" } },
      { kind: "Paper", title: "Mays v. Governor", url: "https://www.courts.michigan.gov/49d896/siteassets/case-documents/uploads/opinions/final/sct/157340_156_01.pdf", show: { form: "book", image: "mays-v-governor", width: 700, height: 906, tall: 0.92, thick: 0.05, side: "#e9e2d0" } },
      { kind: "Film", title: "Resilience Revealed", url: "https://aadl.org/resiliencerevealed", show: { form: "film", image: "resilience-bernstein", width: 960, height: 540, tall: 0.62, thick: 0.1, side: "#06233b" } },
      { kind: "Read", title: "Blind Justice in Michigan Alum", url: "https://alumni.umich.edu/michigan-alum/blind-justice/" },
      { kind: "Read", title: "The Michigan Stadium agreement", url: "https://www.justice.gov/archive/opa/pr/2008/March/08_crt_186.html" },
      { kind: "Profile", title: "Michigan Manual biography", url: "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf" },
    ],
    sources: [["All About Change podcast", "https://podscripts.co/podcasts/all-about-change/justice-is-blind-richard-bernstein-michigan-supreme-court-justice"], ["American School & University", "https://www.asumag.com/dailynews/article/20847714/accessible-seating-proves-popular-at-university-of-michigan-stadium"], ["AviationPros", "https://www.aviationpros.com/home/news/10444581/game-changing-decree-calls-for-detroit-metro-airport-delta-to-modify-disabled-accessibility"], ["Northwestern Magazine", "https://www.northwestern.edu/magazine/northwestern/fall2002/alumninews/bernstein.htm"], ["Stadium consent decree", "https://archive.ada.gov/umichstadium.htm"], ["Detroit bus settlement", "https://archive.ada.gov/detroittransit05.htm"], ["Michigan Daily", "https://www.michigandaily.com/uncategorized/university-offers-double-number-accessible-seats-stadium/"], ["CBS New York", "https://www.cbsnews.com/newyork/news/blind-lawyer-struck-by-cyclist-in-central-park-files-federal-lawsuit-against-nyc/"], ["Mays v. Governor", "https://www.courts.michigan.gov/49d896/siteassets/case-documents/uploads/opinions/final/sct/157340_156_01.pdf"], ["Michigan Manual", "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf"], ["Ballotpedia", "https://ballotpedia.org/Richard_Bernstein"], ["U.S. Department of Justice", "https://www.justice.gov/archive/opa/pr/2008/March/08_crt_186.html"], ["CBS News Detroit", "https://www.cbsnews.com/detroit/news/disabled-fliers-reach-agreement-gain-equal-access/"], ["State Court Report", "https://statecourtreport.org/our-work/analysis-opinion/michigan-supreme-court-justice-richard-bernstein-discusses-disability"], ["Michigan Alum", "https://alumni.umich.edu/michigan-alum/blind-justice/"], ["Resilience Revealed and its stills, Ann Arbor District Library, CC BY-NC-SA", "https://aadl.org/resiliencerevealed"]],
  },
  {
    id: "joshi", name: "Aparna Joshi", ...PANEL, event: "Panelist",
    role: "Professor of Business Administration, Michigan Ross",
    fullRole: "Raymond T. J. Perring Family Professor of Business Administration, Michigan Ross",
    short: "Joshi studies how differences between people become inequalities at work. She asked students to notice the unwritten social rules behind a manager’s idea of talent.",
    lead: "Joshi studies the unwritten rules that decide who gets ahead at work, from autistic professionals to women in the CEO’s office.",
    atUblda: "Joshi talked with students about the unwritten rules managers use when they decide who has potential. She also discussed what interviews really measure and what is at stake in disclosing a disability.",
    start: { label: "Read what workers with autism need", why: "A short article on her research.", url: "https://www.aom.org/news/charter-works-what-workers-with-autism-need-from-workplaces/" },
    work: [
      { kind: "Paper", title: "Dark Clouds or Silver Linings?", url: "https://pure.psu.edu/en/publications/dark-clouds-or-silver-linings-a-stigma-threat-perspective-on-the-/", show: { form: "paper", from: "Journal of Applied Psychology, 2016", by: "Tiffany Johnson and Aparna Joshi", tall: 0.92, thick: 0.03, side: "#e9e2d0" } },
      { kind: "Paper", title: "Gender-Inclusive Gatekeeping", url: "https://sites.psu.edu/vilmos/files/2018/01/amj.2015.1238.1.full-xyoxip.pdf", show: { form: "paper", from: "Academy of Management Journal, 2018", by: "Priyanka Dwivedi, Aparna Joshi and Vilmos Misangyi", tall: 0.92, thick: 0.03, side: "#e9e2d0" } },
      { kind: "Talk", title: "In the Crosshairs", url: "https://positiveorgs.bus.umich.edu/videos/in-the-crosshairs-a-stakeholder-first-framework-for-navigating-bias-and-preempting-backlash-against-women-leaders/", show: { form: "film", image: "in-the-crosshairs", width: 960, height: 540, tall: 0.62, thick: 0.1, side: "#06233b" } },
      { kind: "Paper", title: "When Can Women Close the Gap?", url: "https://pure.psu.edu/en/publications/when-can-women-close-the-gap-a-meta-analytic-test-of-sex-differen/", show: { form: "paper", from: "Academy of Management Journal, 2015", by: "Aparna Joshi, Jooyeon Son and Hyuntak Roh", tall: 0.92, thick: 0.03, side: "#e9e2d0" } },
      { kind: "Read", title: "How predecessors shape women CEOs’ success", url: "https://www.psu.edu/news/research/story/smeal-research-success-female-ceos-influenced-male-predecessors" },
      { kind: "Profile", title: "aparnajoshi.net", url: "https://www.aparnajoshi.net/" },
      { kind: "Profile", title: "Ross faculty page", url: PEOPLE + "aparna-joshi" },
      { kind: "Talk", title: "Factors of Success", url: "https://michiganross.umich.edu/news/episode-402-factors-success-women-executive-leadership" },
      { kind: "Read", title: "Dow’s first woman CEO", url: "https://michiganross.umich.edu/news/aparna-joshi-discusses-dow-s-historic-move-naming-woman-ceo-how-it-follows-recipe-success" },
    ],
    sources: [["Johnson and Joshi, 2016", "https://pure.psu.edu/en/publications/dark-clouds-or-silver-linings-a-stigma-threat-perspective-on-the-/"], ["British Psychological Society", "https://www.bps.org.uk/research-digest/whats-it-be-autistic-person-work"], ["U-M Board of Regents", "https://regents.umich.edu/files/meetings/09-26/2026-09-IV-1.pdf"], ["University of Georgia, autism in the workplace", "https://www.terry.uga.edu/autism-in-the-workplace/"], ["Penn State, 2014 study", "https://pure.psu.edu/en/publications/by-whom-and-when-is-womens-expertise-recognized-the-interactive-e/"], ["Dwivedi, Joshi and Misangyi, 2018", "https://sites.psu.edu/vilmos/files/2018/01/amj.2015.1238.1.full-xyoxip.pdf"], ["Academy of Management, autism at work", "https://www.aom.org/news/charter-works-what-workers-with-autism-need-from-workplaces/"], ["Academy of Management, 2025 awards", "https://www.aom.org/about-aom/awards-and-recognition/publication-awards/2025-publication-awards/"], ["Joshi’s CV", "https://www.bus.umich.edu/FacultyBios/CV/aparnajo.pdf"], ["Sanger Leadership Center", "https://sanger.umich.edu/news-aparna-award-8-19-25/"], ["Penn State", "https://www.psu.edu/news/research/story/smeal-research-success-female-ceos-influenced-male-predecessors"], ["Penn State Smeal Magazine", "https://magazine.smeal.psu.edu/the-leadership-trajectory-of-women/"]],
  },
  {
    id: "damon", name: "Zach Damon", ...PANEL, event: "Panelist",
    role: "Filmmaker and disability rights advocate",
    fullRole: "Filmmaker, broadcaster and founder of Ann Arbor Tonight",
    short: "Damon directed Resilience Revealed, a documentary about Ann Arbor’s disability rights movement, and helped bring our December panel together.",
    lead: "Damon makes films and television that put Ann Arbor’s disability community on screen and its history on the record.",
    atUblda: "Damon told the story of Ann Arbor’s disability rights movement through the people who led it. He also put us in touch with Justice Bernstein, which helped make the evening possible.",
    start: { label: "Watch Resilience Revealed", why: "Damon’s 24-minute film, with captions, at the Ann Arbor District Library.", url: "https://aadl.org/resiliencerevealed" },
    work: [
      { kind: "Film", title: "Resilience Revealed", url: "https://aadl.org/resiliencerevealed", show: { form: "film", image: "resilience-revealed", width: 960, height: 540, tall: 0.86, thick: 0.1, side: "#06233b" } },
      { kind: "Film", title: "Nightmare", url: "https://www.youtube.com/watch?v=vAVECMcCMZ4", show: { form: "film", image: "nightmare", width: 960, height: 540, tall: 0.86, thick: 0.1, side: "#06233b" } },
      { kind: "Read", title: "How the film was made", url: "https://pulp.aadl.org/node/644983" },
      { kind: "Company", title: "Ann Arbor Tonight", url: "https://www.annarbortonight.com/about" },
      { kind: "Company", title: "Work with Ann Arbor Tonight", url: "https://www.annarbortonight.com/services" },
      { kind: "Read", title: "Meet Zach Damon", url: "https://voyagemichigan.com/interview/daily-inspiration-meet-zach-damon/" },
      { kind: "Read", title: "A film for anyone who wants hope", url: "https://concentratemedia.com/new-documentary-examines-ann-arbors-history-of-disability-rights-advocacy/" },
    ],
    sources: [["Disability Belongs, Nightmare", "https://www.disabilitybelongs.org/2025/04/nightmare-review/"], ["Scouting Magazine, 2021", "https://onscouting.org/2021/09/08/why-this-award-winning-tv-host-still-makes-time-to-volunteer-with-local-scouting/"], ["Pulp, making the film", "https://pulp.aadl.org/node/644983"], ["Scouting Magazine", "https://onscouting.org/2023/03/06/eagle-scout-strives-to-promote-disability-inclusion-in-space-exploration/"], ["Resilience Revealed and its stills, Ann Arbor District Library, CC BY-NC-SA", "https://aadl.org/resiliencerevealed"], ["Pulp", "https://pulp.aadl.org/node/648172"], ["City of Ann Arbor", "https://www.a2gov.org/services/disability-resources/"], ["Voyage Michigan", "https://voyagemichigan.com/interview/daily-inspiration-meet-zach-damon/"], ["Concentrate", "https://concentratemedia.com/new-documentary-examines-ann-arbors-history-of-disability-rights-advocacy/"], ["Current", "https://www.ecurrent.com/film/ann-arbors-role-in-fighting-for-disability-rights-to-be-highlighted-with-the-july-27-aadl-premiere-of-resilience-revealed/"], ["Eastern Michigan University", "https://today.emich.edu/story/story/10270"], ["ClickOnDetroit", "https://www.clickondetroit.com/all-about-ann-arbor/2017/12/20/a-chat-with-zach-damon-of-ann-arbor-tonight"], ["CanvasRebel", "https://canvasrebel.com/meet-zach-damon/"], ["Ann Arbor Tonight", "https://www.annarbortonight.com/about"]],
  },
  {
    id: "wathore", name: "Rashi Wathore", ...PANEL, event: "Panelist",
    role: "Ross MBA student, VP of Finance at BLDA",
    short: "Wathore worked in audit and IT consulting before starting an MBA at Ross and spoke with students about internships and disability at work.",
    lead: "Wathore began her career in audit and IT consulting at PwC and is now a Ross MBA student recruiting for technology.",
    atUblda: "Wathore spoke about internships and disability at work as an MBA student who had already worked in consulting.",
    start: { label: "Ask about the Ross MBA", why: "Read about Wathore’s path on the Ross ambassador page and send a question.", url: "https://michiganross.umich.edu/ambassadors/rashi-wathore" },
    work: [
      { kind: "Talk", title: "RossAbilities Conference", url: "https://businessimpact.umich.edu/event/rossabilities-conference/" },
      { kind: "Read", title: "How BLDA started", url: "https://michiganross.umich.edu/graduate/full-time-mba/admissions/admissions-blog/2024/02/21/supporting-prospective-and-current" },
    ],
    sources: [["RossAbilities 2025", "https://events.umich.edu/event/132273"], ["Michigan Ross student ambassadors", "https://michiganross.umich.edu/ambassadors/rashi-wathore"], ["Michigan Ross admissions blog", "https://michiganross.umich.edu/graduate/full-time-mba/admissions/admissions-blog/2024/02/21/supporting-prospective-and-current"], ["Business+Impact at Michigan Ross", "https://businessimpact.umich.edu/event/rossabilities-conference/"], ["BLDA", "https://mbablda.org/team"]],
  },
  {
    id: "lewis", name: "Lloyd Lewis", date: "Apr 16, 2026", event: "Fireside chat", topic: "Employment at Arc Thrift Stores",
    role: "President and CEO, Arc Thrift Stores",
    short: "Lewis spoke to our members by video from Colorado about employing people with intellectual and developmental disabilities in retail.",
    lead: "Lewis runs Arc Thrift, a store chain that employs hundreds of people with intellectual and developmental disabilities and funds advocacy on their behalf.",
    atUblda: "Lewis explained how Arc employs hundreds of people with intellectual and developmental disabilities and how selling donated goods pays for disability advocacy. The conversation turned to Arc University and whether an online version could reach people across the country and cover its costs. That question became the first UBLDA Consulting project, with seven analysts in Fall 2026.",
    start: { label: "Read Chicago Booth’s story", why: "A profile of how he turned a struggling thrift chain around.", url: "https://www.chicagobooth.edu/magazine/distinguished-alumni-awards-2024" },
    work: [
      { kind: "Film", title: "Visible: The Story of Arc", url: "https://www.youtube.com/watch?v=eCq8Tlh8Rz8", show: { form: "film", image: "visible", width: 960, height: 540, tall: 0.62, thick: 0.1, side: "#06233b" } },
      { kind: "Book", title: "Why Not Them?", url: "https://lloydlewis.net/", show: { form: "book", image: "why-not-them", width: 640, height: 960, tall: 0.96, thick: 0.12, side: "#8f2f22" } },
      { kind: "Podcast", title: "Get Thrifty", url: "https://arcthrift.com/podcast", show: { form: "audio", image: "get-thrifty", width: 580, height: 580, tall: 0.74, thick: 0.035, side: "#d8d2c4" } },
      { kind: "Company", title: "Arc Thrift Stores", url: "https://arcthrift.com/about" },
      { kind: "Talk", title: "Book Lloyd Lewis to speak", url: "https://lloydlewis.net/" },
      { kind: "Read", title: "Hidden crisis of disability rights", url: "https://coloradobiz.com/lloyd-lewis-sees-an-hidden-crisis-of-disability-rights/" },
    ],
    sources: [["303 Magazine", "https://303magazine.com/2020/11/arc-thrift-store/"], ["Colorado House hearing, 2020", "https://leg.colorado.gov/committee_meeting_hearing_summary/16177"], ["Colorado HB20-1263", "https://www.leg.colorado.gov/bills/hb20-1263"], ["Colorado SB21-039", "https://leg.colorado.gov/bills/SB21-039"], ["KKCO 11 News", "https://www.kkco11news.com/2026/02/06/clocking-colorado-arc-thrift-store/"], ["Arc graduation, 2019", "https://arcthrift.com/blog/2019-arc-graduation"], ["Arc warehouse and recycling", "https://arcthrift.com/blog/arc-warehouse-and-recycling-program"], ["Arc University", "https://arcthrift.com/university"], ["Arc Thrift Stores 2026 annual report", ARC_REPORT], ["Arc leadership brochure", "https://arcthrift.com/web/images/ARC-Leadership-Brochure.pdf"], ["Colorado Politics", "https://www.coloradopolitics.com/2023/03/28/ceo-wins-two-major-board-appointments-nonprofit-register-9640712a-ce2a-11ed-aca0-132da05e301a/"], ["lloydlewis.net", "https://lloydlewis.net/aboutlloyd/"], ["Chicago Booth", "https://www.chicagobooth.edu/alumni/distinguished-alumni-award/honorees/lloyd-lewis"], ["Chicago Booth Magazine", "https://www.chicagobooth.edu/magazine/distinguished-alumni-awards-2024"]],
  },
  {
    id: "parker", name: "Andrew Parker", date: "Mar 11, 2026", event: "Fireside chat", topic: "Building Nestidd",
    role: "Co-founder and CEO, Nestidd",
    short: "Parker joined our first fireside chat by video to talk about turning a housing shortage into a real estate company.",
    lead: "Parker co-founded Nestidd, which buys houses, adapts them and leases them to agencies that support people with intellectual and developmental disabilities.",
    atUblda: "Parker told students how he saw that the housing on offer to people with disabilities was often poor or did not exist. The talk was about turning that problem into a company.",
    start: { label: "Read the Freddie Mac conversation", why: "Parker tells the whole story, from four homes to hundreds.", url: "https://mf.freddiemac.com/docs/MFPodcast_Nestidd_Transcript.pdf" },
    work: [
      { kind: "Podcast", title: "Navigating Life As We Know It", url: "https://nlawki.buzzsprout.com/1278224/9237619", show: { form: "audio", image: "navigating-life", width: 700, height: 700, tall: 0.74, thick: 0.035, side: "#cfcfc9" } },
      { kind: "Read", title: "How this real estate startup with Philly roots helps those serving the intellectually disabled", url: "https://www.inquirer.com/business/health/nestidd-andrew-parker-group-home-intellectually-disabled-20200217.html", show: { form: "paper", from: "Philadelphia Inquirer, 2020", by: "Harold Brubaker", tall: 0.92, thick: 0.03, side: "#e9e2d0" } },
      { kind: "Read", title: "Where healthcare meets housing", url: "https://www.propertychronicle.com/where-healthcare-meets-housing/", show: { form: "paper", from: "Property Chronicle, 2025", by: "Brad Hargreaves", tall: 0.92, thick: 0.03, side: "#e9e2d0" } },
      { kind: "Read", title: "The Ross alumni story", url: "https://michiganross.umich.edu/news/ross-alum-acquires-20-million-fund-purchase-homes-individuals-intellectual-and-developmental" },
      { kind: "Podcast", title: "Accessible Housing Matters", url: "https://ahmpod.libsyn.com/nestidd-a-real-estate-business-model-for-providing-accessible-rental-housing" },
    ],
    sources: [["Navigating Life As We Know It", "https://nlawki.buzzsprout.com/1278224/9237619"], ["Nestidd", "https://nestidd.com/about-us/"], ["Nestidd’s homes, photos and logo", "https://nestidd.com/portfolio/"], ["Founders’ photo, Voyage Chicago", "https://voyagechicago.com/interview/meet-andrew-parker-nestidd-west-loop/"], ["Freddie Mac Multifamily", "https://mf.freddiemac.com/docs/MFPodcast_Nestidd_Transcript.pdf"], ["Michigan Ross", "https://michiganross.umich.edu/news/ross-alum-acquires-20-million-fund-purchase-homes-individuals-intellectual-and-developmental"], ["Nestidd, 2022 equity", "https://nestidd.com/news/dividend-magazine-nestidd-is-leading-with-purpose-during-pandemic-copy/"], ["Nestidd, Freddie Mac refinancing", "https://nestidd.com/news/expanding-our-reach-rental-homes-for-people-with-i-dd/"], ["Nestidd, Andrew Parker", "https://nestidd.com/team-member/andrew-parker/"], ["Philadelphia Inquirer", "https://www.inquirer.com/business/health/nestidd-andrew-parker-group-home-intellectually-disabled-20200217.html"], ["Property Chronicle", "https://www.propertychronicle.com/where-healthcare-meets-housing/"]],
  },
];
