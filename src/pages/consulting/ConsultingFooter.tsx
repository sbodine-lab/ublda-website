import { Link, useLocation } from "react-router-dom";
import { FooterLinks } from "../../features/equator/FooterLinks";
import { CONSULTING_APPLICATIONS_OPEN } from "../../lib/siteForms";
import { Flight } from "./flight/Flight";
import { useFlightStatus } from "./flight/status";

/** The end of every consulting page. The opening climbs from the courtyard into
    the clouds, and this looks back down through them at Ross. */
export function ConsultingFooter() {
  const { pathname } = useLocation();
  const status = useFlightStatus();
  // The contact page is already the form for proposing a project.
  const contact = pathname === "/consulting/contact";
  return (
    <>
      <Flight />
      <footer className="club-end consulting-end" data-sky={status}>
        <div className="end-view">
          {status !== "drawn" && (
            <picture>
              <source media="(max-width:767px)" type="image/avif" srcSet="/consulting/ross-above-mobile.avif" />
              <source media="(max-width:767px)" srcSet="/consulting/ross-above-mobile.webp" />
              <source type="image/avif" srcSet="/consulting/ross-above.avif" />
              <img src="/consulting/ross-above.webp" alt="" width={1920} height={1500} loading="lazy" decoding="async" />
            </picture>
          )}
        </div>
        <div className="end-words">
          <h2>{contact ? "Join our team" : "Work with us"}</h2>
          <Link to={contact ? "/consulting/apply" : "/consulting/contact"} className="club-btn is-navy">
            {!contact ? "Propose a project" : CONSULTING_APPLICATIONS_OPEN ? "Consulting application" : "Consulting interest form"}
          </Link>
        </div>
        <FooterLinks />
      </footer>
    </>
  );
}
