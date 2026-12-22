import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import "./teamGrid.css";

export type TeamPerson = {
  name: string;
  role: string;
  program?: string;
  linkedin?: string;
};

const photo = (name: string) =>
  `/team/${name.toLowerCase().replace(/['’]/g, "").replace(/\s+/g, "-")}.webp`;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join("");

function Portrait({ name }: { name: string }) {
  // A missing photo leaves the person's initials in the same frame.
  const [missing, setMissing] = useState(false);
  return (
    <span className="team-photo" aria-hidden="true">
      {missing ? (
        <span>{initials(name)}</span>
      ) : (
        <img
          src={photo(name)}
          width="800"
          height="800"
          loading="lazy"
          alt=""
          onError={() => setMissing(true)}
        />
      )}
    </span>
  );
}

export function TeamGrid({ people }: { people: TeamPerson[] }) {
  return (
    <ul className="team-grid">
      {people.map(({ name, role, program, linkedin }) => {
        const body = (
          <>
            <Portrait name={name} />
            <strong>
              {linkedin ? (
                <>
                  {name.slice(0, name.lastIndexOf(" ") + 1)}
                  <span className="team-last">
                    {name.slice(name.lastIndexOf(" ") + 1)}
                    <ArrowUpRight aria-hidden="true" />
                  </span>
                </>
              ) : (
                name
              )}
            </strong>
            <span className="team-role">{role}</span>
            {program && <span className="team-role">{program}</span>}
          </>
        );
        return (
          <li key={name}>
            {linkedin ? (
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
  );
}
