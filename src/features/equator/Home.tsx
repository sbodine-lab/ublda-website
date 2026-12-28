import { useRef } from "react";
import { Play } from "lucide-react";
import { Link } from "react-router-dom";
import { BoardPhotos } from "./BoardPhotos";
import { FilmPlayer, FilmReel } from "./ClubFilm";
import { CoffeeChats } from "./CoffeeChats";
import { BLDA_URL } from "./content";
import { Conversations } from "./Conversations";
import { Extra } from "../../components/Extra";
import { HeroScene } from "./HeroScene";
import { SCENES, useScene } from "./heroScenes";
import { Growing } from "./HomeCommunity";
import { under } from "./sky/overhead";
import { useSky } from "./sky/useSky";
import { CareersAndSupport, WhatWeDo } from "./WhatWeDo";
import { WhyJoin } from "./WhyJoin";
import { YearSteps } from "./YearSteps";
import { MEET_THE_CLUBS } from "../../lib/recruiting";
import { useClock } from "../../lib/useClock";

/* This switch is for a film with sound. To show its card and player, add
   trailer.mp4, trailer-clean.mp4 and their posters, then set it to true. */
const FILM_READY = false;


/* Each figure is from the named source. Accenture reports an association
   across Disability Equality Index companies, not a cause. */
const PROOF = [
  ["1.3B", "people live with a significant disability. That is one in six of us.", "World Health Organization, 2022"],
  ["1.6×", "the revenue of peers, reported by companies that lead on disability inclusion.", "Accenture and Disability:IN, 2023"],
  ["2×", "the unemployment rate for Americans with a disability compared with those without.", "U.S. Bureau of Labor Statistics, 2025"],
];

export function Home() {
  const dialog = useRef<HTMLDialogElement>(null);
  const fair = useClock(MEET_THE_CLUBS.over) < MEET_THE_CLUBS.over;
  const scene = useScene();
  const sky = useSky(SCENES[scene].outdoors);
  // In daylight the glass is light and the words are navy.
  const light = scene === "day" ? " is-day" : under(sky);
  function watchFilm() {
    const player = dialog.current;
    const film = player?.querySelector("video");
    if (!player || !film) return;
    player.showModal();
    film.currentTime = 0;
    void film.play().catch(() => {});
  }
  return (
    <>
      {FILM_READY && <FilmPlayer dialog={dialog} />}
      <div className={"club-opening" + light}>
        <Extra><HeroScene key={scene} scene={scene} /></Extra>
        <div className="club-first">
          <section className="club-hero">
            <div>
              <h1>
                Making business{" "}
                <br />
                work for everyone.
              </h1>
              <p className="hero-what">
                We are Undergraduate Business Leaders for Diverse Abilities,
                Michigan Ross&rsquo;s undergraduate club for disability in business.{" "}
                <span className="hero-wide">
                  Meet founders and disability advocates, talk with peers about
                  hiring and work with clients through student consulting.
                </span>
              </p>
              <div className="film-actions">
                <Link className="club-btn" to="/join">
                  Join UBLDA
                </Link>
                <Link className="hero-second" to="/consulting">
                  <span className="hero-wide">Work with our consulting team</span>
                  <span className="hero-narrow">Our consulting team</span>
                </Link>
                {FILM_READY && (
                <button
                  className="watch-film"
                  aria-haspopup="dialog"
                  onClick={watchFilm}
                >
                  <Play size={16} fill="currentColor" /> Watch the film
                </button>
                )}
              </div>
              {fair && (
                <p className="hero-fair">
                  <Link to="/events#upcoming-events">Find us at {MEET_THE_CLUBS.name}, {MEET_THE_CLUBS.ours}</Link>
                </p>
              )}
            </div>
          </section>
        </div>
        <section className="club-why" id="our-story">
          <div id="intro">
            <h2 className="sr-only">Why UBLDA?</h2>
            <div className="club-story-copy">
              <p className="story-ask">We’ll be on both sides of the interview.</p>
              <p>
                Today we’re applying for internships. Soon we’ll help decide who gets hired.
                At UBLDA, students with and without disabilities examine the unwritten
                rules that shape whose talent we recognize.
              </p>
              <p className="story-blda">
                We are the undergraduate counterpart to{" "}
                <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>{" "}
                (BLDA), the Ross MBA club.
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="club-book">
        <WhatWeDo />
        <WhyJoin />
        {FILM_READY && <FilmReel onWatch={watchFilm} />}
        <section className="club-evidence" aria-labelledby="proof-title">
          <h2 id="proof-title" className={FILM_READY ? "sr-only" : undefined}>Why disability matters in business</h2>
          <div className="club-proof">
            {PROOF.map(([figure, claim, source]) => (
              <div key={figure}>
                <strong>{figure}</strong>
                <p>{claim}</p>
                <small>{source}</small>
              </div>
            ))}
          </div>
        </section>
        <BoardPhotos />
        <Conversations />
        <section id="capabilities" className="club-year">
          <div className="club-row">
            <h2>
              Our first year{" "}
              <br />
              <em>in review</em>
            </h2>
            <Link to="/events">View events</Link>
          </div>
          <YearSteps />
        </section>
        <CareersAndSupport />
      </div>
      <Growing />
      <CoffeeChats />
    </>
  );
}
