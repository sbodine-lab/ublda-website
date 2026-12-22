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
  story: string[];
  lead?: string;
  chapters?: { title: string; text: string[] }[];
  atUblda?: string;
  watch?: { title: string; url: string };
  film?: Film;
  numbers?: [figure: string, label: string][];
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
    chapters: [
      { title: "Yankee Springs to Ross", text: [
        "Page grew up in Yankee Springs, Michigan, and arrived at U-M as an undergraduate in 1981. He left with a mathematics degree, went on to graduate school at Wisconsin and Northwestern and later returned to Michigan to teach. For more than three decades he has also run a summer workshop on computational social science with John Miller at the Santa Fe Institute.",
      ] },
      { title: "Team math", text: [
        "Page separates simple tasks from complex ones. In a talk at UM-Dearborn he used a logging camp from the 1820s. If the job is cutting trees, you can count how many each person fells in a day and hire the best. A complex problem offers no count like that. Nobody gets it entirely right, so it helps when people get it wrong in different ways. His research with the economist Lu Hong found that no test of individuals can pick the best team for that kind of work.",
        "He set out the idea in The Difference and returned to it ten years later in The Diversity Bonus, which looks at how it works inside companies. He has presented to NASA, Google and Boeing and consulted for the Federal Reserve.",
      ] },
      { title: "Many models", text: [
        "The Model Thinker applies the same reasoning to one person’s mind. Any single model leaves something out, so Page teaches readers to run a problem through several. On the Knowledge Project podcast he told the story of a printer. A statistical model predicted sales of about 400,000 units and a crowd guessed 200,000. When someone asked the crowd why, the answer was that the printer was ugly. The model had no variable for that.",
      ] },
      { title: "AI in the group", text: [
        "In a 2026 paper with Jacob Taylor of the Brookings Institution, Page argues that AI has become a participant in how groups think. The two describe a split between people who run good conversations and people who build good models. They want AI to help the two sides work together on problems with too many moving parts for one person to hold.",
        "In class at Ross, Page has students practice on simulations. He also edits Collective Intelligence, a research journal he helped start in 2021. The National Academy of Sciences elected him a member in 2025.",
      ] },
    ],
    atUblda: "Page opened our December panel by explaining why teams need people who approach a problem differently. The panel and dinner that followed took up hiring, disability disclosure and how managers recognize talent.",
    watch: { title: "Becoming a Model Thinker, on The Knowledge Project", url: "https://fs.blog/knowledge-project-podcast/scott-page/" },
    story: [
      "Page studies why people who think differently can solve hard problems better than people who think alike. With economist Lu Hong, Page showed that no single test can pick the best team for a complex task, because what matters is how the members’ ways of thinking fit together.",
      "That work has filled five books and more than 100 papers. Page was elected to the National Academy of Sciences in 2025 and holds a Distinguished University Professorship, U-M’s highest honor for its faculty. Page now studies how groups of people and AI make decisions together, and teaches Collective Intelligence at Ross.",
      "At our December panel, Page made a simple case for a varied team. One person may see the solution everyone else missed.",
    ],
    numbers: [["213,000+", "enrolled in Model Thinking on Coursera"], ["5", "books"], ["100+", "research papers"]],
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
      { kind: "Paper", title: "AI Is Changing the Physics of Collective Intelligence", about: "How AI could help people who talk problems through and people who model them work together. Written with Jacob Taylor, 2026.", url: "https://www.brookings.edu/articles/ai-is-changing-the-physics-of-collective-intelligence-how-do-we-respond/" },
    ],
    sources: [["Michigan Ross, National Academy election", "https://michiganross.umich.edu/news/professor-scott-page-elected-national-academy-sciences"], ["Michigan Ross faculty page", PEOPLE + "scott-page"], ["Coursera", "https://www.coursera.org/learn/model-thinking"], ["Brookings", "https://www.brookings.edu/people/scott-e-page/"], ["UM-Dearborn", "https://umdearborn.edu/news/why-diversity-secret-solving-complex-problems"], ["The Knowledge Project", "https://fs.blog/knowledge-project-podcast/scott-page/"]],
  },
  {
    id: "bernstein", name: "Richard H. Bernstein", ...PANEL, event: "Panelist",
    role: "Justice, Michigan Supreme Court",
    short: "Michigan’s first blind Supreme Court justice spoke at our panel about his advocacy for access at Michigan Stadium and his case involving Delta Air Lines.",
    lead: "Bernstein sued Detroit and his own university over disability access before Michigan voters made him a Supreme Court justice.",
    chapters: [
      { title: "Detroit buses", text: [
        "Bernstein has been blind since birth. At U-M he was president of the LSA student government, and after law school at Northwestern he led the public service division of his family’s firm in Farmington Hills.",
        "His first big case was about city buses. He told State Court Report that around 60 percent of Detroit’s fleet had broken wheelchair lifts. A 2005 settlement required the city to keep the lifts working so that disabled riders could use the system.",
      ] },
      { title: "Michigan Stadium", text: [
        "When U-M began a $226 million expansion of the stadium, it described the work as a repair. Bernstein sued on behalf of the Michigan Paralyzed Veterans of America. In the film Resilience Revealed, he says repairs don’t have to meet the full Americans with Disabilities Act standards. If U-M’s argument had worked, he says, shopping centers and hotels could have made it too.",
        "The Justice Department joined the lawsuit in November 2007 and the case ended in a consent decree the next March. It put most of the new accessible seats along the sidelines. In 2011 the university gave Bernstein its Neubacher Award for work on behalf of people with disabilities.",
      ] },
      { title: "Airport and Central Park", text: [
        "In 2008 he sued Northwest Airlines, soon to be part of Delta, and Detroit’s airport authority for five residents with disabilities. A 2011 agreement gave them three years to improve access at the curb, in the garages, in the terminals and on the shuttles.",
        "The next year a cyclist hit Bernstein from behind in Central Park. He spent ten weeks in the hospital with a shattered hip and pelvis, then sued New York City for safer park standards and asked for no money. He ran his 18th marathon in 2013.",
      ] },
      { title: "On the court", text: [
        "Bernstein won his seat in 2014 and spent his first months visiting state prisons to understand sentencing. He has an extra clerk and does his work by listening and speaking, an arrangement he says has made the whole court more open. Voters gave him a second term in 2022.",
        "The opinion he names as his favorite came out of the Flint water crisis. The question was whether residents could sue their own government. His lead opinion let the case go ahead.",
        "His advocacy also reaches abroad. A speech at the United Nations led to work in India, China and parts of Africa. He says he drafted the disability section of the Abraham Accords, working between Israel and the United Arab Emirates.",
      ] },
    ],
    atUblda: "Bernstein spoke about his fight for accessible seating at Michigan Stadium and his case involving Delta Air Lines. He also talked about what the courts can do for disability rights.",
    watch: { title: "Blind Justice, from PBS News Student Reporting Labs", url: "https://studentreportinglabs.org/limitless/2017/05/12/blind-justice/" },
    story: [
      "Michigan voters elected Bernstein in 2014 as the first blind justice on the state’s Supreme Court, then returned him in 2022 with about 2.1 million votes, the most of any candidate in that race.",
      "Before the bench, he was a lawyer who pushed for access to places people use every day. He represented the Michigan Paralyzed Veterans of America against his own alma mater. The 2008 agreement moved Michigan Stadium from 81 pairs of accessible seats, all in the end zones, toward more than 300. Another case brought changes to curbs, garages and shuttles at Detroit Metro Airport.",
      "On the court, he wrote the lead opinion that let Flint residents continue their lawsuit over the water crisis. He prepares by memorizing the cases before each conference with the other justices. He has also run more than 25 marathons and finished a full Ironman.",
    ],
    numbers: [["2.1M", "votes in the 2022 election"], ["81 to 300+", "pairs of accessible seats at Michigan Stadium under the 2008 agreement"], ["25+", "marathons, as of 2025"]],
    start: { label: "Read the State Court Report interview", why: "One conversation covers his cases, how he works as a blind justice and his advocacy around the world.", url: "https://statecourtreport.org/our-work/analysis-opinion/michigan-supreme-court-justice-richard-bernstein-discusses-disability" },
    work: [
      { kind: "Read", title: "Blind Justice", about: "Michigan Alum follows him from Markley Hall to the bench.", url: "https://alumni.umich.edu/michigan-alum/blind-justice/" },
      { kind: "Paper", title: "Mays v. Governor", about: "The Flint water decision, with his lead opinion.", url: "https://www.courts.michigan.gov/49d896/siteassets/case-documents/uploads/opinions/final/sct/157340_156_01.pdf" },
      { kind: "Read", title: "The Michigan Stadium agreement", about: "What U-M agreed to change, from the Justice Department.", url: "https://www.justice.gov/archive/opa/pr/2008/March/08_crt_186.html" },
      { kind: "Film", title: "Resilience Revealed", about: "Zach Damon’s documentary, in which he explains the stadium case.", url: "https://aadl.org/resiliencerevealed" },
      { kind: "Profile", title: "Michigan Manual biography", about: "The state’s official biography.", url: "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf" },
    ],
    sources: [["Michigan Manual", "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf"], ["Ballotpedia", "https://ballotpedia.org/Richard_Bernstein"], ["U.S. Department of Justice", "https://www.justice.gov/archive/opa/pr/2008/March/08_crt_186.html"], ["CBS News Detroit", "https://www.cbsnews.com/detroit/news/disabled-fliers-reach-agreement-gain-equal-access/"], ["State Court Report", "https://statecourtreport.org/our-work/analysis-opinion/michigan-supreme-court-justice-richard-bernstein-discusses-disability"], ["Michigan Alum", "https://alumni.umich.edu/michigan-alum/blind-justice/"], ["Ann Arbor District Library", "https://aadl.org/resiliencerevealed"]],
  },
  {
    id: "joshi", name: "Aparna Joshi", ...PANEL, event: "Panelist",
    role: "Professor of Business Administration, Michigan Ross",
    fullRole: "Raymond T. J. Perring Family Professor of Business Administration, Michigan Ross",
    short: "Joshi studies how differences between people become inequalities at work. She asked students to notice the unwritten social rules behind a manager’s idea of talent.",
    lead: "Joshi studies the unwritten rules that decide who gets ahead at work, from autistic professionals to women in the CEO’s office.",
    chapters: [
      { title: "Social dance", text: [
        "Plenty of jobs reward people for being easy to chat with, whether or not chatting is part of the job. Joshi and three co-authors studied what that means for autistic workers in a paper for Academy of Management Discoveries. Using interviews and survey data, they looked at the strategies people use to handle the social side of work and what those strategies cost them. The paper calls it a “social dance.”",
        "She has worked on the subject for about a decade with Tiffany Johnson James, now at Georgia Tech. Their 2016 paper asked how an autism diagnosis affects a person’s well-being at work. Another, from 2020, looked at the moment when someone discloses a stigmatized identity to others.",
      ] },
      { title: "CEO handovers", text: [
        "Fewer than 100 women became CEO of a Fortune 500 company between 1989 and 2009. Joshi and her co-authors Priyanka Dwivedi and Vilmos Misangyi studied each case and found three handovers that worked. Some CEOs prepared a woman for the job and left. Some stayed on the board as her partner. Others passed on a struggling company and kept mentoring her as she turned it around. The Academy of Management Journal gave the paper its 2025 Impact Award.",
        "The work still helps explain the news. When Dow named Karen Carter its first woman CEO in 2026, Joshi pointed to the years of succession planning and to the outgoing CEO’s decision to stay on as executive chair.",
      ] },
      { title: "Mumbai to Ann Arbor", text: [
        "Joshi studied political science in Mumbai and New Delhi before earning a doctorate at Rutgers in 2002. She taught at Illinois and Penn State and came to Ross in 2024. When she started out, none of her colleagues looked like her. She told Penn State’s business school podcast that this shaped the questions she chose.",
        "The National Science Foundation backed her research on diversity in multidisciplinary teams with a $281,835 grant in 2010. The Academy of Management elected her a fellow in 2019.",
      ] },
    ],
    atUblda: "Joshi talked with students about the unwritten rules managers use when they decide who has potential. She also discussed what interviews really measure and what is at stake in disclosing a disability.",
    watch: { title: "In the Crosshairs, a talk on bias against women leaders", url: "https://positiveorgs.bus.umich.edu/videos/in-the-crosshairs-a-stakeholder-first-framework-for-navigating-bias-and-preempting-backlash-against-women-leaders/" },
    story: [
      "Joshi studies who gets ahead at work and why, across gender, age, disability and other differences. Her research on autistic professionals looks at the social challenges they face and how they handle them. She argues that our idea of a good worker rewards networking and small talk, which can shut out people whose actual work is strong.",
      "A study she wrote with Priyanka Dwivedi and Vilmos Misangyi followed women who became CEO at the largest U.S. companies between 1989 and 2009. It found that the outgoing CEO, usually a man, can do a great deal to set a successor up well. It won the Academy of Management Journal’s 2025 Impact Award.",
      "At our panel she asked what a manager is really measuring in an interview and what is at stake when someone decides whether to disclose a disability.",
    ],
    numbers: [["2025", "Academy of Management Journal Impact Award"], ["23,000+", "citations, as listed on her CV"]],
    start: { label: "Read what workers with autism need", why: "A short article on her research and the closest to what we talk about.", url: "https://www.aom.org/news/charter-works-what-workers-with-autism-need-from-workplaces/" },
    work: [
      { kind: "Paper", title: "Gender-Inclusive Gatekeeping", about: "The award-winning study of women CEOs, free to read in full.", url: "https://sites.psu.edu/vilmos/files/2018/01/amj.2015.1238.1.full-xyoxip.pdf" },
      { kind: "Read", title: "How predecessors shape women CEOs’ success", about: "Penn State’s plain-language summary of the same study.", url: "https://www.psu.edu/news/research/story/smeal-research-success-female-ceos-influenced-male-predecessors" },
      { kind: "Profile", title: "aparnajoshi.net", about: "Her research themes and publications.", url: "https://www.aparnajoshi.net/" },
      { kind: "Profile", title: "Ross faculty page", about: "Current titles, awards and papers.", url: PEOPLE + "aparna-joshi" },
      { kind: "Talk", title: "Factors of Success", about: "Joshi explains her research on women CEOs on the Ross podcast Business and Society.", url: "https://michiganross.umich.edu/news/episode-402-factors-success-women-executive-leadership" },
      { kind: "Read", title: "Dow’s first woman CEO", about: "How her research reads a 2026 succession at a Michigan company.", url: "https://michiganross.umich.edu/news/aparna-joshi-discusses-dow-s-historic-move-naming-woman-ceo-how-it-follows-recipe-success" },
    ],
    sources: [["Academy of Management, autism at work", "https://www.aom.org/news/charter-works-what-workers-with-autism-need-from-workplaces/"], ["Academy of Management, 2025 awards", "https://www.aom.org/about-aom/awards-and-recognition/publication-awards/2025-publication-awards/"], ["CV", "https://www.bus.umich.edu/FacultyBios/CV/aparnajo.pdf"], ["Sanger Leadership Center", "https://sanger.umich.edu/news-aparna-award-8-19-25/"], ["Penn State", "https://www.psu.edu/news/research/story/smeal-research-success-female-ceos-influenced-male-predecessors"], ["Penn State Smeal Magazine", "https://magazine.smeal.psu.edu/the-leadership-trajectory-of-women/"]],
  },
  {
    id: "damon", name: "Zach Damon", ...PANEL, event: "Panelist",
    role: "Filmmaker and disability rights advocate",
    fullRole: "Filmmaker, broadcaster and founder of Ann Arbor Tonight",
    short: "Damon directed Resilience Revealed, a documentary about Ann Arbor’s disability rights movement, and helped bring our December panel together.",
    lead: "Damon makes films and television that put Ann Arbor’s disability community on screen and its history on the record.",
    chapters: [
      { title: "Early start", text: [
        "A photographer at the Ann Arbor Art Fair once asked Damon’s mother if he could take her son’s picture. That led to a role as a March of Dimes ambassador, and by six Damon was speaking in public. He was born with cerebral palsy and grew up in Ann Arbor.",
        "At Pioneer High School he wrestled, became an Eagle Scout and started a monthly show on the city’s community television channel. He also spoke to Congress in those years, while serving on a youth committee of the National Council on Disability.",
      ] },
      { title: "Ann Arbor Tonight", text: [
        "Damon wanted a talk show from the time he watched Johnny Carson and Jay Leno in high school. He launched one in 2012. Volunteers have helped put it on, with a live band and 15 to 20 people in the studio audience. When the pandemic shut the studio, he moved the show into his apartment. It’s now a nonprofit that trains people of all abilities in media production.",
        "In 2015 he began hosting a second program, Ann Arbor Inclusive, made with the city’s disability commission. He has also chaired that commission. Concentrate reported in 2025 that he had held the post for nearly ten years.",
      ] },
      { title: "Resilience Revealed", text: [
        "The Ann Arbor District Library commissioned the film for the city’s bicentennial. The subject outgrew the project, and the library’s archives manager says Damon put in hundreds of hours of research.",
        "The film moves from the disability commission the city set up in 1969 to the 1973 rule that made curb cuts mandatory across Michigan, then to the lawsuit over Michigan Stadium. In the first folder he opened at the Bentley, Damon found a poem written by Miss Wheelchair Michigan in 1988. It made him tear up and he put it in the film, which premiered at the library in July 2025. The Accolade Global Film Competition gave it an Award of Merit.",
      ] },
      { title: "Other work", text: [
        "Damon runs his own production company and does voice work for iHeartMedia. He handles media relations for AstroAccess, which works to open spaceflight to disabled astronauts. He was also the announcer at the first home game of U-M’s wheelchair basketball team.",
      ] },
    ],
    atUblda: "Damon told the story of Ann Arbor’s disability rights movement through the people who led it. He also put us in touch with Justice Bernstein, which helped make the evening possible.",
    watch: { title: "Resilience Revealed: Ann Arbor’s Disability Legacy", url: "https://aadl.org/resiliencerevealed" },
    // The library streams the film itself. Its captions are part of the picture.
    film: {
      title: "Resilience Revealed",
      text: "Damon’s 24-minute film about 70 years of disability rights work in Ann Arbor. It has captions.",
      video: "https://media.aadl.com/media/resilience_revealed-streaming.mp4",
      poster: "/film/resilience-revealed.webp",
    },
    story: [
      "Damon directed Resilience Revealed, a 24-minute documentary on 70 years of disability rights work in Ann Arbor. He built it from the archives of the Ann Arbor District Library and U-M’s Bentley Historical Library, and from interviews with people including Justice Bernstein and Mayor Christopher Taylor. It won an Award of Merit from the Accolade Global Film Competition.",
      "He also created Ann Arbor Tonight, a late-night style show about local people. It’s now a nonprofit that teaches media production to people of all abilities. At City Hall, he is vice chair of the Commission on Disability Issues.",
      "Damon helped make our December panel happen by introducing UBLDA to Justice Bernstein.",
    ],
    numbers: [["70 years", "of local advocacy in one film"], ["24 min", "to watch it, free"], ["7", "Philo Media Awards for Ann Arbor Tonight, according to the show"]],
    start: { label: "Watch Resilience Revealed", why: "It’s free, and it tells the story of the city and campus we live in.", url: "https://aadl.org/resiliencerevealed" },
    work: [
      { kind: "Company", title: "Ann Arbor Tonight", about: "The community talk show and its media training.", url: "https://www.annarbortonight.com/about" },
      { kind: "Company", title: "Work with Ann Arbor Tonight", about: "Its services for organizations.", url: "https://www.annarbortonight.com/services" },
      { kind: "Read", title: "Making Resilience Revealed", about: "Why and how he made the film.", url: "https://pulp.aadl.org/node/644983" },
      { kind: "Film", title: "Nightmare", about: "A review of the short he directed for the 2025 Easterseals Disability Film Challenge.", url: "https://www.disabilitybelongs.org/2025/04/nightmare-review/" },
      { kind: "Read", title: "Meet Zach Damon", about: "His career in his own words, with how to book him to speak or host.", url: "https://voyagemichigan.com/interview/daily-inspiration-meet-zach-damon/" },
      { kind: "Read", title: "A film for anyone who wants hope", about: "Concentrate talks with him about his childhood, his advocacy and the documentary.", url: "https://concentratemedia.com/new-documentary-examines-ann-arbors-history-of-disability-rights-advocacy/" },
    ],
    sources: [["Ann Arbor District Library", "https://aadl.org/resiliencerevealed"], ["Pulp", "https://pulp.aadl.org/node/648172"], ["City of Ann Arbor", "https://www.a2gov.org/services/disability-resources/"], ["Voyage Michigan", "https://voyagemichigan.com/interview/daily-inspiration-meet-zach-damon/"], ["Concentrate", "https://concentratemedia.com/new-documentary-examines-ann-arbors-history-of-disability-rights-advocacy/"], ["Current", "https://www.ecurrent.com/film/ann-arbors-role-in-fighting-for-disability-rights-to-be-highlighted-with-the-july-27-aadl-premiere-of-resilience-revealed/"], ["Eastern Michigan University", "https://today.emich.edu/story/story/10270"], ["ClickOnDetroit", "https://www.clickondetroit.com/all-about-ann-arbor/2017/12/20/a-chat-with-zach-damon-of-ann-arbor-tonight"], ["CanvasRebel", "https://canvasrebel.com/meet-zach-damon/"], ["Ann Arbor Tonight", "https://www.annarbortonight.com/about"]],
  },
  {
    id: "wathore", name: "Rashi Wathore", ...PANEL, event: "Panelist",
    role: "MBA student, Michigan Ross · BLDA VP of Finance",
    short: "Wathore worked in audit and technology consulting before Ross, and gave students an MBA’s view of internships and disability at work.",
    lead: "Wathore spent several years in audit and IT consulting at PwC and is now a Ross MBA student recruiting for technology.",
    chapters: [
      { title: "PwC to Ross", text: [
        "Wathore spent the first years of her career on the East Coast. She moved to the Midwest for the full-time MBA and is in the Class of 2027, with a concentration in Design Thinking and Innovation. While she recruits for technology roles, she has also used her time at Ross to explore venture capital.",
        "As a Ross student ambassador, she takes questions from people weighing an MBA. They can write to her through the school’s site.",
      ] },
      { title: "Business Leaders for Diverse Abilities", text: [
        "Kris Lopes, MBA ’23, and a group of classmates started BLDA in 2022 after Lopes saw a need for education and support around disability at Ross. A year later it was named Ross Club of the Year.",
        "The club works with the career, admissions and program offices to reduce stigma and help employers see the strengths of students with disabilities. It also runs the RossAbilities Conference, whose keynote speakers have included Sara Minkara, who was U.S. Special Advisor on International Disability Rights in the Biden administration.",
      ] },
    ],
    atUblda: "Wathore spoke about internships and about disability at work from the point of view of an MBA student who had already spent years in consulting.",
    story: [
      "Wathore studied statistics and data analytics at Temple University, then worked in audit and technology consulting at PwC before coming to Ross for an MBA. At Ross, Wathore is active in Michigan Business Women and Business+Tech and serves as a student ambassador.",
      "Business Leaders for Diverse Abilities is the MBA club at Ross, and we are its undergraduate counterpart. Wathore, its VP of Finance, spoke on our panel and gave undergraduates a view of internships from a few years further on.",
    ],
    start: { label: "Ask about the Ross MBA", why: "Read about Wathore’s path on the Ross ambassador page and send a question.", url: "https://michiganross.umich.edu/ambassadors/rashi-wathore" },
    work: [
      { kind: "Talk", title: "RossAbilities Conference", about: "BLDA’s annual conference on disability inclusion at work.", url: "https://businessimpact.umich.edu/event/rossabilities-conference/" },
      { kind: "Read", title: "How BLDA started", about: "Ross admissions on the club’s founding and what it does for students.", url: "https://michiganross.umich.edu/graduate/full-time-mba/admissions/admissions-blog/2024/02/21/supporting-prospective-and-current" },
    ],
    sources: [["Michigan Ross student ambassadors", "https://michiganross.umich.edu/ambassadors/rashi-wathore"], ["Michigan Ross admissions blog", "https://michiganross.umich.edu/graduate/full-time-mba/admissions/admissions-blog/2024/02/21/supporting-prospective-and-current"], ["Business+Impact at Michigan Ross", "https://businessimpact.umich.edu/event/rossabilities-conference/"], ["BLDA", "https://mbablda.org/team"]],
  },
  {
    id: "lewis", name: "Lloyd Lewis", date: "Apr 16, 2026", event: "Fireside chat", topic: "Employment at Arc Thrift Stores",
    role: "President and CEO, Arc Thrift Stores",
    short: "Lewis spoke to our members by video from Colorado about employing people with intellectual and developmental disabilities in retail.",
    lead: "Lewis runs a thrift store chain that employs hundreds of people with intellectual and developmental disabilities and funds advocates who work on their behalf.",
    chapters: [
      { title: "Finance to thrift", text: [
        "Lewis spent the first part of his career in finance, at Smith Barney, IBM and a tech startup later sold to Micron. His son Kennedy, who has Down syndrome, was born in 2003. Soon afterward Lewis met the scientist Linda Crnic and the two campaigned across the country for more research on the condition. The institute that carries her name was founded at the University of Colorado in 2008.",
        "A friend from IBM encouraged him to take a job at Arc Thrift. He joined in 2005 and became CEO within months, as sales were falling and the stores were burning cash.",
      ] },
      { title: "Turnaround", text: [
        "Lewis had never worked in a nonprofit. He brought Arc’s experienced managers into one room and asked them for solutions, telling Chicago Booth later that he knew the least of anyone there. They went back to basics and earnings recovered.",
        "His own site describes a $32 million retail chain that grew past $120 million. The company started with one store on South Broadway in June 1968 and had 17 when Lewis took over. It now reports 40 locations and $188 million given to Arc chapters since 2005. In fiscal 2026 it opened its first in Texas, in San Antonio.",
      ] },
      { title: "Pandemic pay", text: [
        "Arc had about 1,900 employees when its stores closed in March 2020. According to the company, it furloughed around 700 people, Lewis cut his own pay by half and salaried staff took a 25 percent cut. Employees with disabilities, whom Arc calls Ambassadors, stayed home and kept their full pay. The company says it had restored everyone’s wages by that October.",
      ] },
      { title: "Work and learning", text: [
        "Lewis told Booth that people with intellectual and developmental disabilities have almost no turnover at Arc and that morale and revenue rise when they join a team. He makes the argument at length in Why Not Them?, published in 2018.",
        "Arc reports $68 million spent on employing people with disabilities since 2005. Its volunteers teach the monthly Arc University classes, which have awarded 2,334 degrees so far.",
      ] },
    ],
    atUblda: "Lewis explained how Arc employs hundreds of people with intellectual and developmental disabilities and how selling donated goods pays for disability advocacy. The conversation turned to Arc University and whether an online version could reach people across the country and cover its costs. That question became the first UBLDA Consulting project, with seven analysts in fall 2026.",
    watch: { title: "Visible: The Story of Arc", url: "https://www.youtube.com/watch?v=eCq8Tlh8Rz8" },
    story: [
      "When Lewis took over in 2005, Arc Thrift had 17 struggling stores. He turned the company around within a year. Arc now reports 40 locations in Colorado, New Mexico and Texas, $156 million in annual revenue and $188 million given since 2005 to the Arc chapters that advocate for people with intellectual and developmental disabilities.",
      "Over the same years the company hired many more people with intellectual and developmental disabilities. His own site puts the number of those employees at 10 when he started. By 2023 it was more than 450. Arc University, the company’s education program, offers them classes from finance to photography.",
      "Lewis has said that his son Kennedy, who has Down syndrome, led him to this work. The University of Chicago’s Booth School gave him its Distinguished Alumni Award in 2024. After he spoke with us, UBLDA Consulting took on a project for Arc University.",
    ],
    numbers: [["17 to 40", "locations since 2005, per Arc"], ["$188M", "given to Arc chapters since 2005, per Arc"], ["450+", "employees with intellectual and developmental disabilities, as of 2023"]],
    start: { label: "Read Chicago Booth’s story", why: "A profile of how he turned a struggling thrift chain around.", url: "https://www.chicagobooth.edu/magazine/distinguished-alumni-awards-2024" },
    work: [
      { kind: "Book", title: "Why Not Them?", about: "His case for hiring people with intellectual and developmental disabilities, drawn from his family and from Arc.", url: "https://lloydlewis.net/" },
      { kind: "Company", title: "Arc Thrift Stores", about: "Shop, donate or see how the stores fund advocacy.", url: "https://arcthrift.com/about" },
      { kind: "Talk", title: "Book Lloyd Lewis to speak", about: "Keynotes and media on his own site.", url: "https://lloydlewis.net/" },
      { kind: "Film", title: "Visible: The Story of Arc", about: "A documentary about Arc and the people who work there.", url: "https://www.youtube.com/watch?v=eCq8Tlh8Rz8" },
      { kind: "Talk", title: "Get Thrifty", about: "Arc’s podcast.", url: "https://arcthrift.com/podcast" },
      { kind: "Read", title: "Hidden crisis of disability rights", about: "His 2024 column in ColoradoBiz.", url: "https://coloradobiz.com/lloyd-lewis-sees-an-hidden-crisis-of-disability-rights/" },
    ],
    sources: [["Arc Thrift Stores 2026 annual report", ARC_REPORT], ["Arc leadership brochure", "https://arcthrift.com/web/images/ARC-Leadership-Brochure.pdf"], ["Colorado Politics", "https://www.coloradopolitics.com/2023/03/28/ceo-wins-two-major-board-appointments-nonprofit-register-9640712a-ce2a-11ed-aca0-132da05e301a/"], ["lloydlewis.net", "https://lloydlewis.net/aboutlloyd/"], ["Chicago Booth", "https://www.chicagobooth.edu/alumni/distinguished-alumni-award/honorees/lloyd-lewis"], ["Chicago Booth Magazine", "https://www.chicagobooth.edu/magazine/distinguished-alumni-awards-2024"]],
  },
  {
    id: "parker", name: "Andrew Parker", date: "Mar 11, 2026", event: "Fireside chat", topic: "Building Nestidd",
    role: "Co-founder and CEO, Nestidd",
    short: "Parker joined our first fireside chat by video to talk about turning a housing shortage into a real estate company.",
    lead: "Parker co-founded a company that buys houses, fits them out and leases them to agencies supporting people with disabilities.",
    chapters: [
      { title: "From law to housing", text: [
        "Parker grew up near Valley Forge, Pennsylvania, and graduated from Ross in 2011. He later worked at the law firm Kirkland & Ellis and the affordable housing developer Evergreen Real Estate. He and Tad Ritter, a friend from U-M, pooled their savings with money from friends and family and bought a small apartment building in Chicago.",
        "They tried other ideas before disability housing. Student housing was one and warehouses in Phoenix were another. Then they met a care agency with a long waiting list that wasn’t set up to buy more houses.",
      ] },
      { title: "House and lease", text: [
        "Nestidd signs the lease when it buys the house, so each property has a tenant from the first day. Terms usually run five years or longer. The agency runs the care, which Medicaid funds, while Nestidd looks after the building.",
        "Most of the homes have three to six bedrooms and look like the others on the street. Some get wheelchair ramps or roll-in showers. In 2020 the Philadelphia Inquirer described a house in Drexel Hill where three women could no longer climb the stairs. Their agency turned to Nestidd for one that would suit them.",
      ] },
      { title: "Growth", text: [
        "The first four houses went to an agency serving adults who are blind or deaf-blind and have intellectual disabilities. By February 2020 Nestidd owned 65 homes in seven states. In 2024 Parker told Freddie Mac the count was about 750 in 31 states. He said every agency had started with a single house and every one had come back.",
        "Nestidd raised $100 million in equity in 2022 and now reports more than 900 properties. A joint venture announced in 2025 is aiming for 2,000 homes within a couple of years. The founders also set up a nonprofit, Plantidd, that builds backyard gardens at group homes, including many Nestidd doesn’t own.",
      ] },
    ],
    atUblda: "Parker told students how he saw that the housing on offer to people with disabilities was often poor or did not exist. The talk was about turning that problem into a company.",
    watch: { title: "Accessible Housing Matters, a podcast interview", url: "https://ahmpod.libsyn.com/nestidd-a-real-estate-business-model-for-providing-accessible-rental-housing" },
    story: [
      "Nestidd buys and renovates houses, then leases them to agencies that care for people with intellectual and developmental disabilities. Parker started it in 2017 with fellow U-M graduate Tad Ritter and four homes in Philadelphia. An investor had told them to pick a niche, so they spent close to a year learning how disability housing works before buying.",
      "Nestidd now reports more than 900 properties in over 30 states. It raised $100 million in new equity in 2022 and refinanced nearly 200 homes through Freddie Mac in 2024. An early fund was named Hill Oxford, after the Ann Arbor corner where the founders lived as students.",
      "Parker earned a BBA at Ross and a law degree at the University of Chicago, then worked in law and affordable housing. Parker joined our first fireside chat by video.",
    ],
    numbers: [["900+", "properties, per Nestidd"], ["30+", "states, per Nestidd"], ["$100M", "equity raised in 2022"]],
    start: { label: "Read the Freddie Mac conversation", why: "Parker tells the whole story, from four homes to hundreds. It reads like a case study.", url: "https://mf.freddiemac.com/docs/MFPodcast_Nestidd_Transcript.pdf" },
    work: [
      { kind: "Company", title: "Nestidd", about: "For care agencies, families and partners.", url: "https://nestidd.com/" },
      { kind: "Company", title: "Find a home", about: "Where a care agency can ask Nestidd for a house.", url: "https://nestidd.com/find-a-home/" },
      { kind: "Read", title: "The Ross alumni story", about: "How two U-M graduates built the company.", url: "https://michiganross.umich.edu/news/ross-alum-acquires-20-million-fund-purchase-homes-individuals-intellectual-and-developmental" },
      { kind: "Talk", title: "Affordable housing podcast", about: "A 2022 episode on the business model.", url: "https://ahmpod.libsyn.com/nestidd-a-real-estate-business-model-for-providing-accessible-rental-housing" },
      { kind: "Read", title: "Where healthcare meets housing", about: "Property Chronicle on the model, 2025.", url: "https://www.propertychronicle.com/where-healthcare-meets-housing/" },
      { kind: "Read", title: "Philadelphia Inquirer profile", about: "How the model works for the agencies that use it, from 2020.", url: "https://www.inquirer.com/business/health/nestidd-andrew-parker-group-home-intellectually-disabled-20200217.html" },
    ],
    sources: [["Nestidd", "https://nestidd.com/about-us/"], ["Freddie Mac Multifamily", "https://mf.freddiemac.com/docs/MFPodcast_Nestidd_Transcript.pdf"], ["Michigan Ross", "https://michiganross.umich.edu/news/ross-alum-acquires-20-million-fund-purchase-homes-individuals-intellectual-and-developmental"], ["Nestidd, 2022 equity", "https://nestidd.com/news/dividend-magazine-nestidd-is-leading-with-purpose-during-pandemic-copy/"], ["Nestidd, Freddie Mac refinancing", "https://nestidd.com/news/expanding-our-reach-rental-homes-for-people-with-i-dd/"], ["Nestidd, Andrew Parker", "https://nestidd.com/team-member/andrew-parker/"], ["Philadelphia Inquirer", "https://www.inquirer.com/business/health/nestidd-andrew-parker-group-home-intellectually-disabled-20200217.html"], ["Property Chronicle", "https://www.propertychronicle.com/where-healthcare-meets-housing/"]],
  },
];
