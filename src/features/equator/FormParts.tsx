const FALLBACK = "snaber@umich.edu";

/** A field people never see. Bots fill it in and are ignored. */
export function FormTrap() {
  return (
    <div className="sform-trap" aria-hidden="true">
      <label>
        Leave this empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function FormProblem({ problem }: { problem: string }) {
  return (
    <p className="sform-problem" role="alert">
      {problem && (
        <>
          {problem} Try again or email <a href={`mailto:${FALLBACK}`}>{FALLBACK}</a>.
        </>
      )}
    </p>
  );
}
