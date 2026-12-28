import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { SiteForm } from '../features/equator/SiteForm'
import { EmailText } from '../features/equator/EmailText'
import { GuidedForm } from '../features/equator/GuidedForm'
import { RecruitingTimeline } from '../features/equator/Recruiting'
import '../features/equator/join.css'
import '../features/equator/consulting.css'
import { Roster } from "../features/equator/Roster"
import { Opening } from "./consulting/Opening"
import { PageHeading } from "../features/equator/PageHeading"
import { LEADERS } from '../lib/consultingTeam'
import { MEET_THE_CLUBS, RUSH } from '../lib/recruiting'
import { applicationsLine, CONSULTING_APPLICATIONS_OPEN } from '../lib/siteForms'
import { useClock } from '../lib/useClock'
import { ArcQuestion } from './consulting/arc/ArcQuestion'

export { ConsultingFooter } from './consulting/ConsultingFooter'

const home = '/consulting'
const client = 'We’re planning a Winter 2027 project with a consumer goods company.'
const pages = {
  '': 'UBLDA Consulting',
  practice: 'About UBLDA Consulting',
  work: 'Consulting projects',
  team: 'Consulting team',
  apply: 'Winter 2027 recruitment',
  contact: 'Contact UBLDA Consulting',
}
type Page = keyof typeof pages
const form = CONSULTING_APPLICATIONS_OPEN ? 'Consulting application' : 'Consulting interest form'
const useRushOver = () => useClock(RUSH.over) >= RUSH.over
const useApplications = () => applicationsLine(useClock(MEET_THE_CLUBS.over, RUSH.over))
const links = [
  ['Overview', home], ['About', '/consulting/practice'], ['Projects', '/consulting/work'], ['Team', '/consulting/team'],
  ['Recruitment', '/consulting/apply'], ['Contact', '/consulting/contact'],
]

function Projects() {
  const over = useRushOver()
  return <>
    <ArcQuestion />
    <figure className="program-guest">
      <img src="/guests/lewis-900.webp" srcSet="/guests/lewis-900.webp 900w, /guests/lewis.webp 1280w" sizes="(max-width: 767px) 300px, 42vw" width="900" height="1125" alt="" loading="lazy" decoding="async" />
      <figcaption>
        <h3>Lloyd Lewis</h3>
        <p>In April 2026, Arc’s president and CEO joined students at Michigan Ross by video to discuss employment in retail. The conversation led to our first consulting project.</p>
        <small>Photo from Chicago Booth</small>
      </figcaption>
    </figure>
    <div className="report access">
      <section className="report-grid">
        <h2>Arc University</h2>
        <div>
          <p>Arc Thrift Stores runs dozens of stores and sells donated goods to fund disability advocacy. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
          <p>Arc University offers monthly classes on topics like managing money and using public transportation. Employees join by Zoom from classrooms at work.</p>
          <p><a href="https://arcthrift.com/university">Explore Arc University</a></p>
        </div>
      </section>
      <section className="report-grid">
        <h2>Fall 2026</h2>
        <div>
          <p>Our analysts studied the costs and options of taking Arc University nationwide.</p>
          <p><Link to="/consulting/team">Meet the team</Link></p>
        </div>
      </section>
      <section className="report-grid">
        <h2>Winter 2027</h2>
        <div>
          <p>{client}</p>
          <p><Link to="/consulting/apply">{over ? 'Read about recruitment' : 'See the recruiting timeline'}</Link></p>
        </div>
      </section>
    </div>
  </>
}

function Overview() {
  const applications = useApplications()
  return <>
    <section className="program-doors" aria-label="Who we work with">
      <div>
        <h2>For organizations</h2>
        <p>We work with disability organizations and with companies that want to be more accessible. Projects run for one semester at no charge.</p>
        <Link className="club-btn is-navy" to="/consulting/contact">Propose a project</Link>
      </div>
      <div>
        <h2>For students</h2>
        <p>Join a student team on a client project. Any U-{'\u2060'}M undergraduate can apply. {applications}</p>
        <Link className="club-btn is-navy" to="/consulting/apply#interest">{form}</Link>
      </div>
    </section>
    <ArcQuestion link />
  </>
}

function Practice() {
  return <div className="report access">
    <section className="report-grid">
      <h2>Who we work with</h2>
      <div>
        <p>Our student teams work with disability organizations and with companies that want to be more accessible. Projects run for one semester at no charge.</p>
        <p><Link className="club-btn is-navy" to="/consulting/contact">Propose a project</Link></p>
      </div>
    </section>
    <section className="report-grid">
      <h2>What we do</h2>
      <div>
        <p>We research your question and recommend a way forward.</p>
        <p>When a question is about access, we want people with disabilities in the work from the first conversation to the final recommendation.</p>
        <p>You get research and advice from students, not legal advice or an accessibility certification.</p>
        <p><Link to="/consulting/work">Read about the Arc Thrift project</Link></p>
      </div>
    </section>
  </div>
}

function Recruitment() {
  const applications = useApplications()
  return <>
    <RecruitingTimeline />
    <div className="joinup-form" id="interest">
      <GuidedForm id="consulting" title={form} note={`${applications} Undergraduates in every major and class year are welcome.`} />
    </div>
    <div className="report access">
      <section className="report-grid">
        <h2>Winter 2027 team</h2>
        <div>
          <p>{client} You’ll work alongside fellow analysts and a student project manager.</p>
          <p><Link to="/consulting/work">See our projects</Link></p>
        </div>
      </section>
      <section className="report-grid">
        <h2>Getting involved with UBLDA</h2>
        <div>
          <p>You can join the club and come to events without being an analyst.</p>
          <p><Link to="/join">Join UBLDA</Link></p>
        </div>
      </section>
    </div>
  </>
}

function Contact() {
  const { key } = useLocation()
  return <section className="report-grid write contact">
    <div className="sform-card">
      <h2>Propose a project</h2>
      <SiteForm key={key} id="partner" fixed={{ way: 'Propose a consulting project' }} />
    </div>
    <ul className="desk" aria-label="Project managers">
      {LEADERS.map(({ name, role, email }) => <li key={email}>
        <strong>{name}</strong>
        {role}
        <a href={`mailto:${email}`}><EmailText of={email} /></a>
      </li>)}
    </ul>
  </section>
}

const content = { '': Overview, practice: Practice, work: Projects, team: () => <Roster program />, apply: Recruitment, contact: Contact }

export default function Consulting() {
  const { pathname } = useLocation()
  const slug = pathname.slice(home.length + 1)
  const page = Object.hasOwn(pages, slug) ? slug as Page : null
  const previousPage = useRef(page)
  useLayoutEffect(() => {
    if (page === null) return
    if (previousPage.current !== page) document.getElementById('main-content')?.focus({ preventScroll: true })
    previousPage.current = page
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page])
  if (page === null) {
    const destination = slug === 'leadership' ? '/team'
      : /^(services|partners|insights)(\/|$)/.test(slug) ? '/work' : ''
    return <Navigate to={home + destination} replace />
  }
  const Content = content[page]
  return <div className="program">
    {page ? <PageHeading>{pages[page]}</PageHeading> : <Opening />}
    <nav className="program-nav" aria-label="Consulting">
      {links.map(([label, path]) => <NavLink key={path} to={path} end>{label}</NavLink>)}
    </nav>
    <Content />
  </div>
}
