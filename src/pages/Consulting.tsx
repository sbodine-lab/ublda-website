import { useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom'
import { CONTACT_MAILTO } from './consulting/content'
import { CONSULTANTS, LEADERS } from '../lib/consultingTeam'
import './consulting/Campus.css'

const home = '/consulting'
const recruitment = 'Winter 2027 recruitment'
const client = 'Our next engagement begins in Winter 2027.'
const team = 'Student analysts work under the guidance of student project managers.'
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
  ['Recruitment', '/consulting/apply'], ['Contact', '/consulting/contact'], ['UBLDA', '/'],
]

function Navigation() {
  return links.map(([label, path]) => <NavLink key={path} to={path} end>{label}</NavLink>)
}

// Phones held upright only show a narrow slice of each wide cover photo, so they
// get a 3:4 crop instead of the full desktop photo (about a fifth of the bytes).
const phonePortrait = '(max-width: 700px) and (orientation: portrait)'

function CampusImage({ photo, cover = false }: { photo: string, cover?: boolean }) {
  const priority = cover ? 'high' : 'low'
  if (photo === 'ross-courtyard') {
    return <picture>
      <source media={phonePortrait} srcSet="/consulting/ross-courtyard-mobile.webp" />
      <img className="uc-photo" src="/consulting/ross-courtyard.webp" alt="" fetchPriority={priority} />
    </picture>
  }
  const width = 3240
  return <picture>
    <source media={phonePortrait} srcSet={`/consulting/${photo}-mobile.webp`} />
    <img className="uc-photo" alt="" fetchPriority={priority}
      src={`/consulting/${photo}-${width}.webp`}
      srcSet={`/consulting/${photo}-1440.webp 1440w, /consulting/${photo}-${width}.webp ${width}w`}
      sizes="max(100vw, 135vh)" />
  </picture>
}

function Wordmark() {
  return <Link className="uc-brand" to={home} aria-label="UBLDA Consulting home">
    <span><img src="/logo-mark.svg" width="40" height="40" alt="" draggable="false" /></span>
    <span>UBLDA<small>CONSULTING</small></span>
  </Link>
}

function Header() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  return <header onKeyDown={e => {
    if (e.key === 'Escape' && open) {
      setOpen(false)
      toggle.current?.focus()
    }
  }} onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
  }}>
    <Wordmark />
    <button ref={toggle} aria-expanded={open} aria-controls="uc-menu" aria-label="Menu"
      onClick={() => setOpen(!open)}><span /></button>
    <nav id="uc-menu" aria-label="Consulting" data-open={open} onClick={() => setOpen(false)}><Navigation /></nav>
  </header>
}

function ArcStory({ standalone = false }: { standalone?: boolean }) {
  const Title = standalone ? 'h1' : 'h2'
  return <article className="uc-story" aria-labelledby="arc-title">
    <div className="uc-story-head">
      <Title id="arc-title">Could Arc University bring its classes online?</Title>
      <p>For more than a decade, Arc Thrift Stores has offered classes to its employees at work. In 2026, UBLDA took up the question of whether the program could reach learners nationwide.</p>
    </div>
    <figure>
      <img className="uc-portrait" src="/consulting/lewis-3600.webp"
        srcSet="/consulting/lewis-1600.webp 1600w, /consulting/lewis-3600.webp 3600w"
        sizes="100vw" width="3600" height="1500" loading={standalone ? 'eager' : 'lazy'}
        alt="Lloyd Lewis in a navy suit and purple tie" />
      <figcaption>Lloyd Lewis, president and CEO of Arc Thrift Stores. <span>Photo from Chicago Booth</span></figcaption>
    </figure>
    <div className="uc-prose">
      <p>Arc Thrift Stores sells donated goods to fund disability advocacy and operates dozens of stores in Colorado and New Mexico. About 600 of its employees have intellectual and developmental disabilities, according to president and CEO Lloyd Lewis.</p>
      <p>Since 2012, many of those employees have attended Arc University, a monthly program of classes held at work. Topics range from finance and transportation to photography and sign language.</p>
    </div>
    <figure className="uc-pair">
      <img src="/consulting/arc-store-1400.webp" srcSet="/consulting/arc-store-1400.webp 1400w, /consulting/arc-store-2400.webp 2400w" sizes="(max-width: 660px) 92vw, min(46vw, 713px)" width="2400" height="1800" loading="lazy" decoding="async" alt="A smiling Arc Thrift employee hangs bagged toys on a store display" />
      <img src="/consulting/arc-class.jpg" width="1600" height="1135" loading="lazy" decoding="async" alt="An instructor leads a class on social media safety" />
      <figcaption>At work and in class at Arc Thrift. <span>Photos from <a href="https://arcthrift.com/working-with-a-purpose">Arc Thrift Stores</a></span></figcaption>
    </figure>
    <div className="uc-prose">
      <p>Lewis asked whether the program could extend beyond Arc’s own stores. In fall 2026, a team of UBLDA analysts took on the business case for offering it online. The engagement concludes in December 2026.</p>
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
    <section className="uc-intro">
      <p>We advise businesses on accessibility and disability inclusion, and we partner with nonprofits that serve people with disabilities.</p>
      <p>UBLDA Consulting is the student consulting practice of Undergraduate Business Leaders for Diverse Abilities, a student organization affiliated with Michigan Ross.</p>
      <div className="uc-actions"><Link to="/consulting/practice">How we work</Link></div>
    </section>
    <Projects />
  </>
}

