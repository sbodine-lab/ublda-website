import type { Beat } from "./stories/copy";

/* What we want to build. Only the first part and consulting exist today, so
   everything else is worded as something we want. Each figure is linked to
   where it was published. */
export const roadmap: Beat[] = [
  {
    key: "today", ground: "navy", stop: "Today",
    title: "It started with us",
    line: "Many of us who founded UBLDA have disabilities or a personal connection to disability. The dashed lines are what we want to build next.",
    picture: "A paper model of the Ross building with its front open. Only the ground floor is built, with seven people by the door. Dashed lines show five more floors above.",
  },
  {
    key: "community", ground: "pine", stop: "Community",
    title: "Find your people",
    line: "We want students from every U\u2060-\u2060M school to find peers they can talk to about disability in class, in clubs and at work.",
    picture: "The second floor goes up and fills with students. Some use wheelchairs and some carry white canes. A glass elevator reaches every floor.",
  },
  {
    key: "careers", ground: "sea", stop: "Careers",
    title: "Open more career paths",
    line: "We want students in any field to meet people doing work that interests them and find ways to try it themselves.",
    picture: "The third floor is full of students doing different kinds of work, side by side. One place on the wall is a dashed outline with a plus sign, kept open for any other field.",
    choices: { label: "Fields", play: true, options: [
      { label: "Consulting", picture: "Students connect notes on a board." },
      { label: "Finance", picture: "A chart climbs on a dark screen." },
      { label: "Project management", picture: "A plan fills in on a board, step by step." },
      { label: "Marketing", picture: "A student stands by a big megaphone." },
      { label: "Technology", picture: "Lines of code run across a big laptop." },
      { label: "Supply chain", picture: "Boxes move along a belt." },
      { label: "Film", picture: "The reels turn on a film camera." },
      { label: "Real estate", picture: "Small houses go up on a table." },
      { label: "Your field", open: true, picture: "The dashed outline lights up in gold." },
    ] },
    link: { label: "Partner with us", url: "/partnerships" },
  },
  {
    key: "social", ground: "mint", stop: "Social",
    title: "Get together more",
    line: "We want members who meet at a panel to keep in touch over coffee, study breaks and club socials.",
    picture: "On the fourth floor, people share a long table under strings of lights.",
  },
  {
    key: "newcomers", ground: "sand", stop: "New people",
    title: "Work with other clubs",
    line: "We want to help other U-M clubs plan accessible events, from the sign-up form to the room layout.",
    picture: "On the fifth floor, new students come out of the elevator and walk through a gold arch to a room full of people.",
  },
  {
    key: "case", ground: "honey", stop: "Business",
    title: "Make the business case",
    line: "We want members to use data to explain who a business might overlook and what that costs.",
    picture: "The sixth floor shows 67 shopping bags worth $10 billion each, 24 people with 7 in gold, or two bars where one is 2.6 times as tall.",
    choices: { label: "See the case", options: [
      { label: "Customers", figure: "$674 billion", text: "The after-tax income of working-age Americans with disabilities in 2024.", source: { label: "American Institutes for Research, 2026", url: "https://air.org/sites/default/files/2026-06/The-Purchasing-Power-of-Working-Age-Adults-With-Disabilities-Final-Report-April-2026.pdf" } },
      { label: "Teams", figure: "1 in 4", text: "More than a quarter of U.S. adults reported a disability in 2022.", source: { label: "CDC, 2024", url: "https://www.cdc.gov/media/releases/2024/s0716-Adult-disability.html" } },
      { label: "Results", figure: "2.6×", text: "The net income of companies that lead on disability inclusion, compared with others in the same index.", source: { label: "Accenture, 2023", url: "https://newsroom.accenture.com/news/2023/companies-that-lead-in-disability-inclusion-outperform-peers-financially-reveals-new-research-from-accenture" } },
    ] },
  },
  {
    key: "leaders", ground: "paper", stop: "Leaders",
    title: "Start at Michigan",
    line: "We want students with disabilities to lead change in our clubs and classrooms and in the businesses we build.",
    picture: "The building is finished and full of people, with the UBLDA mark on its roof. Behind it stand 30 company towers with a person on top of each.",
  },
];

export const reach = [
  { figure: "30+", text: "U\u2060-\u2060M alumni were running large public companies in January 2024, more than from any other public university. Nearly half had a Ross degree.", source: { label: "Michigan Ross, with S&P Global data", url: "https://michiganross.umich.edu/news/university-michigan-produces-more-ceos-fortune-1000-companies-any-other-public-university" } },
];
