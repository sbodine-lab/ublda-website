import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { checkForm, countWords, siteForms, type Field, type SiteFormId, type Values } from "../../lib/siteForms";
import { FormProblem, FormTrap } from "./FormParts";
import { useMotionPaused } from "./motionPreference";
import { useSend } from "./useSend";
import { Welcome } from "./Welcome";
import "./siteForm.css";
import "./guidedForm.css";

/** The join and consulting forms. A card for the person appears once they
    start typing, in space that is already set aside for it. */
export function GuidedForm({ id, title, note, start = {}, onChange }: { id: "membership" | "consulting"; title: string; note: ReactNode; start?: Values; onChange?: (values: Values) => void }) {
  const spec = siteForms[id];
  const steps = spec.steps!;
  const uid = useId();
  const root = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const paused = useMotionPaused();
  const [values, setValues] = useState<Values>(start);
  const [begun, setBegun] = useState(() => Object.values(start).some(Boolean));
  const [at, setAt] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, problem, send, clearProblem } = useSend(id);
  const step = steps[at];
  const fields = step.fields.map((name) => spec.fields.find((f) => f.name === name)!);
  const last = at === steps.length - 1;

  // After a move the cursor goes to the first question.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    root.current?.querySelector<HTMLElement>("input:not([name=website]), textarea")?.focus({ preventScroll: true });
    const top = root.current!.getBoundingClientRect().top;
    if (top < 84 || top > innerHeight * 0.6) scrollBy({ top: top - 96, behavior: paused ? "instant" : "smooth" });
  });
  useEffect(() => {
    if (state !== "done") return;
    done.current?.focus({ preventScroll: true });
    done.current?.closest(".guided")?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [state]);

  const go = (to: number) => {
    moved.current = true;
    setAt(to);
  };
  const set = (name: string, value: string) => {
    const next = { ...values, [name]: value };
    setValues(next);
    setBegun(true);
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
    // Only what this form asks for. Someone may have started the other one.
    const asked = Object.fromEntries(spec.fields.map((f) => [f.name, values[f.name] ?? ""]));
    const refused = await send({ ...asked, website: String(trap ?? "") });
    if (refused) point(refused);
  }

  const first = (values.name ?? "").trim().split(/\s+/)[0];
  const links = (
    <ul className="guided-links">
      {spec.next.map(([label, to]) => (
        <li key={to}>
          <Link to={to}>
            {label} <ArrowUpRight aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
  if (state === "done" && id === "membership")
    return (
      <Welcome name={first} note={spec.doneTitle}>
        {links}
      </Welcome>
    );
  return (
    <div className="guided" data-form={id} data-begun={begun} data-done={state === "done"}>
      {state !== "done" && (
        <div className="guided-head">
          <h2 id={`${uid}-h`}>{title}</h2>
          <p>{note}</p>
        </div>
      )}
      {begun && (
        <div className="guided-stage" aria-hidden="true">
          <MemberCard id={id} values={values} done={state === "done"} />
        </div>
      )}
      {state === "done" ? (
        <div className="guided-body guided-done">
          <h2 ref={done} tabIndex={-1}>
            Thanks, {first}.
          </h2>
          <p>{spec.doneTitle}</p>
          {links}
        </div>
      ) : (
        <form className="guided-body" ref={root} onSubmit={submit} noValidate aria-labelledby={`${uid}-h`}>
          {steps.length > 1 && (
            <div className="guided-top">
              {at > 0 && (
                <button type="button" onClick={() => go(at - 1)} disabled={state === "sending"}>
                  <ArrowLeft aria-hidden="true" /> Back
                </button>
              )}
              <p>
                Step {at + 1} of {steps.length}
              </p>
            </div>
          )}
          {step.title && <h3>{step.title}</h3>}
          <div className="guided-fields" key={at}>
            {fields.map((f) => (
              <Answer key={f.name} f={f} id={`${uid}-${f.name}`} titled={!!step.title} value={values[f.name] ?? ""} error={errors[f.name]} set={(value) => set(f.name, value)} />
            ))}
          </div>
          <FormTrap />
          <button type="submit" className="guided-next" aria-disabled={state === "sending"}>
            {state === "sending" ? "Sending" : last ? spec.submit : "Next"}
          </button>
          <p className="sr-only" role="status">{state === "sending" && "Sending"}</p>
          <FormProblem problem={problem} />
        </form>
      )}
    </div>
  );
}

function Answer({ f, id, titled, value, error, set }: { f: Field; id: string; titled: boolean; value: string; error?: string; set: (value: string) => void }) {
  const about = [f.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { id, name: f.name, value, required: f.required, autoComplete: f.autoComplete, "aria-invalid": error ? true : undefined, "aria-describedby": about };
  const uniqname = f.name === "uniqname";
  return (
    <div className="guided-answer" data-field={f.name}>
      {f.kind === "choice" ? (
        <>
          <span className="guided-label" id={`${id}-label`}>{f.label}</span>
          <div className="guided-options" role="group" aria-labelledby={`${id}-label`} data-options={f.name}>
            {f.options!.map((o) => (
              <button key={o} type="button" aria-pressed={value === o} onClick={() => set(o)}>
                {o}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <label htmlFor={id} className={titled ? "sr-only" : "guided-label"}>
            {f.label}
            {!f.required && " (optional)"}
          </label>
          {f.kind === "textarea" ? (
            <textarea {...shared} rows={6} maxLength={4000} onChange={(e) => set(e.target.value)} />
          ) : (
            <span className="guided-box">
              <input {...shared} type={f.kind ?? "text"} maxLength={f.kind === "url" ? 400 : 200} onChange={(e) => set(e.target.value)}
                autoCapitalize={uniqname ? "none" : undefined} spellCheck={uniqname ? false : undefined} />
              {uniqname && <span aria-hidden="true">@umich.edu</span>}
            </span>
          )}
        </>
      )}
      {f.words && <span className="sform-hint">{countWords(value)} of {f.words} words</span>}
      {f.hint && <span className="sform-hint" id={`${id}-hint`}>{f.hint}</span>}
      {error && <span className="sform-error" id={`${id}-error`} role="alert">{error}</span>}
    </div>
  );
}

/** A picture of the answers so far. The year or the initials pick its colour
    and the major or the initials pick its shape. */
const tones = ["First-year", "Sophomore", "Junior", "Senior"];
const shapes = ["arch", "circle", "leaf", "drop"];
const pick = (text: string) => [...text].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4;
function MemberCard({ id, values, done }: { id: SiteFormId; values: Values; done: boolean }) {
  const name = (values.name ?? "").trim();
  const uniqname = (values.uniqname ?? "").trim().toLowerCase().replace(/@.*$/, "");
  const major = (values.major ?? "").trim();
  const initials = name.split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, all) => i === 0 || i === all.length - 1).join("").toUpperCase();
  const lines = id === "consulting" ? [[values.year, "Year"], [major, "Major"]] : [[uniqname && `${uniqname}@umich.edu`, "uniqname@umich.edu"]];
  return (
    <div className="mcard" data-card={id} data-tone={id === "consulting" ? tones.indexOf(values.year ?? "") : initials ? pick(initials) : 1} data-shape={shapes[pick(major || initials)]} data-done={done}>
      <div className="mcard-top">
        <img src="/logo-symbol.svg" alt="" />
        <span>{id === "consulting" ? "UBLDA Consulting" : "UBLDA"}</span>
      </div>
      <div className="mcard-shape">
        <b key={initials}>{initials || <img src="/logo-symbol.svg" alt="" />}</b>
      </div>
      <div className="mcard-words">
        <strong data-empty={!name}>{name || "Your name"}</strong>
        {lines.map(([value, empty]) => <span key={empty} data-empty={!value}>{value || empty}</span>)}
      </div>
      <i className="mcard-check">
        <Check />
      </i>
    </div>
  );
}