function Content({ page }: { page: Page }) {
  if (!page) return <Overview />
  if (page === 'team') return <section className="uc-team">
    <h1>Meet the Team</h1>
    <p>Fall 2026 · <Link to="/consulting/work">Arc Thrift Stores</Link></p>
    <div>
      <section>
        <h2>Project Managers</h2>
        <ul>{LEADERS.map(({ name, program }) => <li key={name}>{name} <i>{program}</i></li>)}</ul>
      </section>
      <section>
        <h2>Analysts</h2>
        <ul>{CONSULTANTS.map(({ name, program }) => <li key={name}>{name} <i>{program}</i></li>)}</ul>
      </section>
    </div>
    <Link to="/consulting/apply">Winter 2027 recruitment</Link>
  </section>
  if (page === 'practice') return <section className="uc-overview">
    <h2>Our work</h2>
    <p>Engagements may address hiring, the workplace, customer experience or new programs.</p>
    <p>We provide research and recommendations. We do not provide legal advice or certify accessibility compliance.</p>
    <Link to="/consulting/work">Arc Thrift Stores</Link>
    <div className="uc-process">
      <h2>Our approach</h2>
      <h3>Define</h3><p>We begin with the decision before you.</p>
      <h3>Research</h3><p>We evaluate the options against your goals.</p>
      <h3>Recommend</h3><p>We present a recommendation and its rationale.</p>
      <Link to="/consulting/contact">Propose a project</Link>
    </div>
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
    <p>Membership in the club and its events is open to all U-M students.</p>
    <Link to="/join">Join UBLDA</Link>
  </section>
  return <section className="uc-body">
    <h2>Propose a project</h2>
    <p>We welcome inquiries from businesses and nonprofits. Tell us about the decision your organization faces.</p>
    <a href={CONTACT_MAILTO}>Contact UBLDA Consulting</a>
    <h3>Project managers</h3>
    {LEADERS.map(person => <div key={person.email}>
      <h3>{person.name} <i>{person.program}</i></h3><p>{person.role}</p>
      <a href={`mailto:${person.email}`}>{person.email}</a>
    </div>)}
  </section>
}

function Footer() {
  return <footer>
    <div>
      <Wordmark />
      <Navigation />
      <div><Link to="/join">Join UBLDA</Link><a href={CONTACT_MAILTO}>Email us</a>
        <a href="/consulting/photos.txt">Photo credits</a></div>
    </div>
    <div><span>A student organization affiliated with Michigan Ross · Ann Arbor, MI</span><span>© {new Date().getFullYear()} UBLDA Consulting</span></div>
  </footer>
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
  const [title, subtitle, photo] = pages[page]
  return <div className="uc-campus">
    <Header key={page} />
    <main id="main-content" tabIndex={-1}>
      {photo && <section className="uc-cover">
        <CampusImage photo={photo} cover />
        <div className="uc-caption">
          <h1>{title}</h1>
          {page ? subtitle && <p>{subtitle}</p> : <div className="uc-actions"><Link to="/consulting/contact">Propose a project</Link><Link to="/consulting/apply">{subtitle}</Link></div>}
        </div>
      </section>}
      <Content page={page} />
    </main>
    <Footer />
  </div>
}
