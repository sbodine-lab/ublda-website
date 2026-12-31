import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { portraitStyle, teamPhoto } from "./content";
import { teamProfiles } from "./teamProfiles";
import "./teamGrid.css";

export type TeamPerson = {
  name: string;
  role: string;
  program?: string;
  linkedin?: string;
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("");

function Portrait({ name, sizes }: { name: string; sizes: string }) {
  // A missing photo leaves the person's initials in the same frame.
  const [missing, setMissing] = useState(false);
  return (
    <span className="team-photo" aria-hidden="true">
      {missing ? (
        <span>{initials(name)}</span>
      ) : (
        <img
          style={portraitStyle(name)} src={teamPhoto(name)}
          srcSet={`${teamPhoto(name, "medium/")} 400w, ${teamPhoto(name)} 800w`}
          sizes={sizes}
          width="800"
          height="800"
          loading="lazy"
          decoding="async"
          alt=""
          onError={() => setMissing(true)}
        />
      )}
    </span>
  );
}

const lastSpace = (name: string) => name.lastIndexOf(" ") + 1;

export function TeamGrid({ people }: { people: TeamPerson[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Selecting text and letting go outside the profile is not a press outside it.
  const pressed = useRef<EventTarget>(null);
  const [open, setOpen] = useState<number | null>(null);
  const withProfile = people.filter(({ name }) => teamProfiles[name]);
  const show = (name: string) => {
    // The card's contents have to exist before it opens, so focus lands inside.
    flushSync(() => setOpen(withProfile.findIndex((p) => p.name === name)));
    dialog.current?.showModal();
  };
  const step = (by: number) => {
    setOpen((i) => (i === null ? i : (i + by + withProfile.length) % withProfile.length));
    if (dialog.current) dialog.current.scrollTop = 0;
  };

  return (
    <>
      <ul className="team-grid">
        {people.map(({ name, role, program, linkedin }) => {
          const known = !!teamProfiles[name];
          const split = role.indexOf(" & ");
          const body = (
            <>
              <Portrait name={name} sizes="(max-width: 767px) 33vw, 210px" />
              <strong>
                {name.slice(0, lastSpace(name))}
                <span className="team-last">
                  {name.slice(lastSpace(name))}
                  {known ? <Plus aria-hidden="true" /> : linkedin && <ArrowUpRight aria-hidden="true" />}
                </span>
              </strong>
              <span className="team-role">
                {split < 0 ? role : (
                  <>{role.slice(0, split)}<br />{role.slice(split + 1)}</>
                )}
              </span>
              {program && <span className="team-role">{program}</span>}
            </>
          );
          return (
            <li key={name}>
              {known ? (
                <button type="button" aria-haspopup="dialog" onClick={() => show(name)}>
                  {body}
                </button>
              ) : linkedin ? (
                <a href={linkedin} target="_blank" rel="noreferrer">
                  {body}
                  <span className="eq-sr-only"> on LinkedIn (opens in a new tab)</span>
                </a>
              ) : (
                <div>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
      <dialog
        ref={dialog}
        className="team-profile"
        aria-labelledby="team-profile-h"
        onClose={() => {
          // The event arrives late, so someone else's profile may be open by now.
          if (!dialog.current?.open) setOpen(null);
        }}
        onPointerDown={(e) => { pressed.current = e.target; }}
        onClick={(e) => e.target === e.currentTarget && pressed.current === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {open !== null && (
          <article>
            <button type="button" className="team-close" aria-label="Close" onClick={() => dialog.current?.close()}>
              <X aria-hidden="true" />
            </button>
            <Portrait key={withProfile[open].name} name={withProfile[open].name} sizes="(max-width: 767px) 100vw, 520px" />
            <div className="team-story">
              <div aria-live="polite">
                <Story person={withProfile[open]} />
              </div>
              <div className="team-controls">
                <button type="button" aria-label="Previous person" onClick={() => step(-1)}>
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next person" onClick={() => step(1)}>
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        )}
      </dialog>
    </>
  );
}

function Story({ person: { name, role, program, linkedin } }: { person: TeamPerson }) {
  const { about, clubs, interests, next } = teamProfiles[name];
  return (
    <>
      <h2 id="team-profile-h">{name}</h2>
      <p className="team-role">
        {role}
        {program && (
          <>
            <br />
            {program}
          </>
        )}
      </p>
      <p className="team-about">{about}</p>
      {clubs.length > 0 && (
        <>
          <h3>Also involved in</h3>
          <ul>
            {clubs.map(([group, what]) => (
              <li key={group}>
                <b>{group}</b>
                <span>{what}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {interests && (
        <>
          <h3>Outside class</h3>
          <p>{interests}</p>
        </>
      )}
      {next && (
        <>
          <h3>What’s next</h3>
          <p>{next}</p>
        </>
      )}
      {linkedin && (
        <a href={linkedin} target="_blank" rel="noreferrer">
          LinkedIn
          <ArrowUpRight aria-hidden="true" />
          <span className="eq-sr-only"> profile for {name} (opens in a new tab)</span>
        </a>
      )}
    </>
  );
}
