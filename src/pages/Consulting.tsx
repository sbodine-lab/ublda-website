import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { SiteForm } from '../features/equator/SiteForm'
import { Scene, Roster, PageHeading } from "../features/equator/Editions"
import { LEADERS } from '../lib/consultingTeam'
import './consulting/Campus.css'

const home = '/consulting'
const recruitment = 'Winter 2027 recruitment'
const client = 'We’re planning our next project for Winter 2027.'
const team = 'You’ll work with other analysts and a student project manager to research the client’s question and present your recommendation.'
const pages = {
  '': ['UBLDA Consulting', recruitment, 'ross-courtyard'],
  practice: ['About Us', 'Student analysts at Michigan Ross advise companies and nonprofits on disability and access.', 'law-2'],
  work: ['Projects', '', ''],
  team: ['Meet the Team', '', ''],
  apply: [recruitment, '', 'law-1'],
  contact: ['Contact Us', '', 'diag'],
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
        <p>In April 2026, Arc’s president and CEO joined students at Michigan Ross by video to discuss employment in retail. The conversation led to our first consulting project.</p>
        <small>Photo from Chicago Booth</small>
      </figcaption>
    </figure>
    <div className="uc-prose">
      <p>Arc Thrift Stores runs dozens of stores and sells donated goods to fund disability advocacy. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
      <p>Arc University offers monthly classes on topics like managing money and using public transportation. Employees join by Zoom from classrooms at work.</p>
    </div>
    <a className="arc-book" href="https://arcthrift.com/university">
      <img src="/consulting/arc-graduates.webp" width="64" height="64" loading="lazy" alt="" style={{ objectFit: "cover" }} />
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

function Offer() {
  return <section className="uc-doors" aria-label="Who we work with">
      <div>
        <h2>For organizations</h2>
        <p>Give our team a decision to investigate, such as how to make a hiring process more accessible. We’ll compare options and present a recommendation.</p>
        <Link className="uc-door" to="/consulting/contact">Propose a project</Link>
      </div>
      <div>
        <h2>For students</h2>
        <p>Work with a project manager and fellow analysts on a client’s business decision. Winter 2027 applications will be open to U-M undergraduates in every major.</p>
        <Link className="uc-door" to="/consulting/apply">Hear when applications open</Link>
      </div>
    </section>
}

function Overview() {
  return <>
    <Offer />
    <Projects />
  </>
}

function Content({ page }: { page: Page }) {
  if (!page) return <Overview />
  if (page === 'team') return <Roster program />
  if (page === 'practice') return <section className="uc-overview">
    <h2>Our work</h2>
    <p>We work with companies and nonprofits on questions about hiring, product accessibility and employee programs. For Arc Thrift Stores, our analysts compared two ways to teach classes online.</p>
    <p>Our work is research and advice from students. It is not legal advice or an accessibility certification.</p>
    <Link to="/consulting/work">Read about the Arc Thrift project</Link>
  </section>
  if (page === 'work') return <Projects standalone />
  if (page === 'apply') return <section className="uc-body">
    <h2>Joining the team</h2>
    <p>U-M undergraduates of every major and class year can apply. Sign up below and we’ll email you when Winter 2027 applications open.</p>
    <div className="sform-card"><SiteForm id="consulting" /></div>
    <h3>Winter 2027</h3>
    <p>{client} {team}</p>
    <Link to="/consulting/work">See our projects</Link>
    <h3>Getting involved with UBLDA</h3>
    <p>You can join the club and come to events without being an analyst.</p>
    <Link to="/join">Join UBLDA</Link>
  </section>
  return <section className="uc-body">
    <h2>Propose a project</h2>
    <p>Tell us what you’re deciding, who it affects and when you need an answer. We welcome projects from companies and nonprofits.</p>
    <div className="sform-card"><SiteForm id="partner" preset={{ way: 'Propose a consulting project' }} /></div>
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
    {!page?<Scene program/>:page!=="work"&&page!=="team"?<PageHeading aside={subtitle || undefined}>{title}</PageHeading>:null}
    <nav className="program-nav" aria-label="Consulting"><NavLink to={home} end>Consulting</NavLink><Navigation/></nav>
    <div className="uc-campus">
      <Content page={page} />
      <div className="scene-links"><Link to="/consulting/contact">Propose a project</Link><Link to="/consulting/apply">{recruitment}</Link><a href="/consulting/photos.txt">Photo credits</a></div>
    </div>
  </>
}
