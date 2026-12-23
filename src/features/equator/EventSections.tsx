import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useClock } from "../../lib/useClock";
import { buildGCalUrl } from "../../lib/calendarLinks";
import { events, EVENT_BOUNDARIES, isPastEvent, type ClubEvent } from "../../lib/events";
import { MEET_THE_CLUBS } from "../../lib/recruiting";
import { BLDA_URL } from "./content";
import { markFormOpened, useRsvpRecord } from "../../lib/rsvpStatus";

// Meet the Clubs is a student fair, so it has no listing of its own. The empty
// state names it until the second day ends.

function EventDate({ event }: { event: ClubEvent }) {
  return (
    <time className="eq-event-poster" dateTime={event.isoDate}>
      <span className="eq-sr-only">{event.date}</span>
      <span className="eq-event-poster-top" aria-hidden="true">
        <span className="eq-event-month-long">{event.date.split(" ")[0]}</span>
        <span className="eq-event-month-short">{event.month}</span>
        <span>{event.isoDate.slice(0, 4)}</span>
      </span>
      <strong aria-hidden="true" data-reveal>{event.day.padStart(2, "0")}</strong>
      <span className="eq-event-poster-bottom" aria-hidden="true">
        {new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(new Date(event.isoDate))}
      </span>
    </time>
  );
}

