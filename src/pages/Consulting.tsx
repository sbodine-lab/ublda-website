import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { SiteForm } from '../features/equator/SiteForm'
import { Scene, Roster, PageHeading } from "../features/equator/Editions"
import { LEADERS } from '../lib/consultingTeam'
import './consulting/Campus.css'

const home = '/consulting'
const recruitment = 'Winter 2027 recruitment'
const client = 'Our next project begins in Winter 2027.'
const team = 'Analysts work under student project managers from the first research to the final recommendation.'
const pages = {
  '': ['UBLDA Consulting', recruitment, 'ross-courtyard'],
  practice: ['About Us', 'UBLDA Consulting is the club’s student team. It takes questions from companies and nonprofits.', 'law-2'],
  work: ['Projects', '', ''],
  team: ['Meet the Team', '', ''],
  apply: [recruitment, '', 'law-1'],
  contact: ['Contact Us', 'Write to our project managers about a project or about recruitment.', 'diag'],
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
        <p>In April 2026, Arc’s president and CEO joined students at Michigan Ross by video to discuss employment in retail. The conversation led to our first consulting project.</p>
        <small>Photo from Chicago Booth</small>
      </figcaption>
    </figure>
    <div className="uc-prose">
      <p>Arc Thrift Stores runs dozens of stores and sells donated goods to fund disability advocacy. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
      <p>Since 2012, many of those employees have attended Arc University, a monthly program of classes held at work. Topics range from finance and transportation to photography and sign language.</p>
    </div>
    <a className="arc-book" href="https://arcthrift.com/university">
      <img src="/consulting/arc-class.jpg" width="64" height="64" loading="lazy" alt="" style={{ objectFit: "cover" }} />
      Explore Arc University
      <span aria-hidden="true">↗</span>
    </a>
    <div className="uc-prose">
      <p>Seven UBLDA analysts took on the question in fall 2026. The project looks at how enrollment and funding would change the financial case for expansion and how the cost of live classes compares with recorded ones.</p>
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

const questions = [
  ['Hiring and the workplace', 'How you recruit, hire and support employees with disabilities.'],
  ['Products and services', 'Whether customers with disabilities can use what you sell.'],
  ['Websites and documents', 'What gets in the way for people using assistive technology.'],
  ['Events and programs', 'What someone needs in order to come and take part.'],
  ['Growth and cost', 'Whether a program should expand and what that would cost.'],
]
const steps = [
  ['Tell us the decision', 'Describe the choice you face and who it affects.'],
  ['Agree on the scope', 'Our project managers settle the question, the timeline and what the team needs from you.'],
  ['Research', 'Analysts study your operations and the outside evidence, then compare your options.'],
  ['Recommendation', 'The team presents its research and tells you what it would do.'],
]

function Offer() {
  return <>
    <section className="uc-doors" aria-label="Who we work with">
      <div>
        <h2>For organizations</h2>
        <p>Bring us a decision about how you employ or serve people with disabilities. A team of undergraduates studies it under student project managers and recommends what to do.</p>
        <Link className="uc-door" to="/consulting/contact">Propose a project</Link>
      </div>
      <div>
        <h2>For students</h2>
        <p>As an analyst you research a client’s question and present a recommendation with your team. Any U-M undergraduate can apply. Winter 2027 applications are not open yet.</p>
        <Link className="uc-door" to="/consulting/apply">Hear when applications open</Link>
      </div>
    </section>
    <section className="uc-rows" aria-labelledby="uc-questions">
      <h2 id="uc-questions">Questions we take</h2>
      <dl>{questions.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
    </section>
    <section className="uc-rows" aria-labelledby="uc-steps">
      <h2 id="uc-steps">How a project runs</h2>
      <ol>{steps.map(([title, text]) => <li key={title}><strong>{title}</strong><span>{text}</span></li>)}</ol>
      <p className="uc-limit">You receive research and recommendations. We do not provide legal advice or certify accessibility compliance.</p>
    </section>
  </>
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
    <p>A project might look at how a client hires, whether customers with disabilities can use what it sells or what it would cost to expand a program. The first one came out of our April talk with Lloyd Lewis of Arc Thrift Stores.</p>
    <p>Our work is research and advice from students. It is not legal advice or an accessibility certification.</p>
    <Link to="/consulting/work">Read about the Arc Thrift project</Link>
  </section>
  if (page === 'work') return <Projects standalone />
  if (page === 'apply') return <section className="uc-body">
    <h2>Joining the team</h2>
    <p>Applications for Winter 2027 are not open yet. When they open, every major and class year is welcome. Leave your name and we will email you.</p>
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
    <p>Businesses and nonprofits are welcome. Tell us what you are deciding, who it affects and when you need a recommendation.</p>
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
    {!page?<Scene program/>:page!=="work"&&page!=="team"?<PageHeading aside={subtitle}>{title}</PageHeading>:null}
    <nav className="program-nav" aria-label="Consulting"><NavLink to={home} end>Consulting</NavLink><Navigation/></nav>
    <div className="uc-campus">
      <Content page={page} />
      <div className="scene-links"><Link to="/consulting/contact">Propose a project</Link><Link to="/consulting/apply">{recruitment}</Link><a href="/consulting/photos.txt">Photo credits</a></div>
    </div>
  </>
}
