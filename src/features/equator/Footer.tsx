import { Link, useLocation } from "react-router-dom";
import { Extra } from "../../components/Extra";
import { FooterLinks } from "./FooterLinks";
import { EndScene } from "./footer/EndScene.tsx";
import { under } from "./sky/overhead";
import { useSky } from "./sky/useSky";

/* The page ends inside Ross, looking out under the same sky it began with. */
export function Footer() {
  const { pathname } = useLocation();
  const sky = useSky(true);
  // The join page has just asked, and companies aren't here to join.
  const asked = pathname === "/join" || pathname === "/partnerships";
  return (
    <footer className={"club-end end-room" + under(sky)}>
      <Extra><EndScene /></Extra>
      <div className="end-invite">
        <div className="club-invite">
          {asked ? (
            <p>
              Making business <br />
              work for everyone.
            </p>
          ) : (
            <>
              <h2>Join UBLDA</h2>
              <Link to="/join" className="club-btn">
                Join the club
              </Link>
            </>
          )}
        </div>
      </div>
      <FooterLinks />
    </footer>
  );
}
