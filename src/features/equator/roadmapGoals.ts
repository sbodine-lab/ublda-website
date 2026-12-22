import type { Beat } from "./stories/copy";

/* What we want to build. Only the first part and consulting exist today, so
   everything else is worded as something we want. Each figure is linked to
   where it was published. */
export const roadmap: Beat[] = [
  {
    key: "today", ground: "navy", stop: "Today",
    title: "It started with us",
    line: "Many of us who founded UBLDA have disabilities or a personal connection to disability. The dotted line is where we want to go next.",
    picture: "A few wooden figures stand on a round plaza beside a small tree. A dotted line circles up above them.",
  },
  {
    key: "community", ground: "pine", stop: "Community",
    title: "Fill the building",
    line: "We want a huge community of business-minded students, from Ross and from every other part of U\u2060-\u2060M.",
    picture: "The first stretch of a wide ramp is built and the plaza fills with people. Some use wheelchairs and some carry white canes.",
  },
  {
    key: "careers", ground: "sea", stop: "Careers",
    title: "Open more career paths",
    line: "Consulting came first. We want partners who help make Ross more accessible and offer hands-on work in other fields.",
    picture: "A bridge joins the ramp to two office buildings. Students stand around a board that changes with the field you pick.",
    choices: { label: "Pick a field", options: [
      { label: "Consulting", text: "Running now. Undergraduates research a question for a real client." },
      { label: "Finance", text: "A goal. Students would work on a partner’s real financial question." },
      { label: "Project management", text: "A goal. Students would help run a partner’s project." },
    ] },
    link: { label: "Partner with us", url: "/partnerships" },
  },
  {
    key: "social", ground: "mint", stop: "Social",
    title: "Get together more",
    line: "We want social events often enough that members become friends.",
    picture: "People share a long table on a landing under strings of lights.",
  },
  {
    key: "newcomers", ground: "sand", stop: "New people",
    title: "Reach people new to this",
    line: "Plenty of students want to make an impact and have never thought about disability. We want to show them how much there is to do.",
    picture: "White figures walk in through a gold arch and take on color as they join the ramp.",
  },
  {
    key: "case", ground: "honey", stop: "Business",
    title: "Make the business case",
    line: "The moral case matters. We want business leaders to know the numbers too.",
    picture: "A landing shows 67 coins worth $10 billion each, 24 people with 7 in gold, or two bars where one is 2.6 times as tall.",
    choices: { label: "See the case", options: [
      { label: "Customers", figure: "$674 billion", text: "The after-tax income of working-age Americans with disabilities in 2024.", source: { label: "American Institutes for Research, 2026", url: "https://air.org/sites/default/files/2026-06/The-Purchasing-Power-of-Working-Age-Adults-With-Disabilities-Final-Report-April-2026.pdf" } },
      { label: "Teams", figure: "1 in 4", text: "More than a quarter of U.S. adults reported a disability in 2022. Many already work with you.", source: { label: "CDC, 2024", url: "https://www.cdc.gov/media/releases/2024/s0716-Adult-disability.html" } },
      { label: "Results", figure: "2.6×", text: "The net income of companies that lead on disability inclusion, compared with others in the same index.", source: { label: "Accenture, 2023", url: "https://newsroom.accenture.com/news/2023/companies-that-lead-in-disability-inclusion-outperform-peers-financially-reveals-new-research-from-accenture" } },
    ] },
  },
  {
    key: "leaders", ground: "paper", stop: "Leaders",
    title: "Send out better leaders",
    line: "Michigan graduates end up running things. We want them to be better teammates and leaders, and to make sure people with disabilities can lead too.",
    picture: "The ramp is finished and full of people. Gold lines run from its roof to 30 company towers all around it.",
  },
];

export const reach = [
  { figure: "30+", text: "U\u2060-\u2060M alumni were running large public companies in January 2024, more than from any other public university. Nearly half had a Ross degree.", source: { label: "Michigan Ross, with S&P Global data", url: "https://michiganross.umich.edu/news/university-michigan-produces-more-ceos-fortune-1000-companies-any-other-public-university" } },
  { figure: "682,000+", text: "Living U\u2060-\u2060M alumni. What students learn here travels a long way.", source: { label: "Michigan Ross facts and figures", url: "https://michiganross.umich.edu/about/key-facts" } },
];
