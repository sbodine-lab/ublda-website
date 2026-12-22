import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { MorphLink } from "./MorphLink";
import { useMotionPaused } from "./motionPreference";
import { speakers, type Profile } from "./speakerProfiles";
import "./speakers.css";

const photo = (id: string) => `/guests/${id}.webp`;
const page = (id: string) => `/speakers/${id}`;
const number = (value: number) => String(value).padStart(2, "0");

export function SpeakerGallery() {
  const track = useRef<HTMLDivElement>(null);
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
    <section className="guest-gallery" data-tone="navy" id="our-work" aria-labelledby="guest-heading">
      <div className="guest-heading">
        <h2 id="guest-heading">Guest speakers</h2>
        <div className="guest-controls">
          <button aria-label="Previous speaker" onClick={() => move(first - 1)}><ArrowLeft /></button>
          <span aria-live="polite" aria-atomic="true">{number(first + 1)}{visible > 1 && "–" + number(first + visible)} / {number(speakers.length)}</span>
          <button aria-label="Next speaker" onClick={() => move(first + 1)}><ArrowRight /></button>
        </div>
      </div>
      <div className="guest-track" ref={track}>
        {speakers.map((speaker) => (
          <MorphLink className="guest-card" key={speaker.id} to={page(speaker.id)}>
            <span className="guest-photo">
              <img src={photo(speaker.id)} alt="" width="900" height="1125" decoding="async" loading="lazy" />
            </span>
            <strong><span>{speaker.name}</span></strong>
            <span className="guest-role">{speaker.role}</span>
          </MorphLink>
        ))}
      </div>
    </section>
  );
}

/* The opening. One photograph of the December panel sits in an oval window.
   Scrolling opens the window, the photograph breaks into seven strips and each
   strip turns over to a speaker. The strips are the links to their pages.
   scrollScenes.ts drives it; without motion the strips simply stand in a row. */
