import { Link } from "react-router-dom";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { Brand } from "./Brand";
import { menuPages } from "./menuPages";

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1v5.45h-4v-4.83c0-1.15-.02-2.64-1.61-2.64-1.61 0-1.86 1.26-1.86 2.56v4.91h-4v-11Z" />
  </svg>
);
const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none" />
  </svg>
);

/** The links at the end of every page, on the club and consulting footers. */
export function FooterLinks() {
  return (
    <div className="club-directory">
      <div className="end-brand">
        <div className="end-name">
          <Brand />
          <p>Est. 2026</p>
        </div>
        <div className="end-social">
          <a href="https://www.instagram.com/michiganublda/" aria-label="UBLDA on Instagram">
            <InstagramIcon />
          </a>
          <a href="https://www.linkedin.com/company/ublda/" aria-label="UBLDA on LinkedIn">
            <LinkedInIcon />
          </a>
        </div>
      </div>
      <nav aria-label="Club">
        <Link to="/">Home</Link>
        <Link to="/join">Join UBLDA</Link>
        <Link to="/events">Events</Link>
        <Link to="/contact">Contact us</Link>
      </nav>
      <nav aria-label="Explore" className="end-explore">
        {menuPages.filter(([, url]) => url !== "/contact").map(([label, url]) => (
          <Link key={url} to={url}>
            {label}
          </Link>
        ))}
      </nav>
      <nav aria-label="This site">
        <Link to="/accessibility">Accessibility</Link>
        <Link to="/privacy">Privacy</Link>
        <a href={REMOVAL_FORM_URL}>Unsubscribe</a>
        <a href="/prints/credits.txt">Media credits</a>
      </nav>
      <div className="end-base">
        <small>
          Undergraduate Business Leaders for Diverse Abilities is a student
          organization at the University of Michigan.
        </small>
        <small>701 Tappan Avenue, Ann Arbor</small>
        <small>© {new Date().getFullYear()} UBLDA</small>
      </div>
    </div>
  );
}
