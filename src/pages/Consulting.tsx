import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { CONTACT_MAILTO } from './consulting/content'
import { Scene, Roster, PageHeading } from "../features/equator/Editions"
import { LEADERS } from '../lib/consultingTeam'
import './consulting/Campus.css'

const home = '/consulting'
const recruitment = 'Winter 2027 recruitment'
const client = 'Our next engagement begins in Winter 2027.'
const team = 'Project managers supervise analysts as they conduct research and prepare client recommendations.'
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
      <img className="arc-client" src="/consulting/logos/arc-thrift.svg" alt="Arc Thrift Stores"/><Title id="arc-title">Could Arc University reach a national audience?</Title>
      <p>Arc Thrift Stores asked UBLDA to assess whether an online version of its employee education program could reach learners nationwide and cover its costs.</p>
    </div>
    <figure className="arc-portrait">
      <div className="portrait-frame">
        <img src="/guests/lewis.webp" width="960" height="1200" loading={standalone ? 'eager' : 'lazy'} alt="Lloyd Lewis" />
      </div>
      <figcaption>
        <span className="folio">Arc Thrift Stores</span>
        <h3>Lloyd Lewis</h3>
        <p>In April 2026, Arc’s president and CEO joined students at Michigan Ross by video to discuss employment in retail. The conversation led to UBLDA’s first consulting engagement.</p>
        <small>Photo from Chicago Booth</small>
      </figcaption>
    </figure>
    <div className="uc-prose">
      <p>Arc Thrift Stores sells donated goods to fund disability advocacy and operates dozens of stores in Colorado and New Mexico. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
      <p>Since 2012, many of those employees have attended Arc University, a monthly program of classes held at work. Topics range from finance and transportation to photography and sign language.</p>
    </div>
    <a className="arc-book" href="https://arcthrift.com/university">
      <img src="/consulting/arc-class.jpg" width="64" height="64" loading="lazy" alt="" style={{ objectFit: "cover" }} />
      Explore Arc University
      <span aria-hidden="true">↗</span>
    </a>
    <div className="uc-prose">
      <p>In fall 2026, seven UBLDA analysts examined how enrollment and funding would affect the financial case for expansion. They compared the costs of live instruction and recorded classes. The engagement concludes in December 2026.</p>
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
    <p>We help clients identify barriers for employees and customers with disabilities. Our work can include evaluating hiring practices, assessing access to products and services or estimating the cost of expanding a program.</p>
    <p>We provide research and recommendations. We do not provide legal advice or certify accessibility compliance.</p>
    <Link to="/consulting/work">Arc Thrift Stores</Link>
  </section>
  if (page === 'work') return <Projects standalone />
  if (page === 'apply') return <section className="uc-body">
    <h2>Joining the team</h2>
    <p>U-M undergraduates of any major or class year may apply. Dates will be posted here when applications open.</p>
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
    <p>We welcome project proposals from businesses and nonprofits. Describe the decision you face, the people it affects and when you need a recommendation.</p>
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
