import { useEffect, useRef } from "react";

const FALLBACK = "snaber@umich.edu";
export const TRAP = "leave-empty";

/** A field people never see. Bots fill it in and are ignored. Its name means
    nothing to a browser, and the rest asks password managers to skip it. */
export function FormTrap() {
  return (
    <div className="sform-trap" aria-hidden="true">
      <label>
        Leave this empty
        <input name={TRAP} tabIndex={-1} autoComplete="off" data-1p-ignore data-bwignore data-lpignore="true" data-form-type="other" />
      </label>
    </div>
  );
}

/** Why a form didn't send. It comes into view under the button. */
export function FormProblem({ problem }: { problem: string }) {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (problem) line.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [problem]);
  return (
    <p className="sform-problem" role="alert" ref={line}>
      {problem && (
        <>
          {problem} {problem.includes("busy") ? "Try again in a few minutes or email" : "Try again or email"} <a href={`mailto:${FALLBACK}`}>{FALLBACK}</a>.
        </>
      )}
    </p>
  );
}
