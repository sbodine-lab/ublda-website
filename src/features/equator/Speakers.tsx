import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { MorphLink } from "./MorphLink";
import { SpeakerCollage } from "./SpeakerCollage";
import { SpeakerFilm } from "./SpeakerFilm";
import { speakers, type Profile } from "./speakerProfiles";
import "./speakers.css";

const photo = (id: string) => `/guests/${id}.webp`;
const page = (id: string) => `/speakers/${id}`;

/* The collage above carries the faces. Photos of each evening are on its recap. */
const nights = [
  {
    title: "Disability, Business & Opportunity",
    date: "December 3, 2026",
    text: "Scott Page opened the evening. Richard Bernstein, Aparna Joshi, Zach Damon and Rashi Wathore then took students’ questions about hiring, disclosure and expectations at work.",
    to: "/events/december-panel",
  },
  {
    title: "Lloyd Lewis, Arc Thrift Stores",
    date: "April 16, 2026",
    text: "Lewis joined by video to explain how Arc employs hundreds of people with intellectual and developmental disabilities. The talk became our first consulting project.",
    to: "/events/arc-thrift",
  },
  {
    title: "Andrew Parker, Nestidd",
    date: "March 11, 2026",
    text: "Parker walked students through starting a company that provides housing for people with intellectual and developmental disabilities.",
    to: "/events/nestidd",
  },
];

export function Speakers() {
  const { hash } = useLocation();
  // Profiles used to live on this page as #page, #lewis and so on.
  const old = speakers.find((s) => s.id === hash.slice(1));
  if (old) return <Navigate to={page(old.id)} replace />;
  return (
    <>
      <SpeakerCollage />
      <section className="nights" id="panel" aria-label="Talks in 2026">
        {nights.map((n) => (
          <article key={n.to}>
            <Link to={n.to}>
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

/* A photo from the evening each person spoke, when there is a good one. */
const evening: Record<string, { image?: string; width?: number; height?: number; alt?: string; to: string }> = {
  page: { to: "/events/december-panel" },
  bernstein: { image: "/events/bernstein-group.webp", width: 2000, height: 1263, alt: "Richard Bernstein stands with Scott Page, Zach Damon and students after the December panel", to: "/events/december-panel" },
  joshi: { to: "/events/december-panel" },
  damon: { image: "/events/damon.webp", width: 1450, height: 1000, alt: "Zach Damon smiles between Richard Bernstein and Aparna Joshi", to: "/events/december-panel" },
  wathore: { to: "/events/december-panel" },
  lewis: { to: "/events/arc-thrift" },
  parker: { to: "/events/nestidd" },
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
      {person.film && <SpeakerFilm film={person.film} />}
      <div className="speaker-body">
        {person.chapters?.map(({ title, text }) => (
          <section key={title}>
            <h2>{title}</h2>
            <div>{text.map((p) => <p key={p}>{p}</p>)}</div>
          </section>
        )) ?? <section><h2>Work</h2><div>{person.story.map((p) => <p key={p}>{p}</p>)}</div></section>}
      </div>
      <section className={night.image ? "speaker-night" : "speaker-night is-plain"} aria-labelledby="night-title">
        {night.image && <img src={night.image} alt={night.alt} width={night.width} height={night.height} loading="lazy" decoding="async" />}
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
