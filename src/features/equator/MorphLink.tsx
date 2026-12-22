import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate, type LinkProps } from "react-router-dom";
import { useMotionPaused } from "./motionPreference";

/* A link whose photo grows into the photo on the next page, where the browser
   supports view transitions. Everywhere else it is a plain link. */
export function MorphLink({ to, onClick, ...rest }: Omit<LinkProps, "to"> & { to: string }) {
  const navigate = useNavigate();
  const paused = useMotionPaused();
  function go(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || paused || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!("startViewTransition" in document)) return;
    event.preventDefault();
    const image = event.currentTarget.querySelector("img");
    document.querySelectorAll<HTMLElement>("[data-morph]").forEach((el) => { el.style.viewTransitionName = "none"; });
    if (image) image.style.viewTransitionName = "speaker-photo";
    document.startViewTransition(() => {
      flushSync(() => { void navigate(to); });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  return <Link to={to} onClick={go} {...rest} />;
}
