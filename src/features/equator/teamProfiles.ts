/** The write-up that opens from a photo on the team pages. Only facts the
    person has made public or approved go here. */
export type TeamProfile = {
  about: string;
  /** Group, then what the person does there. Current groups first. */
  clubs: [group: string, role: string][];
  interests?: string;
  /** Shown as "What’s next". */
  next?: string;
};

export const teamProfiles: Record<string, TeamProfile> = {
  "Sam Bodine": {
    about: "BBA sophomore at Michigan Ross who co-founded UBLDA and interns in finance and operations at Stride Autism Centers. Also ran a wedding and portrait photography business for four years.",
    clubs: [["Michigan Ross BA 100", "Peer mentor for first-year students"], ["Propel Impact Consulting Group", "Former fundraising chair and business analyst"]],
    interests: "Running, skiing, hiking and jazz piano.",
  },
  "Alexa Chiang": {
    about: "Studies at Michigan Ross. Plans the club’s work and looks after its relationships at Ross.",
    clubs: [["Girls Who Invest", "Scholar"]],
  },
  "Cooper Perry": {
    about: "Studies economics at Michigan and co-founded UBLDA. Won the William J. Branstrom Freshman Prize at U-M and interned in summer 2026 at Scotch, a Denver software company for liquor stores.",
    clubs: [["Michigan Sport Venture Group", "Analyst"], ["Colorado Unified Lacrosse", "Co-president"], ["Adam’s Camp", "Former volunteer"]],
  },
  "Lindsey Ye": {
    about: "Industrial and operations engineering student at Michigan. Spent summer 2026 as a research and development intern in mechanical engineering and worked for more than two years at ICPSR in the U-M Institute for Social Research.",
    clubs: [["American Red Cross", "Logistics and volunteer operations lead"]],
  },
  "Landon Miller": {
    about: "Economics student at Michigan and a healthcare economics research assistant at the U-M School of Public Health. Has also worked in business operations for a speech therapy clinic since 2023.",
    clubs: [["Impact Investing Group at Michigan", "Growth equity analyst"]],
  },
  "Alex Forstner": {
    about: "Student-athlete in the BBA program at Michigan Ross and a 2025 Academic All-American. Spent part of summer 2026 as a business analytics intern at AperioHub.",
    clubs: [["USA Team Handball", "Team USA athlete"]],
  },
  "Samantha Naber": {
    about: "Studies at Michigan Ross. Helped run quarterly blood drives as a student at Portage Central High School.",
    clubs: [["Portage Central student council", "Former class representative"], ["Versiti Blood Center of Michigan", "Former blood drive committee co-president"]],
  },
  "Solomon DeYoung": {
    about: "BBA student at Michigan Ross who has been a corporate strategy intern at the electric truck company Slate Auto since June 2026.",
    clubs: [["MEG Consulting", "Project manager"]],
  },
  "Andrew Sackett": {
    about: "BBA sophomore at Michigan Ross with two Michigan high school state titles in speech. One was for a sales speech and the other for performance.",
    clubs: [["Ross Entertainment Conference", "VP of event planning"], ["MUSKET student musical theatre", "Former stage manager"]],
  },
  "Abram Freilich": {
    about: "BBA student at Michigan Ross who co-founded the youth mentorship group KidsConnect in high school. Interned in operations and sales at a medical laboratory in summer 2026.",
    clubs: [["Michigan Healthcare Business Club", "Professional development chair"], ["Atlas Consulting Group", "Member engagement chair"]],
  },
  "Alex Cohen": {
    about: "Sophomore at Michigan who has spent summers as a counselor at Camp Seneca Lake in upstate New York, most recently as an assistant unit head.",
    clubs: [["Reach Consulting Group", "Vice president"], ["Business at Michigan", "Former business analyst"]],
  },
  "Anthony Cavallario": {
    about: "Studies biopsychology and business at Michigan and researches balance and posture in the Zhu Lab at Michigan Medicine.",
    clubs: [["Central Student Government", "Disability advocate"], ["Ann’s Nest", "Chapter president"]],
  },
  "Colin Park": {
    about: "Economics student at Michigan who co-founded a student group that has made documentaries on xenophobia in South Korea. The films have been recognized at festivals.",
    clubs: [["Bridges to Understanding", "Co-president"]],
    interests: "Timber cutting and iron forging, learned over several summers.",
  },
  "Laith Kasim": {
    about: "Studies at Michigan Ross. Interned in sales at a Grand Rapids hotel in summer 2026 and worked in operations at an LPGA golf tournament.",
    clubs: [["The Halimah Project", "Mentor"], ["Grand Rapids Art Museum", "Volunteer"], ["Habitat for Humanity", "Former volunteer"]],
  },
  "Lena Sbaschnig": {
    about: "BBA sophomore at Michigan Ross who spent summer 2026 as an intern at NewCo Risk.",
    clubs: [["AI Business Group", "VP of marketing"], ["Alpha Delta Pi", "VP of finance"], ["BBA Marketing Club", "Consulting project manager"]],
  },
  "Paige O’Neill": {
    about: "Sophomore at Michigan who spent two summers as a lead counselor at a recreation authority day camp in Rochester.",
    clubs: [["Special Olympics at U-M", "Head swim coach"], ["Kappa Delta", "VP of recruitment and marketing"], ["Society of Women in Economics", "Peer mentor"]],
  },
};
