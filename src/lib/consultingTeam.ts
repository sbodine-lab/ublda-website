export type Consultant = {
  name: string
  program: string
  role: string
  /** Either one puts the person in the coffee chat row on the home page. Add them
      only once the person says yes. */
  linkedin?: string
  email?: string
}

export const CONSULTANTS: Consultant[] = [
  { name: 'Abram Freilich', program: 'BBA ’29', role: 'Consultant' },
  { name: 'Alex Cohen', program: 'LSA ’29', role: 'Consultant' },
  { name: 'Anthony Cavallario', program: 'Business & Psychology ’30', role: 'Consultant' },
  { name: 'Colin Park', program: 'Economics ’30', role: 'Consultant' },
  { name: 'Laith Kasim', program: 'BBA ’29', role: 'Consultant' },
  { name: 'Lena Sbaschnig', program: 'BBA ’29', role: 'Consultant' },
  { name: 'Paige O’Neill', program: 'Economics ’29', role: 'Consultant' },
]

export const LEADERS = [
  { name: 'Alex Forstner', program: 'BBA ’29', role: 'VP of Education, project manager', email: 'alexfors@umich.edu', linkedin: 'https://www.linkedin.com/in/alex-forstner/' },
  { name: 'Solomon DeYoung', program: 'BBA ’29', role: 'VP of Outreach & Partnerships, project manager', email: 'sdeyoun@umich.edu', linkedin: 'https://www.linkedin.com/in/solomon-deyoung/' },
]
