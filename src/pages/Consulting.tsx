import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { SiteForm } from '../features/equator/SiteForm'
import { GuidedForm } from '../features/equator/GuidedForm'
import { RecruitingTimeline } from '../features/equator/Recruiting'
import '../features/equator/join.css'
import '../features/equator/consulting.css'
import { Scene, Roster, PageHeading } from "../features/equator/Editions"
import { LEADERS } from '../lib/consultingTeam'

export { ConsultingFooter } from './consulting/ConsultingFooter'

const home = '/consulting'
const client = 'Our Winter 2027 client is a large consumer brands company.'
const pages = {
  '': 'UBLDA Consulting',
  practice: 'About UBLDA Consulting',
  work: 'Consulting projects',
  team: 'Consulting team',
  apply: 'Winter 2027 recruitment',
  contact: 'Contact UBLDA Consulting',
}
type Page = keyof typeof pages
const links = [
  ['Overview', home], ['About', '/consulting/practice'], ['Projects', '/consulting/work'], ['Team', '/consulting/team'],
  ['Recruitment', '/consulting/apply'], ['Contact', '/consulting/contact'],
]

/** The question Arc asked, over a map where light spreads out from Colorado. */
function ArcQuestion({ link = false }: { link?: boolean }) {
  return <section className="program-arc" aria-labelledby="arc-title">
    <h2 id="arc-title">Could Arc University reach a national audience?</h2>
    <div className="arc-map" aria-hidden="true"><i /><b /></div>
    <div className="arc-ask">
      <img src="/consulting/logos/arc-thrift.svg" alt="Arc Thrift Stores" />
      <p>Arc Thrift Stores is based in Colorado. It asked UBLDA whether an online version of Arc University, its education program for employees, could reach learners nationwide and cover its costs.</p>
      {link && <Link className="club-btn is-navy" to="/consulting/work">Read about the project</Link>}
    </div>
  </section>
}

function Projects() {
  return <>
    <ArcQuestion />
    <figure className="program-guest">
      <img src="/guests/lewis.webp" width="960" height="1200" alt="Lloyd Lewis" />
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
          <p>Since 2012, many of those employees have attended Arc University, a monthly program of classes held at work. Topics range from finance and transportation to photography and sign language.</p>
          <p><a href="https://arcthrift.com/university">Explore Arc University</a></p>
        </div>
      </section>
      <section className="report-grid arc-study">
        <h2>Fall 2026</h2>
        <div>
          <ul>
            <li data-reveal>How many learners would it take to cover the cost?</li>
            <li data-reveal>How would funding change that?</li>
            <li data-reveal>What do live classes cost next to recorded ones?</li>
          </ul>
          <p>UBLDA analysts worked on these questions through the fall. <Link to="/consulting/team">Meet the team</Link></p>
        </div>
      </section>
      <section className="report-grid">
        <h2>Winter 2027</h2>
        <div>
          <p>{client}</p>
          <p><Link to="/consulting/apply">See how to apply</Link></p>
        </div>
      </section>
    </div>
  </>
}

function Overview() {
  return <>
    <section className="program-doors" aria-label="Who we work with">
      <div>
        <h2>For organizations</h2>
        <p>Disability-forward organizations can bring us any business question. Other companies can ask us how to make their workplace or products more accessible. A team of undergraduates under student project managers studies it and recommends what to do.</p>
        <Link className="club-btn is-navy" to="/consulting/contact">Propose a project</Link>
      </div>
      <div>
        <h2>For students</h2>
        <p>As an analyst you research a client’s question and present a recommendation with your team. Any U-M undergraduate can apply. Winter 2027 applications are not open yet.</p>
        <Link className="club-btn is-navy" to="/consulting/apply">Consulting interest form</Link>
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
        <p>UBLDA Consulting is the club’s student team. It works with disability-forward organizations and with companies that want to be more accessible to employees and customers.</p>
        <p><Link className="club-btn is-navy" to="/consulting/contact">Propose a project</Link></p>
      </div>
    </section>
    <section className="report-grid">
      <h2>What we do</h2>
      <div>
        <p>A disability-forward organization might ask us what it would cost to expand a program. Another company might ask whether its hiring works for people with disabilities.</p>
        <p>You get research and advice from students, not legal advice or an accessibility certification.</p>
        <p><Link to="/consulting/work">Read about the Arc Thrift project</Link></p>
      </div>
    </section>
  </div>
}

function Recruitment() {
  return <>
    <RecruitingTimeline />
    <div className="joinup-form" id="interest">
      <GuidedForm id="consulting" title="Consulting interest form" note="Applications are not open yet. Undergraduates in every major and class year are welcome." />
    </div>
    <div className="report access">
      <section className="report-grid">
        <h2>Winter 2027 team</h2>
        <div>
          <p>{client} Analysts work under student project managers from the first research to the final recommendation.</p>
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
  return <section className="report-grid write contact">
    <div className="sform-card">
      <h2>Propose a project</h2>
      <SiteForm id="partner" fixed={{ way: 'Propose a consulting project' }} />
    </div>
    <ul className="desk" aria-label="Project managers">
      {LEADERS.map(({ name, role, email }) => <li key={email}>
        <strong>{name}</strong>
        {role}
        <a href={`mailto:${email}`}>{email}</a>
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
    const previous = document.title
    document.title = page ? links.find(([, path]) => path === `${home}/${page}`)![0] + ' | UBLDA Consulting' : 'UBLDA Consulting'
    return () => { document.title = previous }
  }, [page])
  if (page === null) {
    const destination = slug === 'leadership' ? '/team'
      : /^(services|partners|insights)(\/|$)/.test(slug) ? '/work' : ''
    return <Navigate to={home + destination} replace />
  }
  const Content = content[page]
  return <div className="program">
    {page ? <PageHeading>{pages[page]}</PageHeading> : <Scene />}
    <nav className="program-nav" aria-label="Consulting">
      {links.map(([label, path]) => <NavLink key={path} to={path} end>{label}</NavLink>)}
    </nav>
    <Content />
  </div>
}
