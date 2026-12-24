import { Link } from "react-router-dom";
import { PageHeading } from "./PageHeading";

/* The accessibility statement. Follows the W3C template: the standard, how it
   was checked, what is not yet known and how to report a barrier. Update the
   date and the facts whenever the site is tested again. */
export function Accessibility() {
  return (
    <div className="report access">
      <PageHeading>Accessibility</PageHeading>
      <div className="report-grid">
        <h2>Report a barrier</h2>
        <div>
          <p>
            If something on this site doesn’t work for you, tell us which page
            and what happened. You can also ask for anything here in another format.
          </p>
          <p>
            <Link className="club-btn is-navy" to="/contact?topic=barrier#write">Tell us</Link>
          </p>
          <p>
            Or email <a href="mailto:snaber@umich.edu">snaber@umich.edu</a>.
          </p>
        </div>
      </div>
      <div className="report-grid">
        <h2>At our events</h2>
        <div>
          <p>
            Tell us what you need to take part, such as captions, an interpreter
            or a seat with more room. Early notice gives us time to arrange it.
          </p>
          <p>
            <Link to="/contact?topic=access#write">Ask about access at an event</Link>
          </p>
        </div>
      </div>
      <div className="report-grid">
        <h2>How this site is built</h2>
        <div>
          <p>
            We build to the Web Content Accessibility Guidelines (WCAG) 2.2,
            Level AA. We also aim for stricter Level AAA goals on text contrast
            and button size.
          </p>
          <ul>
            <li>Every page works with a keyboard.</li>
            <li>The Pause button in the menu bar stops all animation.</li>
            <li>On the disability resources page you can speak instead of typing. You can also have answers read aloud.</li>
            <li>Text grows with your browser’s text size setting.</li>
            <li>The site follows your device settings for reduced motion, higher contrast and less transparency.</li>
          </ul>
        </div>
      </div>
      <div className="report-grid">
        <h2>Testing</h2>
        <div>
          <p>
            We last tested every page on <time dateTime="2026-12-23">December 23, 2026</time> with
            automated tools and a keyboard, at phone and computer sizes.
          </p>
          <p>
            We have not yet run formal testing with people who use screen
            readers or other assistive technology. Programs we link to run their
            own sites, so their accessibility varies.
          </p>
        </div>
      </div>
    </div>
  );
}
