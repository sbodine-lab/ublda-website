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

/** BLDA, the MBA club, on the U-M club directory. */
export const BLDA_URL =
  "https://maizepages.umich.edu/organization/businessleadersfordiverseabilities";
