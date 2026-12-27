import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bookmark, CalendarPlus, Check, Link2, X } from "lucide-react";
import { beyondFrame, calendarDates, notOpen, shortDate, whenLabel, whoLabel, type Opportunity } from "./opportunityList";
import { Mark } from "./OpportunityLogo";
import { OpportunityPhoto } from "./OpportunityPhoto";
import { download, nearing } from "./opportunityView";

/** What you get often has the pay in it, in the same words or with the same amounts. */
const says = (get = "", pay: string) => {
  const amounts = pay.match(/\$[\d,]+/g) ?? [pay];
  return amounts.every((amount) => new RegExp(`${amount.replace("$", "\\$")}(?!,?\\d)`).test(get));
};

/** One listing in our own words, with buttons out to the program. */
export function Writeup({
  o,
  saved,
  onSave,
  onClose,
}: {
  o: Opportunity | null;
  saved: boolean;
  onSave: (id: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Selecting text and letting go outside the sheet is not a press outside it.
  const pressed = useRef<EventTarget>(null);
  const shownAt = useRef(0);
  const dismiss = () => dialog.current?.close();
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (o && !el.open) {
      el.showModal();
      shownAt.current = performance.now();
    }
    if (!o && el.open) el.close();
    // Keep the page behind the write-up from scrolling.
    const page = document.documentElement.style;
    if (o) {
      el.scrollTop = 0;
      page.overflow = "hidden";
      page.scrollbarGutter = innerWidth > document.documentElement.clientWidth ? "stable" : "";
    }
    return () => {
      page.overflow = page.scrollbarGutter = "";
    };
  }, [o]);
  const facts = o
    ? ([
        ["Field", o.fields.join(", ")],
        ["Who", o.who],
        ["Pay", o.pay && !says(o.get, o.pay) ? o.pay : undefined],
        ["What you get", o.get],
        ["When", [whenLabel(o), nearing(o)].filter(Boolean).join(". ")],
        ["Good to know", o.note],
      ].filter(([, v]) => v) as [string, string][])
    : [];
  const dates = o ? calendarDates(o) : [];
  const applying = o?.applyUrl && !notOpen(o);
  return (
    <dialog
      ref={dialog}
      className="opps-sheet"
      aria-labelledby="opps-sheet-h"
      onClose={onClose}
      onPointerDown={(e) => { pressed.current = e.target; }}
      onClickCapture={(e) => {
        // The second half of a double click on a tile must not close this or follow a link in it.
        if (e.detail === 0 || performance.now() - shownAt.current > 400) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => e.target === e.currentTarget && pressed.current === e.currentTarget && dismiss()}
    >
      {o && (
        <article>
          <button type="button" className="opps-close" aria-label="Close" onClick={dismiss}>
            <X aria-hidden="true" />
          </button>
          {o.photo && (
            <figure className="opps-photo">
              <OpportunityPhoto photo={o.photo} alt={o.photo.alt} sizes={`calc(min(580px, 100vw - 32px) * ${beyondFrame(o.photo).toFixed(3)})`} />
              <figcaption>
                {o.photo.caption} <a href={o.photo.url}>Photo: {o.photo.credit}</a>,{" "}
                <a href={o.photo.licenseUrl}>{o.photo.license}</a>
              </figcaption>
            </figure>
          )}
          {o.logo && <Mark o={o} chip />}
          {o.org && !` ${o.name} `.includes(` ${o.org} `) && <p className="opps-org">{o.org}</p>}
          <h2 id="opps-sheet-h">{o.name}</h2>
          <p className="opps-badge">{whoLabel(o)}</p>
          <div className="opps-actions">
            {applying && (
              <a className="opps-go" href={o.applyUrl}>
                Apply <ArrowUpRight aria-hidden="true" />
              </a>
            )}
            <a className={applying ? "opps-link" : "opps-go"} href={o.url}>
              Program page <ArrowUpRight aria-hidden="true" />
            </a>
            <button type="button" className={saved ? "opps-keep is-on" : "opps-keep"} onClick={() => onSave(o.id)}>
              <Bookmark aria-hidden="true" /> <span>{saved ? "Saved" : "Save"}</span>
            </button>
          </div>
          <p className="opps-writeup">{o.writeup || o.summary}</p>
          {facts.length > 0 && (
            <dl>
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {o.links && (
            <p className="opps-more-links">
              {o.links.map((l) => (
                <a key={l.url} href={l.url}>
                  {l.label}
                </a>
              ))}
            </p>
          )}
          <p className="opps-util">
            {dates.length > 0 && (
              <button type="button" onClick={() => download([o], o.id)}>
                <CalendarPlus aria-hidden="true" /> {dates[0].key === "deadline" ? "Add deadline to calendar" : "Add to calendar"}
              </button>
            )}
            <CopyLink key={o.id} id={o.id} />
          </p>
          <p className="opps-note">
            {o.verify ? "Confirm dates on the program page. " : ""}
            {o.checked ? `Checked ${shortDate(o.checked)}.` : ""}
          </p>
        </article>
      )}
    </dialog>
  );
}

function CopyLink({ id }: { id: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard?.writeText(`${location.origin}${location.pathname}#${id}`).then(() => setDone(true), () => setDone(false))
      }
    >
      {done ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />} <span aria-live="polite">{done ? "Link copied" : "Copy link"}</span>
    </button>
  );
}
