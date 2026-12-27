import { Link, useLocation } from "react-router-dom";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { CONTACT_PROMPTS, CONTACT_TOPICS } from "../../lib/siteForms";
import { companyContact } from "./content";
import { EmailText } from "./EmailText";
import { PageHeading } from "./PageHeading";
import { SiteForm } from "./SiteForm";

const topicFor: Record<string, string> = {
  join: CONTACT_TOPICS[0], access: CONTACT_TOPICS[1], speaker: CONTACT_TOPICS[2], opportunity: CONTACT_TOPICS[3], barrier: "Report a barrier", privacy: "Privacy request",
};

export function Contact() {
  const { search, key } = useLocation();
  const asked = new URLSearchParams(search).get("topic") ?? "";
  const topic = Object.hasOwn(topicFor, asked) ? topicFor[asked] : "";
  return (
    <div className="report">
      <PageHeading>{CONTACT_PROMPTS[topic]?.title ?? "Contact UBLDA"}</PageHeading>
      <section className="report-grid write contact" id="write" aria-label="Write to us">
        <div className="sform-card">
          {/* Choosing Contact again after sending starts a new one. */}
          <SiteForm key={topic + key} id="contact" fixed={topic ? { topic } : undefined} />
        </div>
        <div>
          <ul className="desk">
            {topic && (
              <li>
                <strong>Something else?</strong>
                <Link to="/contact#write">Send a message</Link>
              </li>
            )}
            {!topic && <>
            <li>
              <strong>Connect with our team</strong>
              <Link to="/#coffee">Email one of us</Link>
            </li>
            <li>
              <strong>Bring us a project or an event</strong>
              <Link to="/partnerships">Corporate relations</Link>
              <a href={`mailto:${companyContact.email}`}><EmailText of={companyContact.email} /></a>
            </li>
            <li>
              <strong>Become a member</strong>
              <Link to="/join">Join UBLDA</Link>
            </li>
            <li>
              <strong>Leave the email list</strong>
              <a href={REMOVAL_FORM_URL}>Unsubscribe</a>
            </li>
            <li>
              <strong>Visit</strong>
              Ross School of Business
              <br />
              701 Tappan Avenue, Ann Arbor
            </li>
            </>}
          </ul>
        </div>
      </section>
    </div>
  );
}
