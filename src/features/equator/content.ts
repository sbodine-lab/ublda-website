interface Member {
  name: string
  role: string
  initials: string
  linkedin: string
}

export const board: Member[] = [
  { name: 'Sam Bodine', role: 'Co-President', initials: 'SB', linkedin: 'https://www.linkedin.com/in/samuelbodine/' },
  { name: 'Alexa Chiang', role: 'Co-President', initials: 'AC', linkedin: 'https://www.linkedin.com/in/alexa-chiang/' },
  { name: 'Cooper Perry', role: 'Executive VP', initials: 'CP', linkedin: 'https://www.linkedin.com/in/cooperry/' },
  { name: 'Lindsey Ye', role: 'VP of Operations', initials: 'LY', linkedin: 'https://www.linkedin.com/in/lindsey-ye/' },
  { name: 'Landon Miller', role: 'VP of Finance', initials: 'LM', linkedin: 'https://www.linkedin.com/in/landon-miller-064a16258/' },
  { name: 'Alex Forstner', role: 'VP of Education', initials: 'AF', linkedin: 'https://www.linkedin.com/in/alex-forstner/' },
  { name: 'Samantha Naber', role: 'VP of Marketing & Communications', initials: 'SN', linkedin: 'https://www.linkedin.com/in/samanthanaber/' },
  { name: 'Solomon DeYoung', role: 'VP of Outreach & Partnerships', initials: 'SD', linkedin: 'https://www.linkedin.com/in/solomon-deyoung/' },
  { name: 'Andrew Sackett', role: 'VP of Events & Programming', initials: 'AS', linkedin: 'https://www.linkedin.com/in/andrew-sackett-a1a5662bb/' },
]

/** The headshot for anyone on the team page. */
export const teamPhoto = (name: string) =>
  `/team/${name.toLowerCase().replace(/['’]/g, "").replace(/\s+/g, "-")}.webp`;

/** BLDA, the MBA club. */
export const BLDA_URL = "https://mbablda.org/";
/** The Michigan Ross Office of Community, Culture and Belonging. */
export const OCCB_URL = "https://occb.bus.umich.edu/";
/** Zach Damon’s documentary, free on the Ann Arbor District Library’s site. */
export const FILM_URL = "https://aadl.org/resiliencerevealed";
