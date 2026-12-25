import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { CONTACT_MAILTO } from './consulting/content'
import { Scene, Roster, PageHeading } from "../features/equator/Editions"
import { LEADERS } from '../lib/consultingTeam'
import './consulting/Campus.css'

const home = '/consulting'
const recruitment = 'Winter 2027 recruitment'
const client = 'We’re planning our next project for Winter 2027.'
const team = 'As an analyst, you’ll work with a student project manager to research the client’s question, compare options and present your recommendation.'
const pages = {
  '': ['UBLDA Consulting', recruitment, 'ross-courtyard'],
  practice: ['About Us', 'The student consulting practice of Undergraduate Business Leaders for Diverse Abilities at Michigan Ross.', 'law-2'],
  work: ['Projects', '', ''],
  team: ['Meet the Team', '', ''],
  apply: [recruitment, '', 'law-1'],
  contact: ['Contact Us', 'Reach our project managers about an engagement or recruitment.', 'diag'],
}
type Page = keyof typeof pages
const links = [
  ['About', '/consulting/practice'], ['Projects', '/consulting/work'], ['Meet the Team', '/consulting/team'],
  ['Recruitment', '/consulting/apply'], ['Contact', '/consulting/contact'], ['Club home', '/'],
]

function Navigation() {
  return links.map(([label, path]) => <NavLink key={path} to={path} end>{label}</NavLink>)
}

function ArcStory({ standalone = false }: { standalone?: boolean }) {
  const Title = standalone ? 'h1' : 'h2'
  return <article className="uc-story" aria-labelledby="arc-title">
    <div className="uc-story-head">
      <img className="arc-client" src="/consulting/logos/arc-thrift.svg" alt="Arc Thrift Stores"/><Title id="arc-title">The cost of expanding Arc University</Title>
      <p>Arc Thrift Stores asked us to study whether its employee education program could reach learners nationwide and still cover its costs.</p>
    </div>
    <figure className="arc-portrait">
      <div className="portrait-frame">
        <img src="/guests/lewis.webp" width="960" height="1200" loading={standalone ? 'eager' : 'lazy'} alt="Lloyd Lewis" />
      </div>
      <figcaption>
        <span className="folio">Arc Thrift Stores</span>
        <h3>Lloyd Lewis</h3>
        <p>In April 2026, students at Ross met Arc’s president and CEO by video. His question about employee education became the club’s first consulting project.</p>
        <small>Photo from Chicago Booth</small>
      </figcaption>
    </figure>
    <div className="uc-prose">
      <p>Arc Thrift Stores sells donated goods to fund disability advocacy and operates dozens of stores in Colorado and New Mexico. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
      <p>Arc University offers monthly classes on topics like managing money and using public transportation. Employees join by Zoom from classrooms at work.</p>
    </div>
    <a className="arc-book" href="https://arcthrift.com/university">
      <img src="/prints/education.svg" width="64" height="64" loading="lazy" alt="" />
      Explore Arc University
      <span aria-hidden="true">↗</span>
    </a>
    <div className="uc-prose">
      <p>In fall 2026, seven UBLDA analysts compared the cost of teaching live classes with the cost of recording lessons. They studied how enrollment and funding would affect the program’s budget.</p>
      <Link to="/consulting/team">Meet the Team</Link>
    </div>
  </article>
}

function Projects({ standalone = false }: { standalone?: boolean }) {
  return <>
    <ArcStory standalone={standalone} />
    <section className="uc-next">
      <h2>Winter 2027</h2>
      <p>{client}</p>
      <Link to="/consulting/apply">Recruitment details</Link>
    </section>
  </>
}

function Overview() {
  return <>
    <Projects />
  </>
}

function Content({ page }: { page: Page }) {
  if (!page) return <Overview />
  if (page === 'team') return <Roster program />
  if (page === 'practice') return <section className="uc-overview">
    <h2>Our work</h2>
    <p>Our student teams help companies and nonprofits assess hiring practices, identify barriers for customers with disabilities and estimate the cost of new programs.</p>
    <p>We provide research and recommendations. We do not provide legal advice or certify accessibility compliance.</p>
    <Link to="/consulting/work">Arc Thrift Stores</Link>
  </section>
  if (page === 'work') return <Projects standalone />
  if (page === 'apply') return <section className="uc-body">
    <h2>Joining the team</h2>
    <p>U-M undergraduates of every major and class year can apply. Winter 2027 applications haven’t opened yet. Request an email when they do.</p>
    <a href="mailto:alexfors@umich.edu?subject=Winter%202027%20recruitment%20reminder&amp;body=Please%20email%20me%20when%20Winter%202027%20consulting%20applications%20open.">Request a reminder by email</a>
    <h3>Winter 2027</h3>
    <p>{client} {team}</p>
    <Link to="/consulting/work">See our projects</Link>
    <h3>Getting involved with UBLDA</h3>
    <p>The club and its events are open to all U-M students.</p>
    <Link to="/join">Join UBLDA</Link>
  </section>
  return <section className="uc-body">
    <h2>Propose a project</h2>
    <p>Tell us what you’re deciding, who it affects and when you need an answer. We welcome projects from companies and nonprofits.</p>
    <a href={CONTACT_MAILTO}>Contact UBLDA Consulting</a>
    <h3>Project managers</h3>
    {LEADERS.map(person => <div key={person.email}>
      <h3>{person.name} <i>{person.program}</i></h3><p>{person.role}</p>
      <a href={`mailto:${person.email}`}>{person.email}</a>
    </div>)}
  </section>
}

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
    document.title = page ? pages[page][0] + ' | UBLDA Consulting' : 'UBLDA Consulting'
    return () => { document.title = previous }
  }, [page])
  if (page === null) {
    const destination = slug === 'leadership' ? '/team'
      : /^(services|partners|insights)(\/|$)/.test(slug) ? '/work' : ''
    return <Navigate to={home + destination} replace />
  }
  const [title, subtitle] = pages[page]
  return <>
    {!page?<Scene program/>:page!=="work"&&page!=="team"?<PageHeading aside={subtitle}>{title}</PageHeading>:null}
    <nav className="program-nav" aria-label="Consulting"><NavLink to={home} end>Consulting</NavLink><Navigation/></nav>
    <div className="uc-campus">
      <Content page={page} />
      <div className="scene-links"><Link to="/consulting/contact">Propose a project</Link><Link to="/consulting/apply">{recruitment}</Link><a href="/consulting/photos.txt">Photo credits</a></div>
    </div>
  </>
}
