import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { drafts } from "../../lib/drafts";
import { bareUniqname, checkForm, countWords, nameWords, siteForms, tidy, type Field, type Values } from "../../lib/siteForms";
import { FormProblem, FormTrap } from "./FormParts";
import { Extra } from "../../components/Extra";
import { MemberCard } from "./MemberCard";
import { useMotionPaused } from "./motionPreference";
import { showField, useSend } from "./useSend";
import { Welcome } from "./Welcome";
import "./siteForm.css";
import "./guidedForm.css";

type GuidedFormProps = {
  id: "membership" | "consulting";
  title: string;
  note: ReactNode;
  start?: Values;
  onChange?: (values: Values) => void;
  /** What this form was sent with, once it has been. */
  sent?: Values;
  onSent?: (values: Values) => void;
};

/** Both forms ask who someone is, so they share one set of unsent answers. */
const DRAFT = "join";

/** The join and consulting forms. A card for a new member appears once they
    start typing, in space that is already set aside for it. The consulting
    form only shows interest, so it has none. */
export function GuidedForm({ id, title, note, start, onChange, sent, onSent }: GuidedFormProps) {
  const spec = siteForms[id];
  const steps = spec.steps!;
  const uid = useId();
  const root = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  /** The field to go to after a move between screens. */
  const moved = useRef<string | null>(null);
  /** When it moved. The second half of a double click, or of a held Enter,
      would press what has just come under it. */
  const movedAt = useRef(-1000);
  const paused = useMotionPaused();
  const [values, setValues] = useState<Values>(() => sent ?? { ...start, ...drafts.get(DRAFT) });
  const [begun, setBegun] = useState(() => Object.values(values).some(Boolean));
  const [at, setAt] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, problem, send, clearProblem } = useSend(id, {
    draft: DRAFT,
    sent: !!sent,
    onSent: (values) => {
      // Someone back from another page has an empty form until now.
      setValues(values);
      onSent?.(values);
    },
  });
  const step = steps[at];
  const fields = step.fields.map((name) => spec.fields.find((f) => f.name === name)!);
  const last = at === steps.length - 1;

  const answer = (name: string) => root.current?.querySelector<HTMLElement>(`[name="${name}"]`) ?? root.current?.querySelector<HTMLElement>(`[data-options="${name}"] button`);

  // After a move the cursor goes to the question.
  useEffect(() => {
    if (moved.current === null) return;
    answer(moved.current)?.focus({ preventScroll: true });
    moved.current = null;
    const top = root.current!.getBoundingClientRect().top;
    if (top < 84 || top > innerHeight * 0.6) scrollBy({ top: top - 96, behavior: paused ? "instant" : "smooth" });
  });
  useEffect(() => {
    if (state !== "done") return;
    done.current?.focus({ preventScroll: true });
    const card = done.current?.closest<HTMLElement>(".guided");
    card?.scrollIntoView({ block: card.offsetHeight > innerHeight - 120 ? "start" : "center", behavior: "instant" });
  }, [state]);

  const go = (to: number, field = steps[to].fields[0]) => {
    moved.current = field;
    movedAt.current = performance.now();
    setAt(to);
  };
  const set = (name: string, value: string) => {
    const next = { ...values, [name]: name === "uniqname" ? bareUniqname(value) : value };
    drafts.set(DRAFT, next);
    setValues(next);
    setBegun(true);
    onChange?.(next);
    if (errors[name]) setErrors(Object.fromEntries(Object.entries(errors).filter(([key]) => key !== name)));
  };
  const point = (found: Record<string, string>) => {
    // Drawn first, so a screen reader finds the message along with the field.
    flushSync(() => setErrors(found));
    const index = steps.findIndex((s) => s.fields.some((f) => found[f]));
    if (index < 0) return;
    const first = steps[index].fields.find((f) => found[f])!;
    if (index !== at) return go(index, first);
    showField(answer(first));
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    clearProblem();
    const found = checkForm(spec, tidy(values));
    const here = Object.fromEntries(Object.entries(found).filter(([key]) => step.fields.includes(key)));
    if (Object.keys(here).length) return point(here);
    if (!last) return go(at + 1);
    if (Object.keys(found).length) return point(found);
    setErrors({});
    // Only what this form asks for. Someone may have started the other one.
    const asked = Object.fromEntries(spec.fields.map((f) => [f.name, values[f.name] ?? ""]));
    const refused = await send(asked, e.currentTarget);
    if (refused) point(refused);
  }

  const [first] = nameWords(values.name ?? "");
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
      <Welcome values={values} note={spec.doneTitle}>
        {links}
      </Welcome>
    );
  return (
    <div className="guided" data-form={id} data-begun={begun}>
      {state !== "done" && (
        <div className="guided-head">
          <h2 id={`${uid}-h`}>{title}</h2>
          <p>{note}</p>
        </div>
      )}
      {begun && id === "membership" && (
        <div className="guided-stage" aria-hidden="true">
          <Extra><MemberCard id="membership" values={values} /></Extra>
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
        <form className="guided-body" ref={root} onSubmit={submit} noValidate aria-labelledby={`${uid}-h`}
          onClickCapture={(e) => {
            if (e.timeStamp - movedAt.current > 400) return;
            e.preventDefault();
            e.stopPropagation();
          }}>
          {steps.length > 1 && (
            <div className="guided-top">
              {at > 0 && (
                <button type="button" onClick={() => go(at - 1)} disabled={state === "sending"}>
                  <ArrowLeft aria-hidden="true" /> Back
                </button>
              )}
              <p>{`Step ${at + 1} of ${steps.length}`}</p>
            </div>
          )}
          {step.title && <h3 id={`${uid}-q`}>{step.title}{!fields[0].required && " (optional)"}</h3>}
          <div className="guided-fields" key={at}>
            {fields.map((f) => (
              <Answer key={f.name} f={f} id={`${uid}-${f.name}`} title={step.title && `${uid}-q`} value={values[f.name] ?? ""} error={errors[f.name]} sending={state === "sending"} set={(value) => set(f.name, value)} />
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

/** Answers hold still while they are sent, so a card shows what the club got. */
function Answer({ f, id, title, value, error, sending, set }: { f: Field; id: string; title?: string; value: string; error?: string; sending: boolean; set: (value: string) => void }) {
  const about = [f.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const shared = { id, name: f.name, value, required: f.required, readOnly: sending, autoComplete: f.autoComplete, "aria-invalid": error ? true : undefined, "aria-describedby": about };
  const uniqname = f.name === "uniqname";
  /** Whether the box beside the choices is open. */
  const [typing, setTyping] = useState(() => !!f.other && !!value && !f.options!.includes(value));
  const typed = useRef<HTMLInputElement>(null);
  const type = () => {
    if (sending) return;
    if (!typing) set("");
    // Focus inside the tap itself, or phones keep the keyboard closed.
    flushSync(() => setTyping(true));
    typed.current?.focus();
    // The box pushes the button down, often past the edge of the screen.
    typed.current?.form?.querySelector(".guided-next")?.scrollIntoView({ block: "nearest", behavior: "instant" });
  };
  return (
    <div className="guided-answer" data-field={f.name}>
      {f.kind === "choice" ? (
        <>
          {!title && <span className="guided-label" id={`${id}-label`}>{f.label}</span>}
          <div className="guided-options" role="group" aria-labelledby={title ?? `${id}-label`} data-options={f.name}>
            {f.options!.map((o) => (
              <button key={o} type="button" aria-pressed={!typing && value === o} aria-describedby={about} onClick={() => { if (sending) return; setTyping(false); set(o); }}>
                {o}
              </button>
            ))}
            {f.other && <button type="button" aria-pressed={typing} aria-describedby={about} onClick={type}>Other</button>}
          </div>
          {typing && (
            <div className="guided-other">
              <label htmlFor={id} className="guided-label">{f.other}</label>
              <span className="guided-box">
                <input {...shared} ref={typed} type="text" maxLength={200} onChange={(e) => set(e.target.value)} />
              </span>
            </div>
          )}
        </>
      ) : (
        <>
          <label htmlFor={id} className={title ? "sr-only" : "guided-label"}>
            {f.label}
            {!f.required && " (optional)"}
          </label>
          {f.kind === "textarea" ? (
            <textarea {...shared} rows={6} onChange={(e) => set(e.target.value)} />
          ) : (
            <span className="guided-box">
              <input {...shared} type={f.kind ?? "text"} maxLength={f.kind === "url" ? 400 : 200} onChange={(e) => set(e.target.value)}
                autoCapitalize={uniqname ? "none" : f.name === "name" ? "words" : undefined} autoCorrect={uniqname || f.name === "name" ? "off" : undefined} spellCheck={uniqname ? false : undefined} />
              {uniqname && <span aria-hidden="true">@umich.edu</span>}
            </span>
          )}
        </>
      )}
      {f.words && <span className="sform-hint">{countWords(value)} of {f.words} words</span>}
      {f.hint && <span className="sform-hint" id={`${id}-hint`}>{f.hint}</span>}
      {error && <span className="sform-error" id={`${id}-error`}>{typing ? `Enter your ${f.label.toLowerCase()}.` : error}</span>}
    </div>
  );
}
