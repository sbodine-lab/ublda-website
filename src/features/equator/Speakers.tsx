import { useEffect, useRef, useState } from "react";
import { useMotionPaused } from "./motionPreference";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import "./speakers.css";

// Event roles and discussion topics follow UBLDA’s Dec. 3 program and member recap.
const panel = [
  {
    id: "page", name: "Scott E. Page",
    role: "Distinguished University Professor, U-M",
    bio: "Page studies how groups solve problems. In his opening remarks, he explained why a team can benefit from people who approach the same challenge in different ways. One person may see a solution everyone else missed.",
    url: "https://michiganross.umich.edu/faculty-research/faculty/scott-page",
  },
  {
    id: "bernstein", name: "Richard H. Bernstein",
    role: "Justice, Michigan Supreme Court",
    bio: "Bernstein was elected to the Michigan Supreme Court in 2014 as its first blind justice. He spoke about his advocacy for access at Michigan Stadium and his case involving Delta Air Lines.",
    url: "https://www.legislature.mi.gov/documents/2025-2026/michiganmanual/2025-MM-P0442-p0448.pdf#page=2",
  },
  {
    id: "joshi", name: "Aparna Joshi",
    role: "Professor of Business Administration, Michigan Ross",
    bio: "Joshi studies how differences between people become inequalities at work. She asked students to consider how unwritten social rules shape a manager’s impression of talent and what’s at stake when someone decides whether to disclose a disability.",
    url: "https://michiganross.umich.edu/faculty-research/faculty/aparna-joshi",
  },
  {
    id: "damon", name: "Zach Damon",
    role: "Filmmaker and disability rights advocate",
    bio: "Damon directed Resilience Revealed, a documentary about Ann Arbor’s disability rights movement. The film tells the stories of local advocates who changed the city. Damon also helped bring the panel together by connecting UBLDA with Justice Bernstein.",
    url: "https://filmfreeway.com/ResilienceRevealed",
  },
  {
    id: "wathore", name: "Rashi Wathore",
    role: "MBA student, Michigan Ross · BLDA",
    bio: "Wathore worked in audit and technology consulting before coming to Ross for her MBA. As a member of Business Leaders for Diverse Abilities, she brought an MBA student’s perspective on internships and disability at work.",
    url: "https://michiganross.umich.edu/ambassadors/rashi-wathore",
  },
];

const speakers = [
  ...panel.map((person) => ({
    ...person, photo: `/guests/${person.id}.webp`, date: "Dec 3, 2026",
    event: person.id === "page" ? "Opening remarks" : "Panelist",
    topic: "Disability, Business & Opportunity",
  })),
  {
    id: "lewis", name: "Lloyd Lewis", photo: "/guests/lewis.webp",
    date: "Apr 16, 2026", event: "Fireside chat", topic: "Employment at Arc Thrift Stores",
    role: "CEO, Arc Thrift Stores",
    bio: "Lewis joined us by video from Colorado to talk about employing people with intellectual and developmental disabilities in retail. That fall, UBLDA Consulting examined whether Arc could offer its classes on budgeting and other practical skills to learners nationwide.",
    url: "https://arcthrift.com/about",
  },
  {
    id: "parker", name: "Andrew Parker", photo: "/guests/parker.webp",
    date: "Mar 11, 2026", event: "Fireside chat", topic: "Building Nestidd",
    role: "Co-founder and CEO, Nestidd",
    bio: "Parker returned to Ross for our first fireside chat. After earning his BBA at Michigan and working in law and affordable housing, he co-founded Nestidd in 2017. He spoke about building a real estate company around the housing needs of people with intellectual and developmental disabilities.",
    url: "https://nestidd.com/team-member/andrew-parker/",
  },
];

const number = (value: number) => String(value).padStart(2, "0");

