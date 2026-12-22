import { useEffect, useRef, useState } from "react";
import { useMotionPaused } from "./motionPreference";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { speakers, type Profile } from "./speakerProfiles";
import "./speakers.css";

const photo = (id: string) => `/guests/${id}.webp`;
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
              <img src={photo(speaker.id)} alt="" width="900" height="1125" decoding="async" loading={preview || index > 2 ? "lazy" : "eager"} />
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
          <img src={photo(person.id)} alt="" loading="lazy" decoding="async" />
          <div>
            <p>{person.event} · {person.date}</p>
            <h2 id="guest-name">{person.name}</h2>
            <p>{person.role}</p>
            <h3>{person.topic}</h3>
            <p>{person.short}</p>
            <Link to={`/speakers#${person.id}`}>Full profile and links <ArrowUpRight /></Link>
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
 <h1><span>Seven speakers</span><span>in 2026</span></h1>
 <div className="window-words" aria-hidden="true">{speakers.map(s=><span key={s.id}>{s.name}</span>)}</div>
 <div className="window-profile">
 <span className="folio">Guest speakers</span>
 <div className="speaker-tabs">{speakers.map((s,i)=><button key={s.id} aria-pressed={index===i} onClick={()=>setIndex(i)}>{s.name}</button>)}</div>
 <div key={guest.id} aria-live="polite"><img src={photo(guest.id)} alt=""/><p>{guest.short} <Link to={`#${guest.id}`}>Read the profile</Link></p></div>
 </div></div></section>
}
function SpeakerProfile({ person }: { person: Profile }) {
  return (
    <article className="profile" id={person.id} aria-labelledby={`${person.id}-name`}>
      <figure>
        <img src={photo(person.id)} alt={person.name} width="900" height="1125" loading="lazy" decoding="async" />
        <figcaption>{person.event} · {person.date}</figcaption>
      </figure>
      <div>
        <h2 id={`${person.id}-name`}>{person.name}</h2>
        <p className="profile-role">{person.fullRole ?? person.role}</p>
        {person.story.map((p) => <p key={p}>{p}</p>)}
        {person.numbers && (
          <dl>
            {person.numbers.map(([figure, label]) => (
              <div key={label}><dt>{label}</dt><dd>{figure}</dd></div>
            ))}
          </dl>
        )}
        <a className="profile-start" href={person.start.url}>
          <span><strong>{person.start.label}</strong>{person.start.why}</span>
          <ArrowUpRight aria-hidden="true" />
        </a>
        <ul aria-label={`Work by and about ${person.name}`}>
          {person.work.map((w) => (
            <li key={w.title}>
              <a href={w.url}>
                <small>{w.kind}</small>
                <span><strong>{w.title}</strong>{w.about}</span>
                <ArrowUpRight aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <details>
          <summary>Sources</summary>
          <p>{person.sources.map(([label, url], i) => <span key={url}>{i > 0 && ", "}<a href={url}>{label}</a></span>)}. Checked December 2026.</p>
        </details>
      </div>
    </article>
  );
}
export function Speakers() {
  return (
    <>
      <SpeakerWindow />
      <div className="profiles">
        {speakers.map((person) => <SpeakerProfile key={person.id} person={person} />)}
      </div>
      <section className="guest-panel" id="panel" data-tone="cream">
        <h2>Disability, Business &amp; Opportunity</h2>
        <div className="guest-intro">
          <time dateTime="2026-12-03">December 3, 2026</time>
          <div>
            <p>After Professor Scott Page’s opening remarks, students put questions about hiring, disclosure and expectations at work to Justice Richard Bernstein, Professor Aparna Joshi, Zach Damon and Rashi Wathore.</p>
            <p>Dinner and open discussion followed, with students talking about changes they could make in their own organizations. The Michigan Ross Office of Community, Culture and Belonging co-sponsored the evening.</p>
            <Link to="/events/december-panel">Read the recap <ArrowUpRight /></Link>
          </div>
        </div>
        <img className="guest-panel-photo" src="/guests/panel_room.webp" alt="A view from the audience at the December panel at Ross" width="1800" height="1013" loading="lazy" decoding="async" />
      </section>
      <section className="profile-invite" aria-label="Suggest or become a speaker">
        <h2>Who should we hear from next?</h2>
        <div>
          <Link className="club-btn" to="/contact?topic=speaker#write">Suggest a speaker</Link>
          <Link className="club-btn" to="/partnerships#write">Speak with our students</Link>
        </div>
      </section>
    </>
  );
}