function UpcomingEvent({ event, preview }: { event: ClubEvent; preview: boolean }) {
  const { going } = useRsvpRecord(event.id);
  return (
    <article className="eq-event-feature" id={preview ? undefined : event.id} aria-labelledby={`${preview ? "preview-" : ""}${event.id}-title`}>
      <EventDate event={event} />
      <div className="eq-event-feature-copy">
        <h3 id={`${preview ? "preview-" : ""}${event.id}-title`} data-reveal>{event.title}</h3>
        {event.time && <p className="eq-event-hours">{event.time.replace(" - ", " – ")}{event.timezone && " ET"}</p>}
        <p>{preview ? event.preview || event.description : event.description}</p>
        {event.formatNote && <p className="eq-event-format-note">{event.formatNote}</p>}
        {!preview && <p className="eq-event-location">{event.location}</p>}
        <div className="eq-event-actions">
          {event.rsvpUrl && (going ? (
            <span className="eq-event-going"><Check size={20} aria-hidden="true" />You’re on the list</span>
          ) : (
            <a className="eq-button" href={event.rsvpUrl} target="_blank" rel="noreferrer" onClick={() => markFormOpened(event.id)}>
              RSVP<ArrowUpRight size={18} aria-hidden="true" /><span className="eq-sr-only"> (form opens in a new tab)</span>
            </a>
          ))}
          {preview ? (
            <Link className="eq-text-link" to={`/events#${event.id}`}>Event details<ArrowUpRight size={18} aria-hidden="true" /></Link>
          ) : (
            <a className="eq-text-link" href={buildGCalUrl({ ...event, description: [event.description, event.formatNote, event.rsvpUrl ? `RSVP: ${event.rsvpUrl}` : undefined].filter(Boolean).join("\n\n") })} target="_blank" rel="noreferrer">
              Add to calendar<ArrowUpRight size={18} aria-hidden="true" /><span className="eq-sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

/* Each recap, with a still from its story to click on. */
const recaps: Record<string, { to: string; still: string; ground: string }> = {
  "disability-business-opportunity-panel": { to: "/events/december-panel", still: "/stories/december-panel/dinner.webp", ground: "#ead69f" },
  "lloyd-lewis-arc-thrift": { to: "/events/arc-thrift", still: "/stories/arc-thrift/call.webp", ground: "#a5d6cf" },
  "andrew-parker-nestidd": { to: "/events/nestidd", still: "/stories/nestidd/fireside.webp", ground: "#0a3658" },
};

function EventRecap({ event, preview }: { event: ClubEvent; preview: boolean }) {
  const { hash, key: locationKey } = useLocation();
  const detail = useRef<HTMLDetailsElement>(null);
  const recap = recaps[event.id];
  useEffect(() => {
    if (!preview && hash === `#${event.id}` && detail.current) detail.current.open = true;
  }, [event.id, hash, preview, locationKey]);
  return (
    <details className="eq-event-recap" ref={detail} id={preview ? undefined : event.id} onToggle={() => ScrollTrigger.refresh(true)}>
      <summary>
        <time dateTime={event.isoDate}>{event.date}</time>
        <div className="eq-event-recap-heading">
          <h3>{event.title}</h3>
          {event.host && <span>Hosted by {event.host}</span>}
        </div>
        <span className="eq-event-expand" aria-hidden="true"><Plus /></span>
      </summary>
      <div className="eq-event-recap-copy">
        <div><p>{event.archiveDescription || event.description}</p>
          {recap && <Link className="eq-text-link" to={recap.to}>Read the recap<span className="eq-sr-only"> for {event.title}</span> <ArrowUpRight size={18} aria-hidden="true" /></Link>}
          {event.host?.startsWith("BLDA") && <a className="eq-text-link" href={BLDA_URL}>Visit BLDA <ArrowUpRight size={18} aria-hidden="true" /></a>}
        </div>
        <div>
          {recap && <Link className="eq-recap-still" to={recap.to} style={{ background: recap.ground }} tabIndex={-1} aria-hidden="true"><img src={recap.still} alt="" width="1200" height="1000" loading="lazy" decoding="async" /></Link>}
          <p className="eq-event-location">{event.location}{event.time && <><br />{event.time.replace(" - ", " – ")} ET</>}</p>
        </div>
      </div>
    </details>
  );
}

export function UpcomingEvents({ preview = false }: { preview?: boolean }) {
  const now = useClock(...EVENT_BOUNDARIES, MEET_THE_CLUBS.over);
  const upcoming = events.filter(event => !isPastEvent(event, now)).sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  // On the home page, skip the section between seasons rather than lead with "nothing scheduled".
  // The Events page keeps the empty state and its sign-up link.
  if (preview && !upcoming.length) return null;
  return (
    <section className="eq-section eq-upcoming-events" id={preview ? "events" : "upcoming-events"} data-tone={preview ? "teal" : "cream"} aria-labelledby="upcoming-events-title">
      <div className="eq-events-heading">
        <h2 id="upcoming-events-title" data-reveal>Upcoming events</h2>
        {preview && <Link className="eq-text-link" to="/events">All events<ArrowUpRight size={22} aria-hidden="true" /></Link>}
      </div>
      {upcoming.map(event => <UpcomingEvent key={event.id} event={event} preview={preview} />)}
      {!upcoming.length && <div className="eq-events-empty"><p>{now < MEET_THE_CLUBS.over ? `Find us at ${MEET_THE_CLUBS.name}, ${MEET_THE_CLUBS.dates}. ${MEET_THE_CLUBS.ourDay}.` : "Members get the next invitation by email."}</p><Link className="club-btn is-navy" to="/join">Join UBLDA</Link></div>}
    </section>
  );
}

export function PastEvents({ preview = false }: { preview?: boolean }) {
  const now = useClock(...EVENT_BOUNDARIES);
  const past = events.filter(event => isPastEvent(event, now)).sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  return (
    <section className={`eq-section eq-event-archive${preview ? " eq-event-archive--preview" : ""}`} id={preview ? "recent-events" : "past-events"} data-tone="gold" aria-labelledby="past-events-title">
      <div className="eq-events-heading">
        <h2 id="past-events-title" data-reveal>{preview ? <>Recent events</> : <>Past events</>}</h2>
        {preview && <Link className="eq-text-link" to="/events#past-events">View all past events<ArrowUpRight size={22} aria-hidden="true" /></Link>}
      </div>
      {(preview ? past.slice(0, 2) : past).map(event => <EventRecap key={event.id} event={event} preview={preview} />)}
    </section>
  );
}
