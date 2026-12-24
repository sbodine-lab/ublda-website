import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { daysUntil } from "./calendarDay";
import { CRISIS, entryKey, guides, type Contact, type Entry, type Guide } from "./resourceGuides";
import { resources, type Resource } from "./resourceList";
import { LastWord, Whole } from "./LastWord";
import { ReadAloud } from "./ReadAloud";
import { NEEDS, officeActions, tel, type Saved } from "./resourceView";

const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export function Reach({ to }: { to: Contact }) {
  if (to.text) return <a href={`sms:${to.text}`}>Text {to.label}</a>;
  if (to.phone)
    return (
      <a href={tel(to.phone)}>
        Call {to.label} {to.phone !== to.label && !to.label.endsWith(to.phone) && <span className="res-num">{to.phone}</span>}
      </a>
    );
  if (to.email) return <a href={`mailto:${to.email}`}>Email {to.label}</a>;
  if (to.url?.startsWith("/")) return <Link to={to.url}>{to.label}</Link>;
  return <a href={to.url}>{to.label}</a>;
}

export function Actions({ list }: { list: Contact[] }) {
  return (
    <div className="res-actions">
      {list.map((a) => <Reach key={a.label} to={a} />)}
    </div>
  );
}

export function GuideSteps({ guide }: { guide: Guide }) {
  return (
    <div className="res-steps">
      {guide.note && !(guide.noteUntil && daysUntil(guide.noteUntil) < 0) && <p className="res-note"><Whole text={guide.note} /></p>}
      <ul>
        {guide.steps.map((s) => (
          <li key={s.text}>
            <Whole text={s.text} />
            {s.links && <span className="res-ways">{s.links.map((l) => <Reach key={l.label} to={l} />)}</span>}
          </li>
        ))}
      </ul>
      <p className="res-checked">Checked {day(guide.checked)}</p>
    </div>
  );
}

export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <article className="res-card" id={guide.id}>
      <div>
        <h2 tabIndex={-1}>{guide.title}</h2>
        <p className="res-lead"><Whole text={guide.answer} /></p>
        <Actions list={guide.actions} />
        <ReadAloud of={guide.id} />
      </div>
      <GuideSteps guide={guide} />
    </article>
  );
}

export function OfficeCard({ resource: r }: { resource: Resource }) {
  return (
    <article className="res-card is-office">
      <div>
        <h2 tabIndex={-1}>{r.name}</h2>
        <p className="res-lead"><Whole text={r.summary} /></p>
        {r.where && <p><Whole text={r.where} /></p>}
        <Actions list={officeActions(r)} />
        <ReadAloud of={r.name} />
      </div>
    </article>
  );
}

export function Row({ entry, state }: { entry: Entry; state: Saved }) {
  if (entry.kind === "guide")
    return (
      <li>
        <Link to={`/resources#${entry.guide.id}`} state={state}>
          <span className="res-name"><LastWord of={entry.guide.title}><ArrowRight aria-hidden="true" /></LastWord></span>
          <span className="res-summary"><Whole text={entry.guide.answer} /></span>
        </Link>
      </li>
    );
  const r = entry.resource;
  return (
    <li>
      <a href={r.url}>
        <span className="res-name"><LastWord of={r.name}><ArrowUpRight aria-hidden="true" /></LastWord></span>
        <span className="res-summary"><Whole text={r.summary} /></span>
      </a>
      {r.phone && <a className="res-phone" href={tel(r.phone)} aria-label={`Call ${r.name}, ${r.phone}`}>{r.phone}</a>}
    </li>
  );
}

export function More({ entries, state }: { entries: Entry[]; state: Saved }) {
  if (!entries.length) return null;
  return (
    <section className="res-more" aria-label="More that may help">
      <h3>Also useful</h3>
      <ul className="res-rows">{entries.map((e) => <Row key={entryKey(e)} entry={e} state={state} />)}</ul>
    </section>
  );
}

/** What an old ?need= link opens: that topic's guides, then its offices. */
export function NeedList({ need }: { need: string }) {
  const entries: Entry[] = [
    ...guides.filter((g) => g.need === need).map((guide) => ({ kind: "guide", guide }) as Entry),
    ...resources.filter((r) => r.needs.includes(need)).map((resource) => ({ kind: "resource", resource }) as Entry),
  ];
  return (
    <section className="res-more">
      <h2 tabIndex={-1} className="sr-only">{NEEDS[need]}</h2>
      <ul className="res-rows">{entries.map((e) => <Row key={entryKey(e)} entry={e} state={{ need }} />)}</ul>
    </section>
  );
}

export function GuideList({ list }: { list: Guide[] }) {
  return (
    <ul className="res-asks">
      {list.map((g) => (
        <li key={g.id}>
          <Link to={`/resources#${g.id}`}>{g.title}<ArrowRight aria-hidden="true" /></Link>
        </li>
      ))}
    </ul>
  );
}

export function Urgent() {
  return (
    <section className="res-group res-urgent" aria-labelledby="urgent-h">
      <h2 id="urgent-h">Urgent help</h2>
      <div>
      <ul>
        <li><a href="tel:911">911</a><span>If anyone is in danger</span></li>
        <li><a href="tel:7347648312">734-764-8312</a><span>U-{"\u2060"}M counseling (CAPS), day or night. Press{"\u00a0"}0</span></li>
        <li><a href="tel:988">988</a><span>Crisis line, day or night</span></li>
      </ul>
      <div className="res-urgent-more">
        <a href="sms:988">Text 988</a>
        <a href="https://988lifeline.org/deaf-hard-of-hearing-hearing-loss/">988 in ASL</a>
        <Link to={`/resources#${CRISIS}`}>More urgent help<ArrowRight aria-hidden="true" /></Link>
      </div>
      </div>
    </section>
  );
}
