import { Link } from "react-router-dom";
import { AnimatedMark } from "./BrandMotion";

export function Brand() {
  return (
    <Link to="/" className="club-brand" aria-label="UBLDA home">
      <AnimatedMark />
      UBLDA
    </Link>
  );
}
