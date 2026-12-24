import type { ReactNode } from "react";

/** The title at the top of a page, with an optional line beside it. In a file of
    its own, so a page of text doesn't bring the team and the forms with it. */
export function PageHeading({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="edition-title">
      <h1>{children}</h1>
      {aside && <p>{aside}</p>}
    </div>
  );
}
