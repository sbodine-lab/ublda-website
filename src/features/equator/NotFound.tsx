import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading } from "./PageHeading";

/** Mistyped addresses and links to pages that are gone. */
export function NotFound() {
  return (
    <div className="report">
      <PageHeading aside="It may have moved, or the address has a typo.">We can’t find that page</PageHeading>
      <ul className="lost-links">
        {[["/", "Home"], ["/events", "Events"], ["/join", "Join UBLDA"], ["/contact", "Contact us"]].map(([to, name]) => (
          <li key={to}><Link to={to}>{name}<ArrowRight aria-hidden="true" /></Link></li>
        ))}
      </ul>
    </div>
  );
}
