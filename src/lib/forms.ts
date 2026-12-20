/* Fall 2026 recruiting forms live in Google Forms. */
export const MEMBERSHIP_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSdC4ZFjdoCPnydqAI2ctdHK1AbWfXlVfNbrSiC_Z5ZB9cyTrg/viewform?usp=send_form'
export const CONSULTING_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfpnZwkAu0JQkwo5RwT6Ku8rol4nlq0zUQib6lugXGQFSowOg/viewform?usp=send_form'
export const REMOVAL_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScSq8U2oX98HTT-MYoWQwZ1FcZ0Ok0pmnW7zM9LVsfAkYKCFA/viewform'
// Anonymous feedback. A Google Form with sign-in and email collection turned
// off, so responses carry no name, email or account. Fill these in from the
// form's prefilled link (each question has an entry.NNN id).
export const FEEDBACK_FORM = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSd0VWNvb1fFHluCQyVUUn2BitF738HRbUKPJE2v7stA2Bzkhg/formResponse',
  topic: 'entry.154607977', // "What is this about?"
  message: 'entry.1283452211', // "Your feedback"
}
