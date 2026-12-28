import { Link } from "react-router-dom";
import { REMOVAL_FORM_URL } from "../../lib/forms";
import { PageHeading } from "./PageHeading";

/* The privacy policy. It has to match what the site really does, so change it
   in the same pull request as any form field, stored preference, outside
   service or visitor count, and move the date. What it is based on:
   docs/privacy.md. */
export function Privacy() {
  return (
    <div className="report access">
      <PageHeading>Privacy</PageHeading>
      <div className="report-grid">
        <h2>What you send us</h2>
        <div>
          <p>
            UBLDA is a student organization at the University of Michigan. We
            only learn who you are if you tell us through a form or an email.
          </p>
          <ul>
            <li>The membership and consulting forms ask for your name, uniqname, year and major.</li>
            <li>Consulting applications also ask for written answers. You can add a resume link and anything you need during recruiting.</li>
            <li>Partner and contact forms ask for your name, email and message. Partners also give an organization.</li>
            <li>The unsubscribe form asks which address to take off our email list.</li>
            <li>Anonymous feedback saves your message and nothing about you.</li>
          </ul>
        </div>
      </div>
      <div className="report-grid">
        <h2>How we use it</h2>
        <div>
          <p>
            We use it to reply, run the club and send club emails. We never sell
            it or use it for ads.
          </p>
          <p>
            Entries go to a club co-president and are saved in a private Google
            Sheet. We share them only with club leaders who need to follow up.
          </p>
          <p>
            If you tell us about a disability or an access need, we use it only
            to arrange what you asked for.
          </p>
        </div>
      </div>
      <div className="report-grid">
        <h2>When you visit</h2>
        <div>
          <p>
            This site has no cookies, ads or outside trackers. Your browser
            remembers paused animation, saved opportunities, event RSVPs, your
            place on a page and which club photos and featured opportunities you
            have seen. That stays on your device. So does anything you type in the
            resources search. It also keeps the pages you
            read and some of the site’s own files, so they open faster and
            without a connection. Answers you haven’t sent stay in the open tab until you
            close or reload it.
          </p>
          <p>
            If you use the microphone on the resources page, your device turns your voice
            into text. The sound is never sent or saved. Read aloud only uses voices
            already on your device.
          </p>
          <p>
            We count visits with our own tool. It saves daily totals for page
            views, visits, where visits came from, device type and forms sent. It
            saves nothing about you. We delete totals after 25 months. If your
            browser sends Do Not Track or Global Privacy Control, your visit
            isn’t counted.
          </p>
          <p>
            The picture of Ross shows the hour and the weather in Ann Arbor. Your
            browser asks Open-Meteo for that weather and remembers the answer for
            half an hour. If it sends Do Not Track or Global Privacy Control, it
            doesn’t ask.
          </p>
          <p>
            GitHub hosts the site, Google runs our forms and visit counts and
            Open-Meteo provides the weather. Each receives your IP address, as any
            website does. Their own policies cover what they
            keep: <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy</a>,{" "}
            <a href="https://policies.google.com/privacy">Google privacy</a> and{" "}
            <a href="https://open-meteo.com/en/terms">Open-Meteo privacy</a>.
          </p>
        </div>
      </div>
      <div className="report-grid">
        <h2>Your choices</h2>
        <div>
          <p>
            We keep form entries until they are no longer needed. You can ask to
            see, correct or delete yours at any time. You can also ask us to take
            down a photo of you.
          </p>
          <p>
            <Link className="club-btn is-navy" to="/contact?topic=privacy#write">Ask us</Link>
          </p>
          <p>
            Or email <a href="mailto:snaber@umich.edu">snaber@umich.edu</a>. To
            stop club emails, <a href={REMOVAL_FORM_URL}>unsubscribe</a>.
            We keep unsubscribe requests so you aren’t added again.
          </p>
        </div>
      </div>
      <div className="report-grid">
        <h2>Changes</h2>
        <div>
          <p>
            In effect since <time dateTime="2026-12-28">December 28, 2026</time>.
            If this policy changes, we will update this page and the date.
          </p>
        </div>
      </div>
    </div>
  );
}
