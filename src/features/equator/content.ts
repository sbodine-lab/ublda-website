export interface Member {
  name: string
  role: string
  initials: string
  linkedin: string
  email: string
}

export const board: Member[] = [
  { name: 'Sam Bodine', role: 'Co-President', initials: 'SB', linkedin: 'https://www.linkedin.com/in/samuelbodine/', email: 'sbodine@umich.edu' },
  { name: 'Alexa Chiang', role: 'Co-President', initials: 'AC', linkedin: 'https://www.linkedin.com/in/alexa-chiang/', email: 'atchiang@umich.edu' },
  { name: 'Cooper Perry', role: 'Executive VP', initials: 'CP', linkedin: 'https://www.linkedin.com/in/cooperry/', email: 'cooperry@umich.edu' },
  { name: 'Lindsey Ye', role: 'VP of Operations', initials: 'LY', linkedin: 'https://www.linkedin.com/in/lindsey-ye/', email: 'ylindsey@umich.edu' },
  { name: 'Landon Miller', role: 'VP of Finance', initials: 'LM', linkedin: 'https://www.linkedin.com/in/landon-miller-064a16258/', email: 'landonem@umich.edu' },
  { name: 'Alex Forstner', role: 'VP of Education', initials: 'AF', linkedin: 'https://www.linkedin.com/in/alex-forstner/', email: 'alexfors@umich.edu' },
  { name: 'Samantha Naber', role: 'VP of Marketing & Communications', initials: 'SN', linkedin: 'https://www.linkedin.com/in/samanthanaber/', email: 'snaber@umich.edu' },
  { name: 'Solomon DeYoung', role: 'VP of Outreach & Partnerships', initials: 'SD', linkedin: 'https://www.linkedin.com/in/solomon-deyoung/', email: 'sdeyoun@umich.edu' },
  { name: 'Andrew Sackett', role: 'VP of Events & Programming', initials: 'AS', linkedin: 'https://www.linkedin.com/in/andrew-sackett-a1a5662bb/', email: 'andsack@umich.edu' },
]

/** Companies write to Solomon. Sam asked for this Dec 24 2026. */
export const companyContact = board.find(({ name }) => name === 'Solomon DeYoung')!

/** The headshot for anyone on the team page. `size` is one of its smaller copies. */
export const teamPhoto = (name: string, size = "") =>
  `/team/${size}${name.toLowerCase().replace(/['’]/g, "").replace(/\s+/g, "-")}.webp`;

/** BLDA, the MBA club. */
export const BLDA_URL = "https://mbablda.org/";
