import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";
import { board } from "./content";
import { PageHeading } from "./PageHeading";
import { TeamGrid } from "./TeamGrid";

// On the club's team page the project managers appear once, on the board.
const boardWithProjects = board.map((person) =>
  LEADERS.some(({ name }) => name === person.name)
    ? { ...person, program: "Consulting project manager" }
    : person,
);

export function Roster({ program = false }: { program?: boolean }) {
  return (
    <div className="roster">
      {!program && <PageHeading>Our team</PageHeading>}
      {!program && (
        <section id="team" className="ledger">
          <div>
            <h2>Executive board</h2>
          </div>
          <div>
            <TeamGrid people={boardWithProjects} />
          </div>
        </section>
      )}
      <section className="ledger" id="consulting-team">
        <div>
          <h2>{program ? "Fall 2026" : "Consulting"}</h2>
          {!program && <p>Fall 2026</p>}
        </div>
        <div>
          <TeamGrid people={program ? [...LEADERS, ...CONSULTANTS] : CONSULTANTS} />
        </div>
      </section>
    </div>
  );
}
