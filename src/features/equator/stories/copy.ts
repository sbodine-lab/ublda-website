export type Option = { label: string; figure?: string; text: string };
export type Beat = {
  key: string; stop: string; when: string; title: string; text: string[];
  ground: "navy" | "teal" | "mint" | "gold" | "sand" | "olive" | "paper";
  picture: string; note?: string;
  choices?: { label: string; play?: boolean; options: Option[] };
};

export const stories: Record<string, Beat[]> = {
  bernstein: [
    {
      key: "law", ground: "sand", stop: "Law school", when: "Law school",
      title: "No LSAT for Bernstein",
      text: [
        "Richard Bernstein, blind since birth, refused to take the LSAT. He argued that it was visually biased because it relies so heavily on drawing diagrams. Most law schools would not consider him without a score.",
        "Northwestern was one of a handful that did. In his third year he wrote a paper on the test and blind applicants, which he later submitted to the State Bar of Michigan.",
      ],
      picture: "An exam sheet with answer bubbles and a logic diagram lies set aside next to an open door.",
    },
    {
      key: "buses", ground: "teal", stop: "2005", when: "2005",
      title: "Broken lifts on city buses",
      text: [
        "In 2004 wheelchair users in Detroit sued the city over broken bus lifts. Bernstein represented riders and the Justice Department joined. He told State Court Report about 60 percent of the fleet had broken lifts and calls it his first big case.",
        "The November 2005 settlement required a check of every lift at the start of each service day. If no bus with a working lift came within 30 minutes, riders got another ride.",
      ],
      picture: "A city bus has its lift lowered to the curb, with a rider in a wheelchair on it.",
    },
    {
      key: "stadium", ground: "mint", stop: "2007", when: "2007 and 2008",
      title: "Suing the Big House",
      text: [
        "U-M, his own university, had a $226 million expansion under way. Bernstein sued in April 2007 for the Michigan Paralyzed Veterans of America. U-M said the stadium was exempt from the Americans with Disabilities Act because it was built before 1990, the Michigan Daily reported.",
        "He called an offer of more seats a “red herring” because it left out parking and the routes in. The Justice Department joined that November. The case settled in March 2008 and U-M denied breaking the law.",
      ],
      picture: "Seen from above, gold dots, one per pair of accessible seats, spread from the stadium’s two end zones to its sidelines.",
      note: "Counts are the Justice Department’s and the 2008 agreement’s minimums. Dots show each section, not exact seats.",
      choices: { label: "Accessible seats at Michigan Stadium", play: true, options: [
        { label: "Before", figure: "81 pairs", text: "The stadium had 81 pairs of accessible seats and every one was in an end zone." },
        { label: "2008 season", figure: "177 pairs", text: "The first sideline places arrived, with about 96 pairs along the east side." },
        { label: "2010 season", figure: "329 pairs", text: "Both sidelines and the student corner now had seats, with 224 pairs along the sidelines." },
      ] },
    },
    {
      key: "airport", ground: "gold", stop: "2008", when: "2008 to 2011",
      title: "From the curb to the gate",
      text: [
        "In 2008 Bernstein sued Northwest Airlines and the Wayne County Airport Authority for five travelers with disabilities. Delta bought Northwest while the case was open, and in 2011 Delta and the airport settled.",
        "The agreement covered the curb, the garages, the terminals and the shuttle buses at Detroit Metro. He told CBS Detroit that “through litigation you really do have social change.”",
      ],
      picture: "A route runs from the curb to a garage, a shuttle and a terminal, where a plane is waiting.",
    },
    {
      key: "park", ground: "olive", stop: "2012", when: "2012",
      title: "A crash in Central Park",
      text: [
        "In August 2012 a cyclist hit Bernstein from behind in Central Park. He spent ten weeks in the hospital with a shattered hip and pelvis. From his hospital bed he sued New York City over safety in the park and asked for no money.",
        "He ran his 18th marathon in 2013. By 2025 State Court Report counted more than 25, along with a full Ironman.",
      ],
      picture: "A runner follows a looping park road with 25 markers, one for each marathon.",
    },
    {
      key: "court", ground: "navy", stop: "2014", when: "2014",
      title: "A seat on the Supreme Court",
      text: [
        "Elected in 2014, Bernstein became the first blind justice on the Michigan Supreme Court. Voters returned him in 2022 with about 2.1 million votes, the most of any candidate in that race.",
        "He can’t look back at notes in conference. Michigan Alum reports that an assistant reads documents aloud and he comes close to memorizing them word for word. Hearing a colleague read the case history brings the whole case back.",
      ],
      picture: "Seven high-backed chairs stand behind a bench, with sound waves rising from one.",
    },
    {
      key: "flint", ground: "teal", stop: "2020", when: "2020",
      title: "His favorite opinion",
      text: [
        "In July 2020 Bernstein wrote the lead opinion in Mays v. Governor, which asked whether Flint residents could sue the state over the water crisis. The court let their case continue.",
        "A majority agreed on their property claim. The justices split evenly on the rest, which left the residents’ earlier win in place. It was an early stage ruling with no finding of blame.",
      ],
      picture: "A water tower stands beside a pipe that runs to a row of houses.",
    },
  ],
  page: [
    {
      key: "camp", ground: "olive", stop: "1981", when: "Simple work",
      title: "Counting trees at camp",
      text: [
        "Scott Page, from Yankee Springs, Michigan, came to U-M in 1981 and took a mathematics degree. In talks he starts with an 1820s logging camp in northern Michigan. If the job is felling trees, count how many each person cuts in a day and hire the best.",
        "A complex problem is different. Nobody gets it all right and “you want people getting it wrong in different ways.”",
      ],
      picture: "A row of stumps and standing pines is marked with tally marks.",
    },
    {
      key: "team", ground: "navy", stop: "2004", when: "2004",
      title: "Best players, stuck together",
      text: [
        "With the economist Lu Hong, Page published a computer model in PNAS. Its solvers climb toward the best answer on a ring of random values, each with their own method.",
        "A team of the best individuals got stuck in the same places. A team picked at random usually went higher. You can run a smaller version of it here.",
      ],
      picture: "Two teams of ten dots each climb a ring of bars.",
      note: "Abigail Thompson, a mathematician, argued in 2014 that the model can’t be applied to real teams. Treat it as a way to think.",
    },
    {
      key: "printer", ground: "gold", stop: "Forecasts", when: "Two forecasts",
      title: "An ugly printer",
      text: [
        "Page told this story on The Knowledge Project podcast. A company’s statistical model forecast sales of, say, 400,000 printers. A crowd said 200,000.",
        "Asked why, people said the printer was ugly. The model had no variable for ugly. Ask each of them for a forecast and compare the answers.",
      ],
      picture: "An awkward printer sits beside a stack of paper that grows or shrinks with each forecast.",
      choices: { label: "Ask for a forecast", options: [
        { label: "Ask the model", figure: "400,000", text: "The company’s statistical model forecasts sales of 400,000 printers." },
        { label: "Ask the crowd", figure: "200,000", text: "The crowd says 200,000 because the printer is ugly." },
      ] },
    },
    {
      key: "class", ground: "mint", stop: "2012", when: "2012",
      title: "One problem, several models",
      text: [
        "Page’s course Model Thinking opened on Coursera in February 2012. More than 50,000 people had signed up by April and the count is now more than 214,000.",
        "The course teaches people to run one problem through several models, since each leaves something out. His book The Model Thinker followed in 2018.",
      ],
      picture: "A field of 214 dots, one for every thousand students, has three different lines drawn through it.",
    },
    {
      key: "ai", ground: "teal", stop: "2025", when: "2025",
      title: "A room and a map",
      text: [
        "Page was elected to the National Academy of Sciences in 2025. That December he and Jacob Taylor wrote for Brookings about two camps. One “starts by booking a room” and talks. The other draws a map by building models.",
        "The two authors think AI can help both camps work on one problem. Page also helped found the journal Collective Intelligence.",
      ],
      picture: "A dotted line joins a round table with chairs on one side to a contour map on the other.",
    },
  ],
  joshi: [
    {
      key: "route", ground: "mint", stop: "1993", when: "1993 to 2024",
      title: "Mumbai to Ann Arbor",
      text: [
        "Aparna Joshi studied political science in Mumbai and then New Delhi, earned a doctorate at Rutgers in 2002 and taught at Illinois and Penn State. She came to Ross in 2024.",
        "Starting out, none of her colleagues looked like her, which she says “has definitely informed my journey in my research.” In September 2026 she was named Raymond T. J. Perring Family Professor.",
      ],
      picture: "A line has stops running from Mumbai and New Delhi to New Jersey, Illinois, Pennsylvania and Ann Arbor.",
    },
    {
      key: "raters", ground: "gold", stop: "2014", when: "2014",
      title: "Who is doing the rating?",
      text: [
        "In a 2014 study, more than 500 scientists and engineers in over 60 teams at a large public university rated each other’s expertise.",
        "Who was doing the rating mattered more than the gender or education of the person being rated.",
      ],
      picture: "One person stands at the center of a circle of people, and each of them sees that person at a different size.",
    },
    {
      key: "ceo", ground: "sand", stop: "2018", when: "2018",
      title: "When a woman takes over",
      text: [
        "Joshi worked with Priyanka Dwivedi and Vilmos Misangyi. They found 98 times a woman took over as CEO at large U.S. companies between 1989 and 2009 and had full data on 84.",
        "Three kinds of handover went well. The paper won the Academy of Management Journal’s 2025 Impact Award.",
      ],
      picture: "Two people and an office chair are arranged differently for each kind of handover.",
      choices: { label: "Handovers that worked", options: [
        { label: "Hand over", figure: "12 cases", text: "A long-serving CEO prepares her inside the company while it is doing well, then leaves." },
        { label: "Partner", figure: "7 cases", text: "The outgoing CEO stays on the board and works alongside her." },
        { label: "Turn around", figure: "5 cases", text: "She takes over a struggling company with the last CEO as mentor and board chair." },
      ] },
    },
    {
      key: "dance", ground: "navy", stop: "2025", when: "2025",
      title: "The social side of work",
      text: [
        "Joshi and three co-authors, with Tiffany Johnson James listed first, wrote “The Social Dance.” It draws on surveys of hundreds of autistic employees and interviews with several dozen autistic employees and coworkers.",
        "It describes three ways of handling the social side of work. Each has a cost and there is no single best one.",
      ],
      picture: "Footprints of a dance step cross a floor in three different patterns.",
      choices: { label: "Three strategies in the study", options: [
        { label: "Lone ranger", text: "This worker relies on precise, independent work instead of adapting and may end up isolated." },
        { label: "Expatriate", text: "This worker learns the office like a foreign culture and copies its customs, at the price of constant anxiety." },
        { label: "Functionalist", text: "This worker tells the employer and asks for what helps, such as a quiet room, and risks being labeled." },
      ] },
    },
  ],
  damon: [
    {
      key: "fair", ground: "gold", stop: "Childhood", when: "Childhood",
      title: "A photo at the Art Fair",
      text: [
        "Zach Damon was born with cerebral palsy and raised in Ann Arbor. A photographer at the Ann Arbor Art Fair took his picture as a young child, which led to a role as March of Dimes ambassador.",
        "He traveled the state giving speeches, the first at six. At Pioneer High he wrestled for four years, became an Eagle Scout and hosted a monthly show on community television.",
      ],
      picture: "An old camera on a tripod stands near a microphone set low for a child.",
    },
    {
      key: "show", ground: "navy", stop: "2016", when: "2016",
      title: "His own late night show",
      text: [
        "Damon had wanted a talk show since high school, when he watched Johnny Carson and Jay Leno. Ann Arbor Tonight taped its pilot in October 2016 with volunteers. It had a monologue, a live band, local comedians, a guest and 15 to 20 people watching.",
        "During the pilot a guest jumped on the desk and it collapsed. Damon later hosted from his apartment during the pandemic. The show is now a nonprofit.",
      ],
      picture: "A late night set has a desk, an armchair, a drum kit and windows showing the Ann Arbor skyline.",
    },
    {
      key: "space", ground: "teal", stop: "2023", when: "2023",
      title: "Raising money for zero gravity",
      text: [
        "AstroAccess works to open spaceflight to people with disabilities. In 2023 Damon volunteered as its deputy director of development.",
        "His job was raising money for zero-gravity flights, and he hoped for a seat on one himself.",
      ],
      picture: "A person floats between two forearm crutches inside a round cabin with stars outside.",
    },
    {
      key: "archive", ground: "olive", stop: "2025", when: "2025",
      title: "A poem in the first folder",
      text: [
        "The Ann Arbor District Library commissioned Damon’s film Resilience Revealed for the city’s bicentennial. The first folder he opened at the Bentley Historical Library held “What is Right,” a poem by Pamela Melton, Miss Wheelchair Michigan 1988.",
        "It made him tear up and is in the film. The film premiered July 27, 2025 and won an Award of Merit from the Accolade Global Film Competition.",
      ],
      picture: "Archive boxes and an open folder sit beside a page lit by a projector beam.",
    },
    {
      key: "reel", ground: "mint", stop: "Film reel", when: "1940 to 2025",
      title: "History on the reel",
      text: [
        "Damon’s film covers decades of local history, from curb cuts to wheelchair basketball. He is also part of the city’s work today.",
        "He is vice chair of Ann Arbor’s Commission on Disability Issues after nearly ten years as its chair.",
      ],
      picture: "A strip of film holds a small drawing for each year, starting with a wheelchair user at a curb cut.",
      choices: { label: "Moments in the film", options: [
        { label: "1940", text: "Kalamazoo tries curb cuts for veterans returning from war." },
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
      key: "path", ground: "teal", stop: "Before Ross", when: "Before Ross",
      title: "From audits to an MBA",
      text: [
        "Rashi Wathore studied statistics and data analytics at Temple University. She began her career at PwC on the East Coast, working in audit and IT consulting.",
        "She later moved to the Midwest to study for an MBA at Michigan Ross.",
      ],
      picture: "A ledger with its rows checked off hangs above three stepping stones labeled Temple, PwC and Ross.",
    },
    {
      key: "ross", ground: "gold", stop: "2027", when: "Class of 2027",
      title: "Design, tech and questions",
      text: [
        "Wathore is a full-time MBA student concentrating in Design Thinking and Innovation. She is recruiting for technology and is interested in venture capital.",
        "She belongs to Michigan Business Women and Business+Tech. As a student ambassador, she answers questions from people thinking about an MBA.",
      ],
      picture: "A wall of sticky notes is being sorted into groups.",
    },
    {
      key: "blda", ground: "mint", stop: "BLDA", when: "2022 to 2026",
      title: "Finance for BLDA",
      text: [
        "Wathore is VP of Finance for Business Leaders for Diverse Abilities, the MBA club at Ross known as BLDA. UBLDA is its undergraduate counterpart.",
        "The club started in 2022 and has since picked up a school award and begun running its own conference. Step through the years to see how it grew.",
      ],
      picture: "Two shapes from the clubs’ circle fit together, with a ring added for each year.",
      choices: { label: "BLDA so far", options: [
        { label: "2022", text: "Kris Lopes, MBA ’23, starts the club." },
        { label: "2023", text: "BLDA is named Michigan Ross Club of the Year." },
        { label: "2025", text: "The first RossAbilities Conference takes place at Ross in February." },
        { label: "2026", text: "The second conference is online and Sara Minkara, a former U.S. special advisor on international disability rights, gives the keynote." },
      ] },
    },
  ],
  lewis: [
    {
      key: "suit", ground: "gold", stop: "2005", when: "2005",
      title: "A finance career changes course",
      text: [
        "Lloyd Lewis built a career in finance at Smith Barney and IBM. His son Kennedy, who has Down syndrome, was born in 2003. In 2005 Lewis joined Arc Thrift as CFO and was CEO within months.",
        "The company had 17 stores and was running short of cash. He asked the experienced managers for solutions and later told Chicago Booth, “I knew the least.” Arc turned around within a year.",
      ],
      picture: "A dark business suit hangs on a rack of bright secondhand clothes.",
    },
    {
      key: "shirt", ground: "sand", stop: "Donations", when: "One donated shirt",
      title: "Where a shirt goes",
      text: [
        "Selling donated things pays for the work at Arc Thrift.",
        "Follow one shirt from the day someone gives it away, through its weeks on the store floor, to the money Arc gives to Arc chapters.",
      ],
      picture: "A shirt moves from a donation bin to a shop rail and then to a group of people.",
      choices: { label: "Follow the shirt", options: [
        { label: "Donate", text: "Someone drops it at a store or donation station, or a truck picks it up." },
        { label: "Sell", text: "It gets about five weeks on the floor, and if it doesn’t sell it is recycled or shipped abroad." },
        { label: "Fund", figure: "$188M", text: "Arc reports giving this much to Arc chapters since 2005, and they advocate for people with intellectual and developmental disabilities." },
      ] },
    },
    {
      key: "stores", ground: "navy", stop: "Stores", when: "1968 to 2026",
      title: "From one store to 40",
      text: [
        "Arc Thrift opened its first store on South Broadway in June 1968. It now has 40 locations in Colorado, New Mexico and Texas and $156 million in revenue.",
        "Lewis also hired. The company had about 10 employees with intellectual and developmental disabilities when he arrived and 600 by February 2026, a company figure told to TV station KKCO.",
      ],
      picture: "Small shopfronts multiply as the years go by.",
      note: "These figures are Arc’s own.",
      choices: { label: "Arc Thrift stores", play: true, options: [
        { label: "1968", figure: "1 store", text: "The first store opens on South Broadway." },
        { label: "2005", figure: "17 stores", text: "Lewis arrives." },
        { label: "2013", figure: "22 stores", text: "Lewis has been in charge for eight years." },
        { label: "2019", figure: "30 stores", text: "About 300 of the 1,700 employees have intellectual and developmental disabilities." },
        { label: "2025", figure: "37 stores", text: "The 37th store is Arc’s first in New Mexico." },
        { label: "2026", figure: "40 locations", text: "This is the count reported at the end of September." },
      ] },
    },
    {
      key: "pay", ground: "mint", stop: "2020", when: "2020",
      title: "Full pay at home",
      text: [
        "Arc’s 31 stores closed in March 2020. According to Arc, about 700 people were furloughed, Lewis halved his own pay and salaried staff took a 25 percent cut.",
        "Employees with disabilities, whom Arc calls Ambassadors, stayed home on full pay. On video calls they kept asking, “When can I come back to work?”",
      ],
      picture: "A shuttered shop stands beside three pay bars. Lewis’s is at half, salaried staff’s at three quarters and the Ambassadors’ at full.",
    },
    {
      key: "caps", ground: "teal", stop: "Classes", when: "2012 to now",
      title: "Classes and caps at work",
      text: [
        "Arc University holds monthly classes at work, from finance and sign language to photography and woodworking. Arc reports 2,334 degrees. In 2019 cashier Seth Weshnak was valedictorian and named three goals in a speech.",
        "Lewis promised two on stage, a full-time job and a day working in donations. His talk at UBLDA led to our first consulting project, on whether the classes could reach people across the country.",
      ],
      picture: "Graduation caps fly in the air, each standing for about 100 degrees.",
    },
  ],
  parker: [
    {
      key: "flat", ground: "gold", stop: "First buy", when: "Before 2017",
      title: "One building in Chicago",
      text: [
        "Andrew Parker, Ross 2011, went on to a law degree at the University of Chicago. He and Tad Ritter, a friend from U-M, pooled savings with money from friends and family and bought a small apartment building.",
        "Ritter’s family had ties to people with intellectual and developmental disabilities, and a family friend in her twenties needed a long-term home. “It wasn’t really a business idea on our part.”",
      ],
      picture: "Coins are stacked at the door of a three-story brick apartment building.",
    },
    {
      key: "four", ground: "teal", stop: "2017", when: "2017",
      title: "The first four homes",
      text: [
        "Parker and Ritter had also looked at student housing and Phoenix warehouses. They spent almost a year learning how disability housing works.",
        "Then a care agency in Philadelphia let them buy four homes for it. The first agency “was kind enough to take a chance on us.” In 2024 Nestidd still owned all four.",
      ],
      picture: "Lights come on one at a time in four houses standing in a row.",
    },
    {
      key: "lease", ground: "mint", stop: "Leases", when: "How a house works",
      title: "A house for each agency",
      text: [
        "A care agency says what its residents need, picks from houses that Nestidd finds and signs a lease as Nestidd buys, usually for five years.",
        "Most homes look like the others on the street. Some get a ramp or a roll-in shower.",
      ],
      picture: "A house cut open shows bedrooms, a roll-in shower and a ramp, with one part lit for each role.",
      choices: { label: "Who does what", options: [
        { label: "Nestidd", text: "Nestidd buys the house, adapts it and handles the big repairs." },
        { label: "Care agency", text: "The agency leases the house and supports the people who live there." },
        { label: "Medicaid", text: "Medicaid pays the agency for that support." },
      ] },
    },
    {
      key: "homes", ground: "navy", stop: "Today", when: "2017 to now",
      title: "Four homes to more than 900",
      text: [
        "In 2024 Parker told Freddie Mac that Nestidd had worked with about 50 agencies and “every one of them has returned.”",
        "The company raised $100 million in equity in 2022. Its count of homes has climbed from four in 2017 to more than 900 now. Pick a year to watch the field fill.",
      ],
      picture: "Tiny houses, one for each home, fill the frame.",
      note: "These are company figures and each small house is one home.",
      choices: { label: "Homes owned by Nestidd", play: true, options: [
        { label: "2017", figure: "4 homes", text: "Nestidd buys its first homes for a care agency in Philadelphia." },
        { label: "2020", figure: "65 homes", text: "The homes are spread across seven states." },
        { label: "2024", figure: "about 750", text: "The homes are in about 30 states." },
        { label: "Now", figure: "900+", text: "This is the company’s current count." },
      ] },
    },
    {
      key: "garden", ground: "olive", stop: "Gardens", when: "2022",
      title: "Gardens out back",
      text: [
        "Plantidd, a nonprofit the founders started, builds gardens in the backyards of group homes, many of which Nestidd doesn’t own. Residents and staff plant and look after them together.",
        "Parker told Freddie Mac that “long-term care is about more than just the care. It’s about the person who’s receiving it.”",
      ],
      picture: "Shoots come up in raised garden beds behind a house.",
    },
  ],
};
