import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import { checkForm, countWords, sendForm, siteForms, type Field, type SiteFormId, type Values } from "../../lib/siteForms";
import "./siteForm.css";

const FALLBACK = "snaber@umich.edu";

/** One of the site's own forms. Labels, hints and errors are tied to their
    fields, and the first problem gets focus. */
export function SiteForm({ id, preset = {} }: { id: SiteFormId; preset?: Values }) {
  const spec = siteForms[id];
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const opened = useRef(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "failed">("idle");
  const [problem, setProblem] = useState("");
  useEffect(() => {
    opened.current = Date.now();
  }, []);
  useEffect(() => {
    if (state === "done") done.current?.focus();
  }, [state]);

  const point = (fields: Record<string, string>) => {
    setErrors(fields);
    const first = spec.fields.find((f) => fields[f.name]);
    if (first) form.current?.querySelector<HTMLElement>(`[name="${first.name}"]`)?.focus();
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const values: Values = {};
    new FormData(e.currentTarget).forEach((v, k) => (values[k] = String(v).trim()));
    const found = checkForm(spec, values);
    setProblem("");
    if (Object.keys(found).length) return point(found);
    setErrors({});
    setState("sending");
    try {
      // The Sheet ignores anything sent within three seconds of opening.
      const early = 3200 - (Date.now() - opened.current);
      if (early > 0) await new Promise((r) => setTimeout(r, early));
      const result = await sendForm(id, values, Math.round((Date.now() - opened.current) / 1000));
      if (result.ok) return setState("done");
      setProblem(result.error ?? "That didn’t send.");
      setState("failed");
      if (result.fields?.length) point(Object.fromEntries(result.fields.map((f) => [f, result.error ?? "Check this."])));
    } catch {
      setProblem("That didn’t send. Your answers are still here.");
      setState("failed");
    }
  }

  if (state === "done")
    return (
      <div className="sform-done" ref={done} tabIndex={-1} role="status">
        <Check aria-hidden="true" />
        <h2>{spec.doneTitle}</h2>
        <p>
          {spec.next.map(([label, to]) => (
            <Link key={to} to={to}>
              {label} <ArrowUpRight aria-hidden="true" />
            </Link>
          ))}
        </p>
      </div>
    );

  return (
    <form className="sform" ref={form} onSubmit={submit} noValidate>
      {spec.fields.map((f) => (
        <FormField key={f.name} f={f} id={`${uid}-${f.name}`} error={errors[f.name]} preset={preset[f.name]}
          clear={() => errors[f.name] && setErrors((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== f.name)))} />
      ))}
      <div className="sform-trap" aria-hidden="true">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" aria-disabled={state === "sending"}>
        {state === "sending" ? "Sending" : spec.submit}
      </button>
      <p className="sr-only" role="status">{state === "sending" && "Sending"}</p>
      <p className="sform-problem" role="alert">
        {problem && (
          <>
            {problem} Try again or email <a href={`mailto:${FALLBACK}`}>{FALLBACK}</a>.
          </>
        )}
      </p>
    </form>
  );
}

function FormField({ f, id, error, preset, clear }: { f: Field; id: string; error?: string; preset?: string; clear: () => void }) {
  const [words, setWords] = useState(0);
  const kind = f.kind ?? "text";
  const about = [f.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const label = (
    <>
      {f.label}
      {!f.required && <small>Optional</small>}
    </>
  );
  const notes = (
    <>
      {f.hint && <span className="sform-hint" id={`${id}-hint`}>{f.hint}</span>}
      {error && <span className="sform-error" id={`${id}-error`}>{error}</span>}
    </>
  );
  if (kind === "choice")
    return (
      <fieldset className="sform-field" aria-describedby={about}>
        <legend>{label}</legend>
        <div className="sform-choices">
          {f.options!.map((o) => (
            <label key={o}>
              <input type="radio" name={f.name} value={o} required={f.required} defaultChecked={o === preset} onChange={clear} aria-invalid={error ? true : undefined} />
              <span>{o}</span>
            </label>
          ))}
        </div>
        {notes}
      </fieldset>
    );
  const shared = {
    id, name: f.name, required: f.required, defaultValue: preset ?? "", "aria-invalid": error ? true : undefined,
    "aria-describedby": about, autoComplete: f.autoComplete,
  };
  return (
    <div className={f.half ? "sform-field is-half" : "sform-field"}>
      <label htmlFor={id}>{label}</label>
      {kind === "textarea" ? (
        <textarea {...shared} rows={f.words ? 7 : 4} maxLength={4000} onChange={(e) => { setWords(countWords(e.target.value)); clear(); }} />
      ) : kind === "select" ? (
        <select {...shared} onChange={clear}>
          <option value="" disabled>Choose</option>
          {f.options!.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input {...shared} type={kind} maxLength={kind === "url" ? 400 : 200} onChange={clear}
          autoCapitalize={f.name === "uniqname" || kind !== "text" ? "none" : undefined} spellCheck={f.name === "uniqname" ? false : undefined} />
      )}
      {f.words && <span className="sform-hint">{words} of {f.words} words</span>}
      {notes}
    </div>
  );
}
