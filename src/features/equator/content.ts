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

// Keep the originals intact. Adjust only the display of each source photo.
const portraitStyles: Record<string, { filter: string; scale?: string }> = {
  "Sam Bodine": { filter: "saturate(.82) brightness(1.03)" },
  "Alexa Chiang": { filter: "saturate(.88)", scale: "1.06" },
  "Cooper Perry": { filter: "saturate(.80) contrast(1.04)" },
  "Lindsey Ye": { filter: "brightness(1.10) saturate(.9)" },
  "Landon Miller": { filter: "saturate(.81) brightness(1.04)" },
  "Alex Forstner": { filter: "saturate(.88) contrast(.97)" },
  "Samantha Naber": { filter: "saturate(.94) contrast(1.03)", scale: "1.22" },
  "Solomon DeYoung": { filter: "saturate(.9)", scale: "1.18" },
  "Andrew Sackett": { filter: "saturate(.88)", scale: "1.14" },
  "Abram Freilich": { filter: "saturate(.76) sepia(.09)" },
  "Alex Cohen": { filter: "saturate(.72)", scale: "1.14" },
  "Anthony Cavallario": { filter: "saturate(.80) brightness(1.04)", scale: "1.17" },
  "Colin Park": { filter: "saturate(.8) brightness(1.07)" },
  "Laith Kasim": { filter: "brightness(1.05) contrast(1.04)", scale: "1.14" },
  "Lena Sbaschnig": { filter: "saturate(.89)" },
  "Paige O’Neill": { filter: "saturate(.81) brightness(1.04)" },
};

export const portraitStyle = (name: string) => portraitStyles[name];
