import { CONSULTANTS, LEADERS } from "../../lib/consultingTeam";
import { board } from "./content";
import { PageHeading } from "./PageHeading";
import { TeamGrid } from "./TeamGrid";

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
            <TeamGrid people={board} />
          </div>
        </section>
      )}
      <section className="ledger" id="consulting-team">
        <div>
          <h2>{program ? "Fall 2026" : "Consulting"}</h2>
          {!program && <p>Fall 2026</p>}
        </div>
        <div>
          <TeamGrid people={[...LEADERS, ...CONSULTANTS]} />
        </div>
      </section>
    </div>
  );
}
