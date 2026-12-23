import { useEffect, useEffectEvent, useId, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import { drafts } from "../../lib/drafts";
import { CONTACT_PROMPTS, PARTNER_PROMPTS, checkForm, countWords, siteForms, tidy, type Field, type SiteFormId, type Values } from "../../lib/siteForms";
import { showField, useSend } from "./useSend";
import { FormProblem, FormTrap, TRAP } from "./FormParts";
import "./siteForm.css";

/** One of the site's own forms. Labels, hints and errors are tied to their
    fields, and the first problem gets focus. Answers the page already knows
    go in `fixed`: they are sent but not asked. */
export function SiteForm({ id, preset: given, fixed, onDone }: { id: SiteFormId; preset?: Values; fixed?: Values; onDone?: () => void }) {
  const base = siteForms[id];
  // What someone wrote about a speaker doesn't belong under a privacy request.
  const draft = id === "contact" ? `contact ${fixed?.topic ?? ""}` : id;
  const [preset] = useState<Values>(() => ({ ...given, ...drafts.get(draft) }));
  const [topic, setTopic] = useState(fixed?.topic ?? preset.topic ?? "");
  const prompt: { label: string; hint?: string; submit?: string } | undefined =
    id === "contact" ? CONTACT_PROMPTS[topic] : id === "partner" ? PARTNER_PROMPTS[fixed?.way ?? ""] : undefined;
  const spec = {
    ...base,
    fields: base.fields
      .filter((f) => !fixed?.[f.name])
      .map((f) => (prompt && f.name === "message" ? { ...f, label: prompt.label, hint: prompt.hint } : f)),
    submit: prompt?.submit ?? base.submit,
  };
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, problem, send, clearProblem } = useSend(id, { draft });
  const told = useEffectEvent(() => onDone?.());
  useEffect(() => {
    if (state !== "done") return;
    done.current?.focus();
    told();
  }, [state]);

  const point = (fields: Record<string, string>) => {
    // Drawn first, so a screen reader finds the message along with the field.
    flushSync(() => setErrors(fields));
    const first = spec.fields.find((f) => fields[f.name]);
    if (first) showField(form.current?.querySelector<HTMLElement>(`[name="${first.name}"]`));
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const data = new FormData(e.currentTarget);
    const values = tidy({ ...fixed, ...Object.fromEntries(spec.fields.map((f) => [f.name, String(data.get(f.name) ?? "")])) });
    const found = checkForm(spec, values);
    clearProblem();
    if (Object.keys(found).length) return point(found);
    setErrors({});
    const refused = await send(values, e.currentTarget);
    if (refused) point(refused);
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
    <form className="sform" ref={form} onSubmit={submit} noValidate onInput={({ target }) => {
      const { name, value } = target as HTMLInputElement;
      if (name !== TRAP) drafts.set(draft, { ...drafts.get(draft), [name]: value });
    }}>
      {spec.fields.map((f) => (
        <FormField key={f.name} f={f} id={`${uid}-${f.name}`} error={errors[f.name]} preset={preset[f.name]}
          onPick={f.name === "topic" ? setTopic : undefined}
          clear={() => errors[f.name] && setErrors((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== f.name)))} />
      ))}
      <FormTrap />
      <button type="submit" aria-disabled={state === "sending"}>
        {state === "sending" ? "Sending" : spec.submit}
      </button>
      <p className="sr-only" role="status">{state === "sending" && "Sending"}</p>
      <FormProblem problem={problem} />
    </form>
  );
}

function FormField({ f, id, error, preset, clear, onPick }: { f: Field; id: string; error?: string; preset?: string; clear: () => void; onPick?: (value: string) => void }) {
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
        {/* Above the choices, or a phone shows the choices and not the reason. */}
        {notes}
        <div className="sform-choices">
          {f.options!.map((o) => (
            <label key={o}>
              <input type="radio" name={f.name} value={o} required={f.required} defaultChecked={o === preset} onChange={() => { clear(); onPick?.(o); }} aria-invalid={error ? true : undefined} />
              <span>{o}</span>
            </label>
          ))}
        </div>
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
        <textarea {...shared} rows={f.words ? 7 : 4} onChange={(e) => { setWords(countWords(e.target.value)); clear(); }} />
      ) : kind === "select" ? (
        <select {...shared} onChange={clear}>
          <option value="" disabled>Choose</option>
          {f.options!.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input {...shared} type={kind} maxLength={kind === "url" ? 400 : 200} onChange={clear}
          autoCapitalize={kind === "text" ? "words" : "none"} autoCorrect="off" />
      )}
      {f.words && <span className="sform-hint">{words} of {f.words} words</span>}
      {notes}
    </div>
  );
}
