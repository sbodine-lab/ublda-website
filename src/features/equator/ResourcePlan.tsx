import { useState } from "react";
import { Check, Copy, Plus, X } from "lucide-react";
import { entryKey, SSD_FORM, type Contact, type Entry } from "./resourceGuides";
import { Actions, GuideSteps } from "./ResourceCards";
import { Whole } from "./LastWord";
import { ReadAloud } from "./ReadAloud";
import { officeActions, title } from "./resourceView";

const reach = (c: Contact) => `${c.text ? "Text " : ""}${c.label && c.label !== (c.text ?? c.phone) ? `${c.label} ` : ""}${c.text ?? c.phone ?? c.email ?? c.url ?? ""}`;
const answerOf = (e: Entry) => (e.kind === "guide" ? e.guide.answer : e.resource.summary);
const actionsOf = (e: Entry) => (e.kind === "guide" ? e.guide.actions : officeActions(e.resource));

const inWords = (n: number[]) => (n.length > 2 ? `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}` : n.join(" and "));

/** Two or more needs, answered in one list to work through or copy. */
export function PlanCard({ steps, missed, onRemove }: { steps: Entry[]; missed: string[]; onRemove: (e: Entry) => void }) {
  const [copied, setCopied] = useState("");
  const shared = steps.flatMap((e, i) => (actionsOf(e).some((a) => a.url === SSD_FORM) ? [i + 1] : []));
  const text = steps
    .map((e, i) => [`${i + 1}. ${title(e)}`, answerOf(e), ...actionsOf(e).map(reach), ...(e.kind === "guide" ? e.guide.steps.map((s) => `- ${s.text}${s.links ? ` (${s.links.map(reach).join(", ")})` : ""}`) : [])].join("\n"))
    .join("\n\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      setCopied("");
    }
  };
  const done = copied === text;
  return (
    <section className="res-plan" aria-labelledby="plan-h">
      <div className="res-plan-head">
        <h2 id="plan-h" tabIndex={-1}>Your {steps.length}-step plan</h2>
        <div className="res-plan-tools">
        <ReadAloud of={text} />
        <button type="button" onClick={copy}>
          {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span aria-live="polite">{done ? "Copied" : "Copy plan"}</span>
        </button>
        </div>
      </div>
      {shared.length > 1 && <p className="res-shared">Steps {inWords(shared)} start with the same SSD form, so send it once.</p>}
      <ol>
        {steps.map((e) => (
          <li key={entryKey(e)}>
            <div className="res-step">
              <h3 id={`step-${entryKey(e)}`} tabIndex={-1}>{title(e)}</h3>
              <p><Whole text={answerOf(e)} /></p>
              <Actions list={actionsOf(e)} />
              {e.kind === "guide" && (
                <details className="res-fold">
                  <summary>Next steps<Plus aria-hidden="true" /></summary>
                  <GuideSteps guide={e.guide} />
                </details>
              )}
            </div>
            <button type="button" className="res-remove" onClick={() => onRemove(e)} aria-label={`Remove ${title(e)}`}>
              <X aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      {missed.map((m) => (
        <p key={m} className="res-missed">
          No guide here covers “{m}”. Ask <a href="tel:7347633000">SSD at 734-763-3000</a> or <a href="mailto:SSDOffice@umich.edu">SSDOffice@umich.edu</a>.
        </p>
      ))}
    </section>
  );
}
