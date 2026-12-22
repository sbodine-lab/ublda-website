import { LinksPage } from "./LinksPage";
import {
  Contact,
  Membership,
  Partnerships,
  Roster,
  Scene,
  PageHeading,
} from "./Editions";
import Consulting from "../../pages/Consulting";
import {
  useEffect,
  useLayoutEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { Speakers, SpeakerGallery } from "./Speakers";
import { speakers } from "./speakerProfiles";
import { ClubHome, Header, Footer } from "./Club";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { UpcomingEvents, PastEvents } from "./EventSections";
import { EventPromo } from "./EventPromo";
import { MotionPreference, useDeviceReducedMotion } from "./motionPreference";
import "./equator.css";
import "./refinement.css";
import "./events.css";
import "./accessibility.css";
import "./mobile.css";
import "./library.css";
import "./club.css";
import { scrollScenes } from "./scrollScenes";
import { Resources } from "./Resources";
import { Opportunities } from "./Opportunities";
import "./motion.css";
import "./editions.css";
import "./grain.css";

gsap.registerPlugin(ScrollTrigger);
function Button({ to, children }: { to: string; children: ReactNode }) {
  const contents = (
    <>
      {children}
      <ArrowUpRight size={18} aria-hidden="true" />
    </>
  );
  return to.startsWith("/") ? (
    <Link className="eq-button" to={to}>
      {contents}
    </Link>
  ) : (
    <a className="eq-button" href={to}>
      {contents}
    </a>
  );
}
function EventsPage() {
  return (
    <>
      <div className="journal">
        <PageHeading>Events at Michigan Ross</PageHeading>
        <p>
          We hosted three events in 2026, two fireside chats and a panel. All
          U-M students are welcome.
        </p>
        <nav>
          <Link to="#upcoming-events">Upcoming</Link>
          <Link to="#past-events">Past events</Link>
          <Link to="/speakers">Speakers</Link>
        </nav>
        <h2>Recaps of our events</h2>
        <div className="journal-cards">
          {Object.entries(stories).map(([path, story]) => (
            <Link key={path} to={path}>
              <h3>{story.title}</h3>
              <p>{story.intro}</p>
              <span>{story.date}</span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </div>
      <UpcomingEvents />
      <PastEvents />
      <SpeakerGallery preview />
    </>
  );
}
function JoinPage() {
  return (
    <>
      <Membership />
      <section className="ledger">
        <div>
          <span className="folio">01</span>
          <h2>Membership questions</h2>
        </div>
        <div>
          {[
            [
              "What happens after I sign up?",
              "We add you to the member list and email you event invitations and club news.",
            ],
            [
              "Do I need to be a Ross student?",
              "No. Students from every school and major at the University of Michigan can join.",
            ],
            [
              "Do I need to have a disability?",
              "No. The club is for anyone interested in disability and business.",
            ],
            [
              "Can graduate students join?",
              "Yes. Membership is open to graduate students. The consulting program is for undergraduates.",
            ],
            [
              "Do I have to apply for consulting to join the club?",
              "No. Only students seeking an analyst role need to apply and interview.",
            ],
            [
              "How can I request accessibility support?",
              "Tell us through the contact page before the event, or email Samantha Naber at snaber@umich.edu.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <span aria-hidden="true">+</span>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
type Story = {
  title: string;
  date: string;
  /** Said once, on the events page and at the top of the recap. */
  intro: string;
  where: string;
  body: string[];
  heading: string;
  points: [title: string, text: string][];
  people: string[];
  photo: string;
  alt: string;
  next: [label: string, to: string];
};
const stories: Record<string, Story> = {
  "/events/december-panel": {
    title: "Who gets noticed?",
    date: "December 3, 2026",
    where: "Room R1210, Michigan Ross",
    intro:
      "A Michigan Supreme Court justice, a Ross professor, a filmmaker and an MBA student on hiring, disclosure and who managers see as talented.",
    body: [
      "Professor Scott E. Page opened the evening with remarks on why teams need people who approach a problem differently. A four-person panel followed.",
      "Over dinner, students kept talking about internships and whether to disclose a disability at work. The Michigan Ross Office of Community, Culture and Belonging co-sponsored the event.",
    ],
    heading: "What each speaker brought",
    points: [
      ["Justice Richard H. Bernstein", "His fight for accessible seating at Michigan Stadium and what the courts can do for disability rights."],
      ["Professor Aparna Joshi", "The unwritten rules managers use when they decide who has potential."],
      ["Zach Damon", "Ann Arbor’s disability rights movement, told through the people who led it in the documentary Resilience Revealed."],
      ["Rashi Wathore", "Internships and disability at work, from an MBA student who has worked in audit and technology consulting."],
    ],
    people: ["page", "bernstein", "joshi", "damon", "wathore"],
    photo: "panel_room",
    alt: "Students listening to the December panel in a Michigan Ross classroom",
    next: ["Browse internships and scholarships", "/opportunities"],
  },
  "/events/arc-thrift": {
    title: "Learning at work",
    date: "April 16, 2026",
    where: "Room R1240, Michigan Ross",
    intro:
      "The CEO of Arc Thrift Stores on running a retail company that employs hundreds of people with intellectual and developmental disabilities.",
    body: [
      "Lloyd Lewis joined us by video from Colorado. Students gathered at Ross to hear how the company employs people with disabilities and how selling donated goods pays for disability advocacy.",
      "The conversation continued after the event. It turned to Arc University, the monthly classes employees take at work, and became the first UBLDA Consulting project.",
    ],
    heading: "Worth knowing",
    points: [
      ["The company", "Arc Thrift Stores runs dozens of thrift stores. About 600 of its employees have intellectual and developmental disabilities, according to Lewis."],
      ["The classes", "Since 2012 employees have attended Arc University at work. Subjects run from finance and transportation to photography and sign language."],
      ["The question", "Could an online version reach people across the country and cover its costs? Seven UBLDA analysts took it on in fall 2026."],
    ],
    people: ["lewis"],
    photo: "lewis",
    alt: "Lloyd Lewis, CEO of Arc Thrift Stores",
    next: ["Read about the Arc Thrift project", "/consulting/work"],
  },
  "/events/nestidd": {
    title: "Building Nestidd",
    photo: "parker",
    alt: "Andrew Parker",
    date: "March 11, 2026",
    where: "Room B0560, Michigan Ross",
    intro:
      "A Ross alum returned for our first fireside chat to explain how he built a real estate company around housing for people with intellectual and developmental disabilities.",
    body: [
      "Andrew Parker graduated from the Ross BBA program and worked in law and affordable housing before he co-founded Nestidd in 2017. The company finds, adapts and manages homes for people with intellectual and developmental disabilities.",
      "Parker saw that the housing on offer was often poor or did not exist, and talked with students about turning that problem into a company.",
    ],
    heading: "Worth knowing",
    points: [
      ["The problem", "Many adults with intellectual and developmental disabilities have few places to live that suit them."],
      ["The business", "Nestidd adapts homes to what residents need and manages them for the long term."],
    ],
    people: ["parker"],
    next: ["Meet our other speakers", "/speakers"],
  },
};

function Recap({ path }: { path: string }) {
  const story = stories[path];
  const [label, to] = story.next;
  return (
    <>
      <PageHeading aside={story.intro}>{story.title}</PageHeading>
      <article className="eq-feature recap" data-tone="cream">
        <img src={`/guests/${story.photo}.webp`} alt={story.alt} />
        <div>
          <small>
            {story.date}
            <br />
            {story.where}
          </small>
          {story.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <h2>{story.heading}</h2>
          <dl>
            {story.points.map(([title, text]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <h2>{story.people.length > 1 ? "Read about the speakers" : "Read about the speaker"}</h2>
          <ul>
            {speakers
              .filter((person) => story.people.includes(person.id))
              .map((person) => (
                <li key={person.id}>
                  <Link to={`/speakers#${person.id}`}>
                    <img src={`/guests/${person.id}.webp`} alt="" loading="lazy" />
                    <span>
                      <strong>{person.name}</strong>
                      {person.role}
                    </span>
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
          </ul>
          <Button to={to}>{label}</Button>
          <Button to="/events">All events</Button>
        </div>
      </article>
    </>
  );
}

export default function EquatorSite() {
  const { pathname, hash, key: locationKey } = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const previousLocation = useRef(locationKey);
  const previousPathname = useRef(pathname);
  const systemMotion = useDeviceReducedMotion();
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem("ublda-motion-paused") === "true";
    } catch {
      return false;
    }
  });
  const motionPaused = paused || systemMotion;
  const samePageScrollBehavior = useEffectEvent(() =>
    motionPaused ? ("instant" as const) : ("smooth" as const),
  );
  const toggleMotion = () => {
    const next = !paused;
    setPaused(next);
    try {
      localStorage.setItem("ublda-motion-paused", String(next));
    } catch {
      /* The control still works when browser storage is unavailable. */
    }
  };
  const home = pathname === "/";
  useLayoutEffect(() => {
    if (motionPaused) return;
    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const clean = scrollScenes(root.current!);
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) =>
          gsap.from(el, {
            y: 24,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          }),
        );
        return clean;
      });
      return () => media.revert();
    }, root);
    return () => context.revert();
  }, [motionPaused, pathname]);
  useEffect(() => {
    const pageTitles: Record<string, string> = {
      "/": "UBLDA | Disability and Business at Michigan Ross",
      "/about": "About UBLDA",
      "/events": "Events | UBLDA",
      "/speakers": "Guest speakers | UBLDA",
      "/team": "Our team | UBLDA",
      "/join": "Join UBLDA",
      "/partnerships": "Partner with us | UBLDA",
      "/links": "Club links | UBLDA",
      "/contact": "Contact UBLDA",
      "/resources": "Disability resources at U-M | UBLDA",
      "/opportunities": "Opportunities | UBLDA",
    };
    if (!pathname.startsWith("/consulting"))
      document.title =
        pageTitles[pathname] ||
        (stories[pathname] ? stories[pathname].title + " | UBLDA" : "UBLDA");
    let disposed = false;
    const refresh = () => {
      if (!disposed) ScrollTrigger.refresh();
    };
    document.fonts.ready.then(refresh);
    return () => {
      disposed = true;
    };
  }, [home, pathname]);
  useEffect(() => {
    let disposed = false;
    let frame = 0;
    // Wait for page typography and its scroll measurements before following a
    // destination. A new history key also covers repeated clicks on the same URL.
    document.fonts.ready.then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(() => {
        if (disposed) return;
        let id = hash.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          /* Keep malformed fragments harmless. */
        }
        const target = id
          ? document.getElementById(id)
          : root.current?.querySelector<HTMLElement>("main");
        if (!target) return;
        // Animate intentional same-page navigation with the browser's own
        // interruptible scroll. New pages and reduced motion arrive immediately.
        const samePage =
          previousPathname.current === pathname &&
          previousLocation.current !== locationKey;
        const behavior = samePage ? samePageScrollBehavior() : "instant";
        if (hash) target.scrollIntoView({ behavior, block: "start" });
        else window.scrollTo({ top: 0, left: 0, behavior });
        if (hash || previousLocation.current !== locationKey) {
          const heading =
            id && id !== "main-content"
              ? target.querySelector<HTMLElement>("h1, h2, h3") || target
              : target;
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
        previousLocation.current = locationKey;
        previousPathname.current = pathname;
      });
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
    };
  }, [hash, pathname, locationKey]);
  let content: ReactNode;
  if (home) content = <ClubHome />;
  else if (pathname === "/about")
    content = (
      <>
        <Scene />
        <div className="scene-links">
          <Link to="/speakers">Meet our speakers</Link>
          <Link to="/join">Join UBLDA</Link>
        </div>
      </>
    );
  else if (pathname === "/team") content = <Roster />;
  else if (pathname.startsWith("/consulting")) content = <Consulting />;
  else if (pathname === "/speakers") content = <Speakers />;
  else if (pathname === "/partnerships") content = <Partnerships />;
  else if (stories[pathname]) content = <Recap path={pathname} />;
  else if (pathname === "/events") content = <EventsPage />;
  else if (pathname === "/join") content = <JoinPage />;
  else if (pathname === "/links") content = <LinksPage />;
  else if (pathname === "/contact") content = <Contact />;
  else if (pathname === "/resources") content = <Resources />;
  else if (pathname === "/opportunities") content = <Opportunities />;
  else content = null;
  return (
    <MotionPreference value={motionPaused}>
      <div
        ref={root}
        className="eq-site"
        data-header-tone="teal"
        data-nav-visible={!home}
        data-motion-paused={motionPaused}
      >
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          style={{ position: "absolute" }}
        >
          <defs>
          </defs>
        </svg>
        <a className="eq-skip" href="#main-content">
          Skip to content
        </a>
        <Header
          key={pathname}
          home={home}
          systemMotion={systemMotion}
          onToggleMotion={toggleMotion}
        />
        <main className={home ? "" : "edition"} id="main-content" tabIndex={-1}>
          {content}
        </main>
        <Footer />
        {!pathname.startsWith("/consulting") && <EventPromo />}
      </div>
    </MotionPreference>
  );
}
