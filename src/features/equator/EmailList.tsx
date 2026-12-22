import { useEffect, useId, useRef, useState } from "react";
import { emailListEntry, uniqnameProblem } from "../../lib/siteForms";
import { FormProblem, FormTrap } from "./FormParts";
import { useSend } from "./useSend";
import "./emailList.css";

/** One box for people who only want our emails. */
export function EmailList({ title }: { title: string }) {
  const id = useId();
  const { state, problem, send, clearProblem } = useSend("membership");
  const [uniqname, setUniqname] = useState("");
  const [error, setError] = useState("");
  const done = state === "done";
  const thanks = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (done) thanks.current?.focus();
  }, [done]);

  return (
    <div className="email-list">
      <form
        noValidate
        hidden={done}
        onSubmit={async (e) => {
          e.preventDefault();
          if (state === "sending") return;
          const form = e.currentTarget;
          const wrong = uniqnameProblem(uniqname);
          setError(wrong);
          if (wrong) return form.querySelector<HTMLInputElement>("[name=uniqname]")?.focus();
          const website = String(new FormData(form).get("website") ?? "");
          const turnedDown = await send({ ...emailListEntry(uniqname), website });
          if (turnedDown) setError(turnedDown.uniqname ?? "");
        }}
      >
        <label htmlFor={id}>{title}</label>
        <div className="email-list-row">
          <span className="email-list-box">
            <input
              id={id}
              name="uniqname"
              value={uniqname}
              onChange={(e) => {
                setUniqname(e.target.value.replace(/@umich\.edu\s*$/i, ""));
                setError("");
                clearProblem();
              }}
              placeholder="uniqname"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={!!error}
              aria-describedby={`${id}-at ${id}-error`}
            />
            <span id={`${id}-at`}>@umich.edu</span>
          </span>
          <button type="submit" aria-disabled={state === "sending"}>
            {state === "sending" ? "Adding" : "Add me"}
          </button>
        </div>
        <FormTrap />
        <p className="email-list-error" id={`${id}-error`} role="alert">{error}</p>
        {!error && problem && <FormProblem problem={problem} />}
      </form>
      <p className="email-list-done" ref={thanks} tabIndex={-1}>{done && "Thanks. We’ll add you to our email list."}</p>
    </div>
  );
}
