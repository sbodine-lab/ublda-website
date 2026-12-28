import { Link } from "react-router-dom";
import { PastEvents, UpcomingEvents } from "./EventSections";
import { Extra } from "../../components/Extra";
import { EventSwirl } from "./EventSwirl";

export function EventsPage() {
  return (
    <>
      <Extra><EventSwirl /></Extra>
      <div className="journal swirl-after">
        <p>Meet founders, employers and disability advocates at Ross. All U-{"\u2060"}M students are welcome.</p>
        <p>For captions, an interpreter or anything else you need to take part, <Link to="/contact?topic=access#write">ask for access support</Link>.</p>
        <nav aria-label="On this page">
          <Link to="#upcoming-events">Upcoming</Link>
          <Link to="#past-events">Past events</Link>
          <Link to="/speakers">Speakers</Link>
        </nav>
      </div>
      <UpcomingEvents />
      <PastEvents />
    </>
  );
}
