import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { checkForm, countWords, siteForms, type Field, type SiteFormId, type Values } from "../../lib/siteForms";
import { BLDA_URL } from "./content";
import { FormProblem, FormTrap } from "./FormParts";
import { useMotionPaused } from "./motionPreference";
import { useSend } from "./useSend";
import "./siteForm.css";
import "./guidedForm.css";

/** Asks a question or two at a time while a card fills in beside it. Options
    are buttons, so choosing one can move on without surprising anyone who
    explores a radio group with the arrow keys. */
export function GuidedForm({ id, start = {}, onChange }: { id: "membership" | "consulting"; start?: Values; onChange?: (values: Values) => void }) {
  const spec = siteForms[id];
  const steps = spec.steps!;
  const uid = useId();
  const root = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const paused = useMotionPaused();
  const [values, setValues] = useState<Values>(start);
  const [at, setAt] = useState(0);
  /** Other was chosen on this step. */
  const [other, setOther] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, problem, send, clearProblem } = useSend(id);
  const step = steps[at];
  const fields = step.fields.map((name) => spec.fields.find((f) => f.name === name)!);
  const last = at === steps.length - 1;
  // Graduate students can hear about events. Their club is BLDA.
  const graduate = id === "membership" && values.year === "Graduate";
  const tapped = fields.length === 1 && fields[0].kind === "choice";

  // After a move, typing questions put the cursor in the field and tap
  // questions put focus on the question.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    const typing = !tapped && !fields[0].picks;
    root.current?.querySelector<HTMLElement>(typing ? "input:not([name=website]), textarea" : "h2")?.focus({ preventScroll: true });
    // Steps differ in height, so bring the top of the question back into view.
    const top = root.current!.getBoundingClientRect().top;
    if (top < 84 || top > innerHeight * 0.6) scrollBy({ top: top - 96, behavior: paused ? "instant" : "smooth" });
  });
  useEffect(() => {
    if (state === "done") done.current?.focus({ preventScroll: true });
    if (state === "done") done.current?.closest(".guided")?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [state]);

  const go = (to: number) => {
    moved.current = true;
    setOther(false);
    setAt(to);
  };
  const set = (name: string, value: string) => {
    const next = { ...values, [name]: value };
    setValues(next);
    onChange?.(next);
    if (errors[name]) setErrors(Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name)));
  };
  const point = (found: Record<string, string>) => {
    setErrors(found);
    const index = steps.findIndex((s) => s.fields.some((f) => found[f]));
    if (index < 0) return;
    if (index !== at) return go(index);
    const first = step.fields.find((f) => found[f]);
    root.current?.querySelector<HTMLElement>(`[name="${first}"], [data-options="${first}"] button`)?.focus();
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    clearProblem();
    const found = checkForm(spec, values);
    const here = Object.fromEntries(Object.entries(found).filter(([key]) => step.fields.includes(key)));
    if (Object.keys(here).length) return point(here);
    if (!last) return go(at + 1);
    if (Object.keys(found).length) return point(found);
    setErrors({});
    const trap = new FormData(e.currentTarget).get("website");
    const refused = await send({ ...values, website: String(trap ?? "") });
    if (refused) point(refused);
  }

  const first = (values.name ?? "").trim().split(/\s+/)[0];
  return (
    <div className="guided" data-done={state === "done"}>
      <div className="guided-stage" aria-hidden="true">
        <MemberCard id={id} values={values} done={state === "done"} />
      </div>
      {state === "done" ? (
        <div className="guided-body guided-done">
          <h2 ref={done} tabIndex={-1}>
            Thanks, {first}.
          </h2>
          <p>{graduate ? "You’re on the list for event invitations." : spec.doneTitle}</p>
          <ul>
            {spec.next.map(([label, to]) => (
              <li key={to}>
                <Link to={to}>
                  {label} <ArrowUpRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <form className="guided-body" ref={root} onSubmit={submit} noValidate aria-label={id === "consulting" ? "Consulting interest form" : "Join UBLDA"}>
          <div className="guided-top">
            {at > 0 && (
              <button type="button" className="guided-back" onClick={() => go(at - 1)} disabled={state === "sending"}>
                <ArrowLeft aria-hidden="true" /> Back
              </button>
            )}
            <p>
              Step {at + 1} of {steps.length}
            </p>
            <span className="guided-bar" aria-hidden="true">
              {steps.map((s, i) => (
                <i key={s.title} data-full={i <= at} />
              ))}
            </span>
          </div>
          <div className="guided-step" key={step.title}>
            <h2 tabIndex={-1} id={`${uid}-q`}>
              {step.title}
            </h2>
            {step.note && <p className="guided-note">{step.note}</p>}
            {fields.map((f) => (
              <Answer key={f.name} f={f} id={`${uid}-${f.name}`} heading={`${uid}-q`} alone={fields.length === 1} value={values[f.name] ?? ""} error={errors[f.name]}
                set={(value) => set(f.name, value)}
                other={other} onOther={() => {
                  if (f.picks?.includes(values[f.name])) set(f.name, "");
                  setOther(true);
                }}
                pick={(value) => {
                  set(f.name, value);
                  if (id === "membership" && value === "Graduate") return;
                  if (!last && fields.length === 1) go(at + 1);
                }} />
            ))}
          </div>
          {step.fields.includes("year") && (
            <div className="guided-grad" role="status">
              {graduate && (
                <p>
                  Our events are open to you. To get more involved, join{" "}
                  <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>, the club for Ross MBA students.
                </p>
              )}
            </div>
          )}
          <FormTrap />
          {(!(tapped || fields[0].picks) || last || values[step.fields[0]] || other) && (
            <button type="submit" className="guided-next" aria-disabled={state === "sending"}>
              {state === "sending" ? "Sending" : graduate && (last || at === 0) ? "Get event invitations" : last ? spec.submit : "Next"}
              {!last && <ArrowRight aria-hidden="true" />}
            </button>
          )}
          <p className="sr-only" role="status">{state === "sending" && "Sending"}</p>
          <FormProblem problem={problem} />
        </form>
      )}
    </div>
  );
}

function Answer({ f, id, heading, alone, value, error, set, pick, other, onOther }: { f: Field; id: string; heading: string; alone: boolean; value: string; error?: string; set: (value: string) => void; pick: (value: string) => void; other: boolean; onOther: () => void }) {
  const options = f.kind === "choice" ? f.options : f.picks;
  // A typed major from an earlier visit to this step keeps the box open.
  const typing = !f.picks || other || (!!value && !f.picks.includes(value));
  const about = [f.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { id, name: f.name, value, required: f.required, autoComplete: f.autoComplete, "aria-invalid": error ? true : undefined, "aria-describedby": about };
  return (
    <div className="guided-answer">
      {options && (
        <div className="guided-options" role="group" aria-labelledby={heading} data-options={f.name} data-many={options.length > 8}>
          {options.map((o) => (
            <button key={o} type="button" aria-pressed={value === o} onClick={() => pick(o)}>
              {o}
              <Check aria-hidden="true" />
            </button>
          ))}
          {f.picks && (
            <button type="button" aria-pressed={typing} onClick={onOther}>
              Other
              <Check aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {f.kind !== "choice" && typing && (
        <>
          <label htmlFor={id} className={alone && !f.picks ? "sr-only" : undefined}>
            {f.label}
            {!f.required && " (optional)"}
          </label>
          {f.kind === "textarea" ? (
            <textarea {...shared} rows={6} maxLength={4000} onChange={(e) => set(e.target.value)} />
          ) : (
            <input {...shared} type={f.kind ?? "text"} maxLength={f.kind === "url" ? 400 : 200} onChange={(e) => set(e.target.value)}
              autoFocus={other} autoCapitalize={f.name === "uniqname" ? "none" : undefined} spellCheck={f.name === "uniqname" ? false : undefined} />
          )}
        </>
      )}
      {f.words && <span className="sform-hint">{countWords(value)} of {f.words} words</span>}
      {f.hint && <span className="sform-hint" id={`${id}-hint`}>{f.hint}</span>}
      {error && <span className="sform-error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  );
}

/** A picture of the answers so far. The year picks its colour and the school
    or major its shape. */
const tones = ["First-year", "Sophomore", "Junior", "Senior", "Graduate"];
const shapes = ["arch", "circle", "leaf", "drop"];
function MemberCard({ id, values, done }: { id: SiteFormId; values: Values; done: boolean }) {
  const name = (values.name ?? "").trim();
  const place = (values.school ?? "") && id === "membership" ? values.school : id === "consulting" ? (values.major ?? "").trim() : "";
  const initials = name.split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase();
  const shape = place ? shapes[[...place].reduce((sum, c) => sum + c.charCodeAt(0), 0) % shapes.length] : "arch";
  return (
    <div className="mcard" data-tone={tones.indexOf(values.year ?? "")} data-shape={shape} data-done={done}>
      <div className="mcard-top">
        <img src="/logo-mark.svg" alt="" />
        <span>{id === "consulting" ? "UBLDA Consulting" : "UBLDA"}</span>
      </div>
      <div className="mcard-shape">
        <b key={initials}>{initials || <img src="/logo-mark.svg" alt="" />}</b>
      </div>
      <div className="mcard-words">
        <strong data-empty={!name}>{name || "Your name"}</strong>
        <span data-empty={!values.year}>{values.year || "Year"}</span>
        <span data-empty={!place}>{place || (id === "consulting" ? "Major" : "School")}</span>
      </div>
      <i className="mcard-check">
        <Check />
      </i>
    </div>
  );
}
