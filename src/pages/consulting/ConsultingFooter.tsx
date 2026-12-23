import { Link, useLocation } from "react-router-dom";
import { FooterLinks } from "../../features/equator/FooterLinks";
import { Clouds } from "./clouds/Clouds";

/** The end of every consulting page. The opening climbs from the courtyard into
    the clouds, and this looks back down through them at Ross. */
export function ConsultingFooter() {
  const { pathname } = useLocation();
  // The contact page is already the form for proposing a project.
  const contact = pathname === "/consulting/contact";
  return (
    <footer className="club-end consulting-end">
      <div className="end-view">
        <picture>
          <source media="(max-width:767px)" type="image/avif" srcSet="/consulting/ross-above-mobile.avif" />
          <source media="(max-width:767px)" srcSet="/consulting/ross-above-mobile.webp" />
          <source type="image/avif" srcSet="/consulting/ross-above.avif" />
          <img src="/consulting/ross-above.webp" alt="" width={2560} height={1440} loading="lazy" decoding="async" />
        </picture>
        <Clouds view="downwards" />
      </div>
      <div className="end-words">
        <h2>{contact ? "Join our team" : "Work with us"}</h2>
        <Link to={contact ? "/consulting/apply" : "/consulting/contact"} className="club-btn is-navy">
          {contact ? "Consulting interest form" : "Propose a project"}
        </Link>
      </div>
      <FooterLinks />
    </footer>
  );
}
