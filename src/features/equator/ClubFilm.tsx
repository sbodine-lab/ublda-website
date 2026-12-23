import { useEffect, useRef } from "react";
import { Play, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useMotionPaused } from "./motionPreference";

export function FilmReel({ onWatch }: { onWatch: () => void }) {
  const paused = useMotionPaused();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = film.current;
    if (!el || paused) return;
    const observer = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? void el.play().catch(() => {}) : el.pause()),
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      el.pause();
    };
  }, [paused]);
  return (
    <section className="club-reel" aria-labelledby="reel-title">
      <div className="club-row">
        <div>
          <h2 id="reel-title">Watch our film</h2>
        </div>
        <button className="reel-link" onClick={onWatch}>
          Watch with sound
        </button>
      </div>
      <div className="reel-frame">
        {paused ? (
          <img src="/film/trailer-clean.jpg" alt="" />
        ) : (
          <video
            ref={film}
            poster="/film/trailer-clean.jpg"
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            src="/film/trailer-clean.mp4"
          />
        )}
        <button className="reel-pill" onClick={onWatch}>
          <i>
            <Play size={14} fill="currentColor" />
          </i>
          <span>Watch with sound · 0:36</span>
        </button>
      </div>
    </section>
  );
}

const FILM_LINES = [
  "July 26, 1990. President George H. W. Bush, signing the Americans with Disabilities Act: \u201cLet the shameful wall of exclusion finally come tumbling down.\u201d",
  "A brick wall falls and light comes through.",
  "One in six people on earth lives with a significant disability.",
  "Companies that lead on disability inclusion earned 28% more revenue.",
  "Teams that think differently can outperform teams of the best individuals.",
  "Join UBLDA.",
];

export function FilmPlayer({
  dialog,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
}) {
  const video = useRef<HTMLVideoElement>(null);
  return (
    <dialog
      ref={dialog}
      className="club-player"
      aria-label="UBLDA film"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      onClose={() => video.current?.pause()}
    >
      <div>
        <button aria-label="Close film" onClick={() => dialog.current?.close()}>
          <X />
        </button>
        <video
          ref={video}
          controls
          playsInline
          preload="none"
          poster="/film/trailer.jpg"
          aria-label="A 36 second UBLDA film with sound and on-screen text"
          src="/film/trailer.mp4"
        />
        <details>
          <summary>Film transcript</summary>
          <p>
            Real footage: the 1990 signing of the Americans with Disabilities
            Act (White House film, National Archives, public domain), licensed
            other U.S. government footage in the public domain, licensed stock
            clips from Pexels, and animation made by UBLDA in Blender. Music
            from Pixabay; sound effects are CC0.
          </p>
          {FILM_LINES.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p>
            Sources: National Archives transcript of the ADA signing remarks; World
            Health Organization, Global report on health equity for persons
            with disabilities (2022); Accenture, Getting to Equal (2018); Lu
            Hong and Scott E. Page, PNAS (2004).{" "}
            <Link to="/join">Join UBLDA</Link>
          </p>
        </details>
      </div>
    </dialog>
  );
}