function SpeakerStrips() {
  return (
    <section className="strips" aria-labelledby="strips-title">
      <div className="strips-stage">
        <h1 id="strips-title"><span>Guest</span><span>speakers</span></h1>
        <ul className="strips-row" style={{ "--count": speakers.length } as React.CSSProperties}>
          {speakers.map((s, i) => (
            <li key={s.id} style={{ "--i": i } as React.CSSProperties}>
              <MorphLink to={page(s.id)}>
                <span className="strip-turn">
                  <span className="strip-front" aria-hidden="true" />
                  <span className="strip-back"><img src={photo(s.id)} alt="" width="900" height="1125" decoding="async" /></span>
                </span>
                <span className="strip-label">
                  <strong>{s.name}</strong>
                  <small>{s.role}</small>
                </span>
              </MorphLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const nights = [
  {
    title: "Disability, Business & Opportunity",
    date: "December 3, 2026",
    text: "Scott Page opened the evening. Richard Bernstein, Aparna Joshi, Zach Damon and Rashi Wathore then took students’ questions about hiring, disclosure and expectations at work.",
    to: "/events/december-panel",
    image: "/events/panel-wide.webp", width: 2880, height: 1200,
    alt: "Panelists talk at the front of a Ross classroom as students listen",
  },
  {
    title: "Lloyd Lewis, Arc Thrift Stores",
    date: "April 16, 2026",
    text: "Lewis joined by video to explain how Arc employs hundreds of people with intellectual and developmental disabilities. The talk became our first consulting project.",
    to: "/events/arc-thrift",
    image: "/events/after-lewis-close.webp", width: 1600, height: 1067,
    alt: "Students together after the fireside chat with Lloyd Lewis",
  },
  {
    title: "Andrew Parker, Nestidd",
    date: "March 11, 2026",
    text: "Parker walked students through starting a company that provides housing for people with intellectual and developmental disabilities.",
    to: "/events/nestidd",
    image: "/events/parker-crowd.webp", width: 1605, height: 1067,
    alt: "Students watch Andrew Parker on a classroom screen",
  },
];

export function Speakers() {
  const { hash } = useLocation();
  // Profiles used to live on this page as #page, #lewis and so on.
  const old = speakers.find((s) => s.id === hash.slice(1));
  if (old) return <Navigate to={page(old.id)} replace />;
  return (
    <>
      <SpeakerStrips />
      <section className="nights" id="panel" aria-label="Talks in 2026">
        {nights.map((n) => (
          <article key={n.to}>
            <Link to={n.to}>
              <span className="night-photo"><img src={n.image} alt={n.alt} width={n.width} height={n.height} loading="lazy" decoding="async" /></span>
              <time>{n.date}</time>
              <h2>{n.title}</h2>
              <p>{n.text}</p>
            </Link>
          </article>
        ))}
      </section>
      <section className="profile-invite" aria-label="Suggest or become a speaker">
        <h2>Who should we hear from next?</h2>
        <div>
          <Link className="club-btn" to="/contact?topic=speaker#write">Suggest a speaker</Link>
          <Link className="club-btn" to="/partnerships#write">Speak at Ross</Link>
        </div>
      </section>
    </>
  );
}

/* A photo from the evening each person spoke. */
const evening: Record<string, { image: string; width: number; height: number; alt: string; to: string }> = {
  page: { image: "/events/page-panel.webp", width: 1862, height: 1135, alt: "Scott Page holds a microphone beside Aparna Joshi and Zach Damon at the December panel", to: "/events/december-panel" },
  bernstein: { image: "/events/bernstein-group.webp", width: 2000, height: 1263, alt: "Richard Bernstein stands with Scott Page, Zach Damon and students after the December panel", to: "/events/december-panel" },
  joshi: { image: "/events/joshi-panel.webp", width: 1413, height: 785, alt: "Aparna Joshi answers a student at the December panel", to: "/events/december-panel" },
  damon: { image: "/events/damon.webp", width: 1450, height: 1000, alt: "Zach Damon smiles between Richard Bernstein and Aparna Joshi", to: "/events/december-panel" },
  wathore: { image: "/events/wathore.webp", width: 1450, height: 822, alt: "Rashi Wathore speaks on the panel beside Richard Bernstein", to: "/events/december-panel" },
  lewis: { image: "/events/after-lewis-close.webp", width: 1600, height: 1067, alt: "Students together after the fireside chat with Lloyd Lewis", to: "/events/arc-thrift" },
  parker: { image: "/events/parker-crowd.webp", width: 1605, height: 1067, alt: "Students watch Andrew Parker on a classroom screen", to: "/events/nestidd" },
};

export function SpeakerPage({ id }: { id: string }) {
  const index = speakers.findIndex((s) => s.id === id);
  const person: Profile = speakers[index];
  const night = evening[id];
  const { watch } = person;
  const work = watch && !person.work.some((w) => w.url === watch.url)
    ? [{ kind: "Watch", title: watch.title, about: "", url: watch.url }, ...person.work]
    : person.work;
  const before = speakers[(index + speakers.length - 1) % speakers.length];
  const after = speakers[(index + 1) % speakers.length];
  return (
    <article className="speaker" aria-labelledby="speaker-name">
      <header className="speaker-head">
        <div>
          <Link className="speaker-back" to="/speakers"><ArrowLeft aria-hidden="true" /> Guest speakers</Link>
          <h1 id="speaker-name">{person.name}</h1>
          <p className="speaker-role">{person.fullRole ?? person.role}</p>
          <p className="speaker-lead">{person.lead ?? person.short}</p>
        </div>
        <img key={id} data-morph style={{ viewTransitionName: "speaker-photo" }} src={photo(id)} alt={person.name} width="900" height="1125" fetchPriority="high" />
      </header>
      {person.numbers && (
        <dl className="speaker-numbers">
          {person.numbers.map(([figure, label]) => (
            <div key={label}><dt>{label}</dt><dd>{figure}</dd></div>
          ))}
        </dl>
      )}
      <div className="speaker-body">
        {person.chapters?.map(({ title, text }) => (
          <section key={title}>
            <h2>{title}</h2>
            <div>{text.map((p) => <p key={p}>{p}</p>)}</div>
          </section>
        )) ?? <section><h2>Work</h2><div>{person.story.map((p) => <p key={p}>{p}</p>)}</div></section>}
      </div>
      <section className="speaker-night" aria-labelledby="night-title">
        <img src={night.image} alt={night.alt} width={night.width} height={night.height} loading="lazy" decoding="async" />
        <div>
          <h2 id="night-title">At UBLDA</h2>
          <time>{person.date}</time>
          {person.atUblda && <p>{person.atUblda}</p>}
          <Link to={night.to}>Event recap <ArrowUpRight aria-hidden="true" /></Link>
        </div>
      </section>
      <section className="speaker-work" aria-labelledby="work-title">
        <h2 id="work-title">{person.name.split(" ").at(-1)}’s work</h2>
        <div>
          <a className="speaker-start" href={person.start.url}>
            <span><small>Start here</small><strong>{person.start.label}</strong>{person.start.why}</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
          <ul>
            {work.map((w) => (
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
            <p>{person.sources.map(([label, url], i) => <span key={url}>{i > 0 && ", "}<a href={url}>{label}</a></span>)}.</p>
          </details>
        </div>
      </section>
      <nav className="speaker-next" aria-label="More speakers">
        {[before, after].map((s, i) => (
          <MorphLink key={s.id} to={page(s.id)}>
            <img src={photo(s.id)} alt="" width="900" height="1125" loading="lazy" decoding="async" />
            <span><small>{i ? "Next" : "Previous"}</small><strong>{s.name}</strong>{s.role}</span>
          </MorphLink>
        ))}
      </nav>
    </article>
  );
}