export function SpeakerGallery({ preview = false }: { preview?: boolean }) {
  const Heading = "h2";
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [person, setPerson] = useState(speakers[0]);
  const [first, setFirst] = useState(0);
  const [visible, setVisible] = useState(3);
  const paused = useMotionPaused();
  const last = speakers.length - visible;

  useEffect(() => {
    const row = track.current!;
    const update = () => {
      const step = row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
      if (step <= 0) return;
      const count = Math.max(1, Math.round(row.clientWidth / step));
      setVisible(count);
      setFirst(Math.max(0, Math.min(speakers.length - count, Math.round(row.scrollLeft / step))));
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update);
    update();
    return () => { observer.disconnect(); row.removeEventListener("scroll", update); };
  }, []);

  function move(index: number) {
    const row = track.current!;
    const destination = index < 0 ? last : index > last ? 0 : index;
    const left = row.children[destination].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
    row.scrollTo({ left, behavior: paused ? "instant" : "smooth" });
  }

  return (
    <section className="guest-gallery" data-tone="navy" id="our-work" aria-labelledby="guest-heading" aria-roledescription="carousel">
      <div className="guest-heading">
        <Heading id="guest-heading">Guest speakers</Heading>
        <div className="guest-controls">
          <button aria-label="Previous speaker" onClick={() => move(first - 1)}><ArrowLeft /></button>
          <span aria-live="polite" aria-atomic="true">{number(first+1)}{visible > 1 && "–" + number(first+visible)} / {number(speakers.length)}</span>
          <button aria-label="Next speaker" onClick={() => move(first + 1)}><ArrowRight /></button>
        </div>
      </div>
      <div className="guest-track" ref={track} onKeyDown={e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const cards = [...e.currentTarget.querySelectorAll("button")];
        const index = (cards.indexOf(e.target as HTMLButtonElement) + (e.key === "ArrowLeft" ? -1 : 1) + cards.length) % cards.length;
        cards[index].focus({ preventScroll: true });
        move(Math.min(index, last));
      }}>
        {speakers.map((speaker, index) => (
          <button className="guest-card" key={speaker.id} aria-haspopup="dialog" aria-label={`Read about ${speaker.name}, ${speaker.role}`}
            onClick={() => { setPerson(speaker); dialog.current?.showModal(); }}>
            <span className="guest-photo">
              <img src={speaker.photo} alt="" width="900" height="1125" decoding="async" loading={preview || index > 2 ? "lazy" : "eager"} />
              <span className="guest-peek" aria-hidden="true">
                <span className="guest-peek-tag">{speaker.event}</span>
                <span className="guest-peek-topic">{speaker.topic}</span>
                <span className="guest-peek-more">Read the profile <ArrowUpRight /></span>
              </span>
            </span>
            <span className="guest-date">{speaker.date}</span>
            <strong><span>{speaker.name}</span></strong>
            <span className="guest-role">{speaker.role}</span>
          </button>
        ))}
      </div>
      <div className="guest-progress" aria-hidden="true">
        {speakers.map(({ id }, i) => <span key={id} data-active={i >= first && i < first + visible} />)}
      </div>
      {preview && <Link className="guest-link" to="/speakers">Explore the speaker series <ArrowUpRight /></Link>}
      <dialog ref={dialog} className="guest-dialog" aria-labelledby="guest-name" onClick={e => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}>
        <div>
          <button aria-label="Close profile" onClick={() => dialog.current?.close()}><X /></button>
          <img src={person.photo} alt="" loading="lazy" decoding="async" />
          <div>
            <p>{person.event} · {person.date}</p>
            <h2 id="guest-name">{person.name}</h2>
            <p>{person.role}</p>
            <h3>{person.topic}</h3>
            <p>{person.bio}</p>
            <a href={person.url}>More about {person.name} <ArrowUpRight /></a>
          </div>
        </div>
      </dialog>
    </section>
  );
}

function SpeakerWindow(){
 const [index,setIndex]=useState(0)
 const guest=speakers[index]
 return <section className="speaker-window">
 <div className="window-sticky">
 <div className="window-color"/>
 <h1><span>Seven speakers</span><span>Three conversations</span></h1>
 <div className="window-words" aria-hidden="true">{speakers.map(s=><span key={s.id}>{s.name}</span>)}</div>
 <div className="window-profile">
 <span className="folio">Guest speakers</span>
 <div className="speaker-tabs">{speakers.map((s,i)=><button key={s.id} aria-pressed={index===i} onClick={()=>setIndex(i)}>{s.name}</button>)}</div>
 <div key={guest.id} aria-live="polite"><img src={guest.photo} alt=""/><p>{guest.bio}</p></div>
 </div></div></section>
}
export function Speakers() {
  return (
    <>
      <SpeakerWindow/>
      <SpeakerGallery />
      <section className="guest-panel" id="panel" data-tone="cream">
        <h2>Disability, Business &amp; Opportunity</h2>
        <div className="guest-intro">
          <time dateTime="2026-12-03">December 3, 2026</time>
          <div>
            <p>How do you decide whether to disclose a disability at work? After Professor Scott Page’s opening remarks, students put questions about hiring and workplace expectations to Justice Richard Bernstein, Professor Aparna Joshi, Zach Damon and Rashi Wathore.</p>
            <p>Students stayed for dinner and an open discussion about changes they could make in their own organizations. The Michigan Ross Office of Community, Culture and Belonging co-sponsored the evening.</p>
          </div>
        </div>
        <img className="guest-panel-photo" src="/guests/panel_room.webp" alt="A view from the audience at the December panel at Ross" width="1800" height="1013" loading="lazy" decoding="async" />
      </section>
      <section className="guest-chats" id="fireside" data-tone="gold">
        <h2>Fireside chats</h2>
        <div>
          <article id="lloyd-lewis">
            <time dateTime="2026-04-16">April 16, 2026</time>
            <h3>Lloyd Lewis</h3>
            <p>Lewis joined students at Ross by video from Colorado to discuss jobs for people with intellectual and developmental disabilities. By fall, seven UBLDA analysts were working with Arc Thrift on its employee education program.</p>
            <Link to="/consulting/work">Our work with Arc Thrift <ArrowUpRight /></Link>
          </article>
          <article id="andrew-parker">
            <time dateTime="2026-03-11">March 11, 2026</time>
            <h3>Andrew Parker</h3>
            <p>For our first fireside chat, Ross alum Andrew Parker came back to campus to talk about starting Nestidd and finding homes for people with intellectual and developmental disabilities.</p>
            <Link to="/events#andrew-parker-nestidd">Event details <ArrowUpRight /></Link>
          </article>
        </div>
      </section>
    </>
  );
}
