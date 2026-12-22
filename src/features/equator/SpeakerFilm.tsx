import { FILM_URL } from "./content";
import type { Film } from "./speakerProfiles";

export function SpeakerFilm({ film }: { film: Film }) {
  return (
    <section className="speaker-film" aria-labelledby="film-title">
      <div>
        <h2 id="film-title">Watch {film.title}</h2>
        <p>{film.text}</p>
        <p>
          <a href={FILM_URL}>Read the transcript</a>
        </p>
        <p className="speaker-film-credit">
          Ann Arbor District Library, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA</a>
        </p>
      </div>
      <video controls playsInline preload="none" poster={film.poster} src={film.video} width="1920" height="1080" aria-label={film.title}>
        <a href={FILM_URL}>Watch {film.title}</a>
      </video>
    </section>
  );
}
