import { Link } from "react-router-dom";
import { PastEvents, UpcomingEvents } from "./EventSections";
import { EventSwirl } from "./EventSwirl";

export function EventsPage() {
  return (
    <>
      <EventSwirl />
      <div className="journal swirl-after">
        <p>
          We hosted two fireside chats and a panel in 2026. All U-M students are welcome.
        </p>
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
