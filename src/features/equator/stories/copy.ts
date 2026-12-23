export type Option = {
  label: string; figure?: string; text?: string; source?: { label: string; url: string };
  /** What the model shows for this option, when it has no text of its own. */
  picture?: string;
  /** Stands for anything that isn't listed, so its button has a dashed edge. */
  open?: boolean;
};
export type Beat = {
  key: string;
  /** Short label on the timeline, and the date line above the heading. */
  stop: string; when?: string;
  title: string;
  /** Opens the part in larger type. `more` follows it. */
  line: string;
  more?: string[];
  ground: "navy" | "mint" | "sea" | "honey" | "sand" | "pine" | "paper";
  /** What the model shows, for people who can't see it. */
  picture: string;
  link?: { label: string; url: string };
  choices?: { label: string; play?: boolean; options: Option[] };
};

export const stories: Record<string, Beat[]> = {
  bernstein: [
    {
      key: "law", ground: "sand", stop: "Law school",
      title: "No LSAT for Bernstein",
      line: "Richard Bernstein, blind since birth, refused to take the LSAT. Most law schools would not consider him without a score.",
      more: [
        "He argued that the test was visually biased because it relies so heavily on drawing diagrams. Northwestern was one of a handful of schools that considered him.",
        "In his third year he wrote a paper on the test and blind applicants.",
      ],
      picture: "A student with a long white cane walks up the path to a law school, where the door opens and light spills down the steps. A giant LSAT sheet full of diagrams stands on the lawn behind them.",
    },
    {
      key: "buses", ground: "sea", stop: "2005", when: "2005",
      title: "Broken lifts on city buses",
      line: "Bernstein told State Court Report that about 60 percent of Detroit’s bus fleet had broken lifts. He calls it his first big case.",
      more: [
        "Wheelchair users sued the city in 2004. Bernstein represented riders and the Justice Department joined.",
        "The 2005 settlement required a daily check of every lift. If no bus with a working lift came within 30 minutes, riders got another ride.",
        "On the podcast All About Change, Bernstein says it began at a meeting for people with disabilities where almost nobody came. The buses had no working lifts, so people couldn’t get there.",
      ],
      picture: "A city bus pulls up downtown and its lift raises a rider in a wheelchair to the lit door. Windows come on all along the street.",
    },
    {
      key: "stadium", ground: "mint", stop: "2007", when: "2007 and 2008",
      title: "Suing the Big House",
      line: "Every pair of accessible seats at Michigan Stadium was in an end zone. Bernstein sued U-M, his own university, in 2007.",
      more: [
        "He sued for the Michigan Paralyzed Veterans of America during a $226 million expansion. U-M said the stadium was exempt from the Americans with Disabilities Act because it was built before 1990, the Michigan Daily reported.",
        "The Justice Department joined. The case settled in 2008 and U-M denied breaking the law. After the first season U-M said nearly all the wheelchair-accessible seats had sold.",
      ],
      picture: "Michigan Stadium from the air, with a full crowd and a marching band. Gold markers, one per pair of accessible seats, spread from the end zones to the sidelines while a scoreboard with a wheelchair symbol counts the pairs.",
      choices: { label: "Accessible seats at Michigan Stadium", play: true, options: [
        { label: "Before", figure: "81 pairs", text: "The Justice Department counted 81 pairs, all in the end zones." },
        { label: "2008 season", figure: "177 pairs", text: "The settlement called for these, including about 96 along the east side." },
        { label: "2010 season", figure: "329 pairs", text: "The settlement called for at least this many, including about 224 on the sidelines." },
      ] },
    },
    {
      key: "airport", ground: "honey", stop: "2008", when: "2008 to 2011",
      title: "From the curb to the gate",
      line: "Bernstein took on Northwest Airlines and the Wayne County Airport Authority for five travelers with disabilities.",
      more: [
        "Delta bought Northwest while the case was open. In 2011 Delta and the airport settled, covering the curb, garages, terminals and shuttle buses at Detroit Metro.",
        "Bernstein told CBS Detroit that “through litigation you really do have social change.”",
        "One traveler in the case, Deborah Thomas, had found no signs showing where the airport’s wheelchairs were. Under the settlement Delta agreed to train staff in disability etiquette.",
      ],
      picture: "A traveler in a wheelchair rolls from a parking garage up the ramp of a shuttle bus, through the terminal and up to the door of a waiting plane. A gold stripe on the floor marks the way.",
    },
    {
      key: "park", ground: "mint", stop: "2012", when: "2012",
      title: "A crash in Central Park",
      line: "A cyclist hit Bernstein from behind and shattered his hip and pelvis. He ran his 18th marathon the next year.",
      more: [
        "He spent ten weeks in the hospital. From his bed he sued New York City over safety in the park and asked for no money.",
        "When he took up running with the Achilles club, its leader never mentioned a marathon and only told him, “let’s do it one mile at a time.”",
        "By 2025 State Court Report counted more than 25 marathons, along with a full Ironman.",
      ],
      picture: "A runner and a guide, joined by a tether, circle a lake in a city park. A gold light comes on at each of 25 posts, one for each marathon.",
    },
    {
      key: "court", ground: "navy", stop: "2014", when: "2014",
      title: "A seat on the Supreme Court",
      line: "Elected in 2014, Bernstein became the first blind justice on the Michigan Supreme Court. He can’t look back at notes in conference.",
      more: [
        "Michigan Alum reports that an assistant reads documents aloud and he comes close to memorizing them. Voters returned him in 2022 with about 2.1 million votes.",
        "In 2020 he wrote the lead opinion in Mays v. Governor, which let Flint residents’ case over the water crisis continue.",
      ],
      picture: "Seven justices sit in tall chairs behind a curved bench while someone speaks from a lectern. A long white cane leans on the one gold chair, a reader beside it reads aloud and lamps come on along the hall.",
    },
  ],
  page: [
    {
      key: "camp", ground: "mint", stop: "1981",
      title: "Counting trees at camp",
      line: "To hire tree cutters, count who fells the most. For complex problems, Scott Page says “you want people getting it wrong in different ways.”",
      more: [
        "Page, from Yankee Springs, Michigan, came to U-M in 1981 and took a mathematics degree.",
        "In talks he starts with an 1820s logging camp in northern Michigan. A complex problem is different because nobody gets it all right.",
        "The differences have to be relevant, Page says. For a hard physics problem you wouldn’t “bring Tony Hawk in to CERN.”",
      ],
      picture: "Seven pines fall one at a time in front of a log cabin. Each one adds a mark under its cutter’s cap on a board, and the red cap’s column ends up longest.",
    },
    {
      key: "team", ground: "navy", stop: "2004", when: "2004",
      title: "Best players, stuck together",
      line: "In a computer model, a team of the best problem solvers got stuck. A team picked at random usually did better.",
      more: [
        "Page published the model in PNAS with the economist Lu Hong. Each solver has a different method for climbing toward the best answer on a ring of random values.",
        "The best individuals got stuck in the same places.",
        "The gap was small. With ten solvers the random team averaged 94.5 and the best team 92.6. With twenty on each team the gap halved.",
      ],
      picture: "Ten climbers with the same gold jackets and the same short ladders are stuck on a lower top. Ten people with different gear lay a plank over a gap, and one of them carries a lantern to the summit.",
    },
    {
      key: "printer", ground: "honey", stop: "Forecasts",
      title: "An ugly printer",
      line: "A company’s model forecast sales of, say, 400,000 printers. A crowd said 200,000 because the printer was ugly.",
      more: [
        "Page told this story on The Knowledge Project podcast. Asked why, the crowd’s first answer was “butt-ugly.” The statistical model had no variable for that.",
      ],
      picture: "A boxy beige and green office printer sits on a table in a showroom, near a rising chart and eight cartons marked 400,000. When the crowd is asked, people hold up thumbs-down cards and four cartons marked 200,000 roll in.",
      choices: { label: "Ask for a forecast", options: [
        { label: "Ask the model", figure: "400,000", text: "The company’s statistical model forecasts sales of 400,000 printers." },
        { label: "Ask the crowd", figure: "200,000", text: "The crowd says 200,000 because the printer is ugly." },
      ] },
    },
    {
      key: "netflix", ground: "pine", stop: "2009", when: "2006 to 2009",
      title: "Netflix’s million dollar contest",
      line: "Netflix offered $1 million to whoever could predict movie ratings 10 percent better. One team only got there by joining with two rivals.",
      more: [
        "Page tells the story in The Diversity Bonus. Team BellKor’s fifty models combined were 8.43 percent better than Netflix’s system. BellKor merged with Big Chaos, an Austrian team that “knew better ways to combine them.”",
        "A Canadian team, Pragmatic Theory, came next. Together they reached 10.06 percent. Over thirty other teams had joined as the Ensemble and tied that score. BellKor’s side turned in its code about 20 minutes earlier and won.",
      ],
      picture: "On a cinema screen, a bar has to reach a flag marked 10 percent. One team falls short even with fifty models running, then three teams push their desks together, pass the flag and hold up a $1,000,000 check.",
      choices: { label: "Better than Netflix’s own system", play: true, options: [
        { label: "One model", figure: "6.58%", text: "Team BellKor’s best single model." },
        { label: "Fifty models", figure: "8.43%", text: "BellKor’s fifty models combined." },
        { label: "Three teams", figure: "10.06%", text: "BellKor, Big Chaos and Pragmatic Theory working together." },
      ] },
    },
    {
      key: "class", ground: "sea", stop: "2012", when: "2012 to now",
      title: "One problem, several models",
      line: "More than 214,000 people have signed up for Page’s online course on thinking through problems with several models.",
      more: [
        "Model Thinking opened on Coursera in February 2012. It teaches people to run one problem through several models, since each leaves something out.",
        "His book The Model Thinker followed in 2018. In 2025 Page was elected to the National Academy of Sciences.",
      ],
      picture: "Scott Page shows a full lecture hall the same traffic jam as a map, a chart and a network. The hall has 214 students, one for every thousand who signed up.",
    },
  ],
  joshi: [
    {
      key: "route", ground: "mint", stop: "1993", when: "1993 to 2024",
      title: "Mumbai to Ann Arbor",
      line: "Starting out, Aparna Joshi had no colleagues who looked like her, which she says “has definitely informed my journey in my research.”",
      more: [
        "Joshi studied political science in Mumbai and New Delhi, earned a doctorate at Rutgers in 2002 and taught at Illinois and Penn State.",
        "She came to Ross in 2024 and was named Raymond T. J. Perring Family Professor in September 2026.",
      ],
      picture: "Aparna Joshi turns a big globe by hand in a study full of books and moving boxes. A red thread runs from Mumbai and New Delhi to New Jersey, Illinois, Pennsylvania and Ann Arbor, and each stop has a small building. A plane crosses the ocean with it.",
    },
    {
      key: "raters", ground: "honey", stop: "2014", when: "2014",
      title: "Who is doing the rating?",
      line: "When scientists and engineers judged expertise, who did the rating mattered more than the rated person’s gender or education.",
      more: [
        "The 2014 study covered more than 500 scientists and engineers in over 60 teams at a large public university. Team members rated each other’s expertise.",
        "Teams that mixed men and women did more when they had a higher share of highly educated women, more so in fields with more women on the faculty.",
      ],
      picture: "A scientist works at a lab bench while five colleagues score the same person’s expertise. One after another they turn their cards round, and no two have the same number of stars.",
    },
    {
      key: "disclose", ground: "sea", stop: "2016", when: "2016",
      title: "Telling people at work",
      line: "Joshi and Tiffany Johnson James studied what happened after autistic people told others at work. It differed by when in life someone was diagnosed.",
      more: [
        "They interviewed 30 autistic adults and surveyed 210 autistic workers. People diagnosed later reported more discrimination and lower self-esteem at work after disclosing than people diagnosed earlier.",
        "People diagnosed earlier felt somewhat more anxious after telling colleagues. They were also more comfortable in jobs with more autism support. People diagnosed later preferred less support.",
      ],
      picture: "Two rooms stand side by side, and the chosen one lights up. In the clinic a child draws while a parent and a doctor talk, and in the office an adult tells a manager, who leans back with folded arms.",
      choices: { label: "When someone was diagnosed", options: [
        { label: "Earlier in life", text: "Felt somewhat more anxious after telling colleagues and were more comfortable in jobs with more autism support." },
        { label: "Later in life", text: "Reported more discrimination and lower self-esteem at work after disclosing. Preferred less autism support." },
      ] },
    },
    {
      key: "ceo", ground: "sand", stop: "2018", when: "2018",
      title: "When a woman takes over",
      line: "Between 1989 and 2009 a woman took over as CEO at a large U.S. company 98 times. Three kinds of handover stood out.",
      more: [
        "Joshi studied 84 of them with Priyanka Dwivedi and Vilmos Misangyi.",
        "Their paper won the Academy of Management Journal’s 2025 Impact Award.",
        "A handover counted as a success when the company’s return on assets over three years reached the top quarter of its industry.",
      ],
      picture: "In a boardroom with a chart on the wall screen, the outgoing CEO hands over a key and leaves, goes over a plan with the new CEO at one table or holds the ladder while she mends a leaking pipe.",
      choices: { label: "Handovers that worked", options: [
        { label: "Hand over", figure: "12 cases", text: "A long-serving CEO prepares her inside a company doing well, then leaves." },
        { label: "Partner", figure: "7 cases", text: "The outgoing CEO stays on the board and works alongside her." },
        { label: "Turn around", figure: "5 cases", text: "She takes over a struggling company with the last CEO as mentor and board chair." },
      ] },
    },
    {
      key: "dance", ground: "navy", stop: "2025", when: "2025",
      title: "Work has a social side",
      line: "A study of autistic employees describes three ways of handling the social side of work. Each has a cost.",
      more: [
        "Joshi and three co-authors, with Tiffany Johnson James listed first, wrote “The Social Dance.”",
        "It draws on surveys of hundreds of autistic employees and interviews with several dozen autistic employees and coworkers. Asking for what helps went with the best work outcomes, but the researchers found no one best way for everyone.",
      ],
      picture: "In one office the same person works alone by the window, copies colleagues at lunch with a notebook at hand or tells a manager what helps. Then the lamp gets softer, a quiet room opens and a colleague writes down the plan.",
      choices: { label: "Three strategies in the study", options: [
        { label: "Lone ranger", text: "Relies on precise, independent work instead of adapting and may end up isolated." },
        { label: "Expatriate", text: "Learns the office like a foreign culture and copies its customs, with constant anxiety." },
        { label: "Functionalist", text: "Tells the employer and asks for what helps, like a quiet room, risking labels." },
      ] },
    },
  ],
  damon: [
    {
      key: "fair", ground: "honey", stop: "Childhood",
      title: "A photo at the Art Fair",
      line: "A photo at the Ann Arbor Art Fair led to a March of Dimes role for young Zach Damon. He gave his first speech at six.",
      more: [
        "Damon was born with cerebral palsy and raised in Ann Arbor. He traveled the state giving speeches.",
        "At Pioneer High he wrestled for four years, became an Eagle Scout and hosted a monthly show on community television. He still compares a film crew to a Scout troop.",
      ],
      picture: "A small boy on forearm crutches speaks into a low microphone at an art fair with striped tents, and people sit and listen. A photographer’s flash goes off and the photo turns up on a March of Dimes poster.",
    },
    {
      key: "show", ground: "navy", stop: "2016", when: "2016",
      title: "His own late night show",
      line: "During the pilot of Damon’s talk show, a guest jumped on the desk and it collapsed.",
      more: [
        "Damon had wanted a talk show since high school, when he watched Johnny Carson and Jay Leno. Volunteers taped the Ann Arbor Tonight pilot in 2016 with a live band and 15 to 20 people watching.",
        "He later hosted from his apartment during the pandemic. The show is now a nonprofit.",
        "Damon told CanvasRebel the biggest obstacle was “fear of asking for help and fear of not having all the answers.”",
      ],
      picture: "Curtains open on a talk show set with a band, a lit skyline and a small audience. The host’s forearm crutches lean by the desk. A guest leaps from the armchair onto the desk, it splits in two and everyone laughs and claps.",
    },
    {
      key: "space", ground: "sea", stop: "2023", when: "2023",
      title: "Raising money for zero gravity",
      line: "Damon volunteered to raise money for zero-gravity flights. He hoped for a seat on one himself.",
      more: [
        "AstroAccess works to open spaceflight to people with disabilities. In 2023 Damon served as its volunteer deputy director of development.",
      ],
      picture: "A picture of the flight Damon hoped for. A person turns slowly in a round cabin as gravity fades, with one forearm crutch on an arm and the other on a cord. Two others float nearby and the sun rises behind the Earth.",
    },
    {
      key: "thriller", ground: "pine", stop: "Thriller", when: "2025",
      title: "A knock at the door",
      line: "Damon directed Nightmare, a five-minute thriller written and produced by Tameka Citchen Spruce. It has a menacing knock at the door.",
      more: [
        "The film was made for the Easterseals Disability Film Challenge, a yearly five-day competition with a set theme. The 2025 theme was thriller and films run three to five minutes.",
        "Nightmare draws on the Irish folklore of the Púca, a shapeshifting trickster.",
      ],
      picture: "Three knocks shake a door in a dark hall while a small crew films. It swings open on a gold light and the dark shape outside turns from a hare into a goat and then a horse.",
    },
    {
      key: "reel", ground: "mint", stop: "Film reel", when: "1945 to 2025",
      title: "History on the reel",
      line: "Damon’s film Resilience Revealed covers decades of local disability history, from curb cuts to wheelchair basketball.",
      more: [
        "The Ann Arbor District Library commissioned it for the city’s bicentennial. The first folder Damon opened at the Bentley Historical Library held “What is Right,” a poem by Pamela Melton, Miss Wheelchair Michigan 1988. It made him tear up.",
        "Many people turned down interviews. Damon answered by explaining why each person in particular was being asked.",
        "He is now vice chair of the city’s Commission on Disability Issues.",
      ],
      picture: "A film reel turns to show six small scenes, one for each year. A strip of film arches over them with the six years in order.",
      link: { label: "Watch the film at the library", url: "https://aadl.org/resiliencerevealed" },
      choices: { label: "Moments in the film", options: [
        { label: "1945", text: "Kalamazoo tries curb cuts for veterans returning from war." },
        { label: "1969", text: "Ann Arbor’s mayor and council set up a disability commission." },
        { label: "1973", text: "Curb cuts become mandatory across Michigan." },
        { label: "1976", text: "Michigan passes a disability civil rights act." },
        { label: "1990", text: "The Americans with Disabilities Act becomes law." },
        { label: "2025", text: "U-M’s wheelchair basketball team plays its first home game at Crisler Center." },
      ] },
    },
  ],
  wathore: [
    {
      key: "path", ground: "sea", stop: "Before Ross",
      title: "From audits to an MBA",
      line: "Rashi Wathore started out in audit and IT consulting at PwC, then moved to the Midwest for an MBA.",
      more: [
        "Wathore studied statistics and data analytics at Temple University. The PwC job was on the East Coast. The MBA brought Wathore to Michigan Ross.",
      ],
      picture: "Wathore leaps from a brick hall and bell tower at Temple to a tall PwC tower and on to a small Michigan Ross building. On the street below, people wait at a food truck and a bus stop.",
    },
    {
      key: "ross", ground: "sand", stop: "2027", when: "Class of 2027",
      title: "Design, tech and questions",
      line: "Wathore is recruiting for technology, is interested in venture capital and answers questions from people thinking about an MBA.",
      more: [
        "A full-time MBA student, Wathore is concentrating in Design Thinking and Innovation and belongs to Michigan Business Women and Business+Tech. The questions come with the role of student ambassador.",
      ],
      picture: "Students put notes on a classroom board under Design, Tech and Questions. Wathore adds one, then walks over to a visitor whose hand is up.",
    },
    {
      key: "blda", ground: "mint", stop: "BLDA", when: "2022 to 2026",
      title: "Finance for BLDA",
      line: "Wathore runs finance for Business Leaders for Diverse Abilities, the Ross MBA club. UBLDA is its undergraduate counterpart.",
      more: [
        "As VP of Finance, Wathore helps lead a club known as BLDA that started in 2022. It has since picked up a school award and begun running its own conference. It had 59 members in early 2024.",
      ],
      picture: "A club room fills up year by year. A sign-up table comes first, then an award, then a stage with a ramp. By 2026 Wathore is at the table and Sara Minkara, in a white hijab, speaks on the wall screen.",
      choices: { label: "BLDA so far", play: true, options: [
        { label: "2022", text: "Kris Lopes, MBA ’23, starts the club." },
        { label: "2023", text: "BLDA is named Michigan Ross Club of the Year." },
        { label: "2025", text: "The first RossAbilities Conference takes place at Ross in February." },
        { label: "2026", text: "Sara Minkara, former U.S. special advisor on international disability rights, keynotes online." },
      ] },
    },
    {
      key: "conference", ground: "navy", stop: "Conference", when: "February 2025",
      title: "A day built for access",
      line: "BLDA held its first RossAbilities Conference on February 7, 2025, before Wathore became VP. It was a full day at Ross that was also streamed online.",
      more: [
        "The event page also listed ramps, elevators and nursing rooms on request. It asked guests to skip strong fragrances.",
        "Anyone for whom the $10 price was a barrier was invited to get in touch.",
      ],
      picture: "Someone rolls up a ramp to join the speaker on stage. An interpreter signs under live captions, someone rests in a quiet room next door and someone at home watches on a laptop.",
      choices: { label: "Access at the conference", options: [
        { label: "Captions", text: "BLDA offered live captions." },
        { label: "Interpreters", text: "BLDA offered ASL interpreters." },
        { label: "Quiet space", text: "BLDA set aside a quiet space for anyone who needed a break." },
        { label: "Online", text: "The day was also streamed." },
      ] },
    },
  ],
  lewis: [
    {
      key: "suit", ground: "honey", stop: "2005", when: "2005",
      title: "A finance career changes course",
      line: "Lloyd Lewis became CEO of a thrift chain that was running short of cash. He later told Chicago Booth, “I knew the least.”",
      more: [
        "Lewis built a career at Smith Barney and IBM. His son Kennedy, who has Down syndrome, was born in 2003.",
        "Lewis joined Arc Thrift as CFO in 2005 and was CEO within months. He asked experienced managers for solutions and Arc turned around within a year.",
      ],
      picture: "In a thrift shop Lewis changes from a navy suit into a shop apron. He hangs his jacket with the secondhand clothes and a cashier shows him the till.",
    },
    {
      key: "shirt", ground: "sand", stop: "Donations",
      title: "Where a shirt goes",
      line: "One donated shirt can help pay for advocacy for people with intellectual and developmental disabilities.",
      picture: "Someone donates a gold shirt at the back door of a store and someone else buys it at the till. The buyer wears it to speak at a statehouse hearing while supporters listen.",
      choices: { label: "Follow the shirt", options: [
        { label: "Donate", text: "Someone drops it at a store or donation station, or a truck picks it up." },
        { label: "Sell", text: "It gets about five weeks on the floor, then unsold items are recycled or shipped abroad." },
        { label: "Fund", figure: "$188M", text: "Arc reports giving this much since 2005 to chapters that advocate for people with these disabilities." },
      ] },
    },
    {
      key: "stores", ground: "navy", stop: "Stores", when: "1968 to 2026",
      title: "From one store to 40",
      line: "By Arc’s count, it had about 10 employees with intellectual and developmental disabilities when Lewis arrived and 600 by February 2026.",
      more: [
        "Arc Thrift opened its first store on South Broadway in June 1968. It now reports 40 locations in Colorado, New Mexico and Texas and $156 million in revenue.",
        "On why Arc began hiring, Lewis told 303 Magazine “we needed to walk the talk and employ the people we serve.”",
      ],
      picture: "Small lit shops fill a map of Colorado as the years go by. Later a few open in New Mexico and Texas. The first shop is gold.",
      choices: { label: "Arc Thrift stores", play: true, options: [
        { label: "1968", figure: "1 store", text: "The first store opens on South Broadway." },
        { label: "2005", figure: "17 stores", text: "Lewis arrives." },
        { label: "2013", figure: "22 stores", text: "Lewis has been in charge for eight years." },
        { label: "2019", figure: "30 stores", text: "About 300 of 1,700 employees have intellectual and developmental disabilities." },
        { label: "2025", figure: "37 stores", text: "The 37th store is Arc’s first in New Mexico." },
        { label: "2026", figure: "40 stores", text: "The 40th store is Arc’s first in Texas." },
      ] },
    },
    {
      key: "pay", ground: "mint", stop: "2020", when: "2020",
      title: "Full pay at home",
      line: "When stores closed in 2020, employees with disabilities stayed home on full pay. Arc says Lewis halved his own.",
      more: [
        "All 31 stores closed that March. According to Arc, about 700 people were furloughed and salaried staff took a 25 percent cut.",
        "On video calls the employees, whom Arc calls Ambassadors, kept asking, “When can I come back to work?”",
        "In February 2020 Lewis’s written testimony supported a Colorado bill to end pay below minimum wage for people with disabilities. That bill died. A later law ended the practice in July 2025.",
      ],
      picture: "The shop is closed and people step out of their homes with pay slips. Lewis’s says 50%, a manager’s says 75% and two Ambassadors’ say 100%.",
    },
    {
      key: "caps", ground: "sea", stop: "Classes", when: "2012 to now",
      title: "Classes and caps at work",
      line: "Cashier Seth Weshnak named three goals as valedictorian of Arc’s workplace university. Lewis promised two of them on stage.",
      more: [
        "Arc University holds monthly classes, from sign language to woodworking. It reports 2,334 degrees. The 2019 promises were a full-time job and a day working in donations.",
        "Twelve classes were on offer in 2020. Finishing six earned Arc’s version of a bachelor’s degree, nine a master’s and all twelve a PhD.",
        "Lewis later spoke at UBLDA, which led to our first consulting project, on taking the classes nationwide.",
      ],
      picture: "Lewis shakes a graduate’s hand on stage and another graduate comes up the ramp in a wheelchair. Classmates throw their caps while families watch.",
    },
  ],
  parker: [
    {
      key: "four", ground: "navy", stop: "2017", when: "2017",
      title: "The first four homes",
      line: "A care agency in Philadelphia let Andrew Parker and Tad Ritter buy four homes for it. It “was kind enough to take a chance on us.”",
      more: [
        "The friends from U-M first pooled savings with family and friends to buy a small apartment building. A family friend needed a long-term home. “It wasn’t really a business idea on our part.”",
        "They spent almost a year learning disability housing. In 2024 Nestidd still owned all four homes.",
      ],
      picture: "Parker shakes hands with someone from the agency on a street of four different houses at dusk. Windows light up one house at a time and someone in a wheelchair goes up a ramp to an open door.",
    },
    {
      key: "lease", ground: "mint", stop: "Leases",
      title: "A house for each agency",
      line: "A care agency says what its residents need and picks from houses that Nestidd finds. It signs a lease as Nestidd buys.",
      more: [
        "The agency gets a “home menu” of about 25 houses to choose from. Leases run five to ten years. Most homes look like the others on the street and some get a ramp or a roll-in shower.",
      ],
      picture: "The front of a house folds away and shows four people at home, with bedrooms, a kitchen and a roll-in shower. Builders work on the roof and the ramp, people from the agency help inside and someone brings a letter from Medicaid.",
      choices: { label: "Who does what", options: [
        { label: "Nestidd", text: "Nestidd buys the house, adapts it and handles the big repairs." },
        { label: "Care agency", text: "The agency leases the house and supports the people who live there." },
        { label: "Medicaid", text: "Medicaid pays the agency for that support." },
      ] },
    },
    {
      key: "stairs", ground: "honey", stop: "2020", when: "2020",
      title: "When stairs got too hard",
      line: "In 2020 three women sharing a group home in Drexel Hill, outside Philadelphia, couldn’t climb the stairs anymore.",
      more: [
        "Patricia Menszak managed 26 group homes for the agency. Menszak turned to Nestidd instead of finding a house alone, the Philadelphia Inquirer reported in February 2020.",
        "The plan was for the agency to lease a new house from Nestidd and for Nestidd to buy the old one. Nestidd had already provided a house for three men in Prospect Park.",
      ],
      picture: "Three women look up a steep staircase. At a new house a crew swaps the front steps for a ramp, movers carry in an armchair and the women go home.",
    },
    {
      key: "homes", ground: "navy", stop: "Today", when: "2017 to now",
      title: "Four homes to more than 900",
      line: "Parker told Freddie Mac in 2024 that Nestidd had worked with about 50 agencies and “every one of them has returned.”",
      more: [
        "The company raised $100 million in equity in 2022. Its count of homes has climbed from four in 2017 to more than 900 now. In 2024 those homes were in about 30 states.",
        "Growing took a special kind of loan, because lenders were set up for owners whose houses are all in one area. Parker credits a Freddie Mac program.",
      ],
      picture: "One neighborhood at night, seen from farther and farther away. Lights come on in every home Nestidd owns, from the first four to 900.",
      choices: { label: "Homes owned by Nestidd", play: true, options: [
        { label: "2017", figure: "4 homes", text: "Nestidd buys its first homes for a care agency in Philadelphia." },
        { label: "2020", figure: "65 homes", text: "The homes are spread across seven states." },
        { label: "2024", figure: "about 750", text: "The homes are in about 30 states." },
        { label: "Now", figure: "900+", text: "Nestidd’s current count." },
      ] },
    },
    {
      key: "garden", ground: "sand", stop: "Gardens", when: "2022",
      title: "Gardens out back",
      line: "Parker and Ritter started a nonprofit that builds backyard gardens at group homes. Residents and staff tend them together.",
      more: [
        "The nonprofit is called Plantidd and many of those homes are not owned by Nestidd.",
        "Parker told Freddie Mac that “long-term care is about more than just the care. It’s about the person who’s receiving it.”",
      ],
      picture: "Vegetables and flowers grow in raised beds behind a house. Someone in a wheelchair picks tomatoes from a smooth path, someone waters the beds and someone carries a crate to the table.",
    },
  ],
};
