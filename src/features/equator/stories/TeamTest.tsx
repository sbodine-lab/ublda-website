import { useState } from "react";
import { runTeams, type Result } from "./teamModel";

/** Runs Page's experiment on a new random puzzle each time it is pressed. */
export function TeamTest({ onResult }: { onResult: (pick: number) => void }) {
  const [runs, setRuns] = useState<Result[]>([]);
  const last = runs.at(-1);
  const wins = runs.filter((r) => r.mixed > r.best).length;
  function run() {
    const result = runTeams();
    setRuns([...runs, result]);
    onResult(result.mixed > result.best ? 2 : 1);
  }
  return (
    <div className="story-choices">
      <div>
        <button type="button" onClick={run}>{last ? "Try a new puzzle" : "Run the experiment"}</button>
      </div>
      <div className="story-test" aria-live="polite">
        {last && (
          <>
            <dl>
              {([["Ten best solvers", last.best], ["Ten picked at random", last.mixed]] as const).map(([label, score]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{score.toFixed(1)}</dd>
                </div>
              ))}
            </dl>
            <p>The random team has won {wins} of {runs.length}.</p>
          </>
        )}
      </div>
    </div>
  );
}
