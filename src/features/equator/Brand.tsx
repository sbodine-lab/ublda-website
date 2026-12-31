import { Link, useLocation } from "react-router-dom";
import { AnimatedMark } from "./BrandMotion";

/** The club's logo. The consulting pages add their name under it, and it still
    leads to the club's home page. */
export function Brand() {
  const { pathname } = useLocation();
  if (/^\/consulting(\/|$)/.test(pathname)) {
    return (
      <Link to="/" className="club-brand is-consulting" aria-label="UBLDA Consulting, UBLDA home">
        <AnimatedMark />
        <span>
          UBLDA{" "}
          <small>Consulting</small>
        </span>
      </Link>
    );
  }
  return (
    <Link to="/" className="club-brand" aria-label="UBLDA home">
      <AnimatedMark />
      UBLDA
    </Link>
  );
}
