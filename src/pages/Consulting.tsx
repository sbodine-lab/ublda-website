import { useLayoutEffect, useRef } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { SiteForm } from '../features/equator/SiteForm'
import { GuidedForm } from '../features/equator/GuidedForm'
import { RecruitingTimeline } from '../features/equator/Recruiting'
import '../features/equator/join.css'
import { Scene, Roster, PageHeading } from "../features/equator/Editions"
import { LEADERS } from '../lib/consultingTeam'
import './consulting/Campus.css'

const home = '/consulting'
const recruitment = 'Winter 2027 recruitment'
const client = 'Our Winter 2027 client is a large consumer brands company.'
const team = 'Analysts work under student project managers from the first research to the final recommendation.'
const pages = {
  '': ['UBLDA Consulting', recruitment, 'ross-courtyard'],
  practice: ['About Us', 'UBLDA Consulting is the club’s student team. It works with disability-forward organizations and with companies that want to be more accessible to employees and customers.', 'law-2'],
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

const question = 'Could Arc University reach a national audience?'
const summary = 'Arc Thrift Stores asked UBLDA to assess whether an online version of its employee education program could reach learners nationwide and cover its costs.'

function ArcStory() {
  return <article className="uc-story" aria-labelledby="arc-title">
    <div className="uc-story-head">
      <img className="arc-client" src="/consulting/logos/arc-thrift.svg" alt="Arc Thrift Stores"/><h1 id="arc-title">{question}</h1>
      <p>{summary}</p>
    </div>
    <figure className="arc-portrait">
      <div className="portrait-frame">
        <img src="/guests/lewis.webp" width="960" height="1200" alt="Lloyd Lewis" />
      </div>
      <figcaption>
        <span className="folio">Arc Thrift Stores</span>
        <h3 aria-level={2}>Lloyd Lewis</h3>
        <p>In April 2026, Arc’s president and CEO joined students at Michigan Ross by video to discuss employment in retail. The conversation led to our first consulting project.</p>
        <small>Photo from Chicago Booth</small>
      </figcaption>
    </figure>
    <div className="uc-prose">
      <p>Arc Thrift Stores runs dozens of stores and sells donated goods to fund disability advocacy. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
      <p>Since 2012, many of those employees have attended Arc University, a monthly program of classes held at work. Topics range from finance and transportation to photography and sign language.</p>
    </div>
    <a className="arc-book" href="https://arcthrift.com/university">
      <img src="/consulting/arc-graduates-192.webp" width="64" height="64" loading="lazy" alt="" style={{ objectFit: "cover" }} />
      Explore Arc University
      <span aria-hidden="true">↗</span>
    </a>
    <div className="uc-prose">
      <p>Seven UBLDA analysts took on the question in fall 2026. The project looks at how enrollment and funding would change the financial case for expansion and how the cost of live classes compares with recorded ones.</p>
      <Link to="/consulting/team">Meet the Team</Link>
    </div>
  </article>
}

function Projects() {
  return <>
    <ArcStory />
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
        <p>Disability-forward organizations can bring us any business question. Other companies can ask us how to make their workplace or products more accessible. A team of undergraduates under student project managers studies it and recommends what to do.</p>
        <Link className="uc-door" to="/consulting/contact">Propose a project</Link>
      </div>
      <div>
        <h2>For students</h2>
        <p>As an analyst you research a client’s question and present a recommendation with your team. Any U-M undergraduate can apply. Winter 2027 applications are not open yet.</p>
        <Link className="uc-door" to="/consulting/apply">Consulting interest form</Link>
      </div>
    </section>
}

function Overview() {
  return <>
    <Offer />
    <section className="uc-story" aria-labelledby="arc-title">
      <div className="uc-story-head">
        <img className="arc-client" src="/consulting/logos/arc-thrift.svg" alt="Arc Thrift Stores"/><h2 id="arc-title">{question}</h2>
        <p>{summary}</p>
      </div>
      <p className="uc-story-more"><Link className="uc-door" to="/consulting/work">Read about the project</Link></p>
    </section>
  </>
}

function Content({ page }: { page: Page }) {
  if (!page) return <Overview />
  if (page === 'team') return <Roster program />
  if (page === 'practice') return <section className="uc-overview">
    <h2>Our work</h2>
    <p>A disability-forward organization might ask us what it would cost to expand a program. Another company might ask whether its hiring works for people with disabilities.</p>
    <p>Our work is research and advice from students. It is not legal advice or an accessibility certification.</p>
    <Link to="/consulting/work">Read about the Arc Thrift project</Link>
  </section>
  if (page === 'work') return <Projects />
  if (page === 'apply') return <>
    <RecruitingTimeline />
    <section className="joinup-form" id="interest" aria-labelledby="interest-h">
      <h2 className="joinup-title" id="interest-h">Consulting interest form</h2>
      <p>Applications are not open yet. Undergraduates in every major and class year are welcome.</p>
      <GuidedForm id="consulting" />
    </section>
    <section className="uc-body">
      <h2>{recruitment.replace(' recruitment', '')} team</h2>
      <p>{client} {team}</p>
      <Link to="/consulting/work">See our projects</Link>
      <h3>Getting involved with UBLDA</h3>
      <p>You can join the club and come to events without being an analyst.</p>
      <Link to="/join">Join UBLDA</Link>
    </section>
  </>
  return <section className="uc-body">
    <h2>Propose a project</h2>
    <p>Businesses and nonprofits are welcome. Tell us the decision, who it affects and when you need an answer.</p>
    <div className="sform-card"><SiteForm id="partner" fixed={{ way: 'Propose a consulting project' }} /></div>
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
    {!page?<Scene/>:page!=="work"&&page!=="team"?<PageHeading aside={subtitle || undefined}>{title}</PageHeading>:null}
    <nav className="program-nav" data-first={page === "work" || page === "team"} aria-label="Consulting"><NavLink to={home} end>Consulting</NavLink><Navigation/></nav>
    <div className="uc-campus">
      <Content page={page} />
      <div className="scene-links">{page === 'practice' && <><Link to="/consulting/contact">Propose a project</Link><Link to="/consulting/apply">{recruitment}</Link></>}<a href="/consulting/photos.txt">Photo credits</a></div>
    </div>
  </>
}
