import type { MouseEvent } from "react";
import { Link, useNavigate, type LinkProps } from "react-router-dom";
import { useMotionPaused } from "./motionPreference";
import { pageAt } from "./pages";
import { nextArrival } from "./useArrive";

/** The screen stands still while the browser waits for the next page, so that
    page's code has to be here. True if it is, or comes in a moment. */
const isHere = (path: string) =>
  Promise.race([pageAt(path).load(), new Promise<boolean>((done) => setTimeout(done, 80, false))]);

/* A link whose photo grows into the photo on the next page, where the browser
   supports view transitions. Everywhere else it is a plain link. */
export function MorphLink({ to, onClick, ...rest }: Omit<LinkProps, "to"> & { to: string }) {
  const navigate = useNavigate();
  const paused = useMotionPaused();
  async function go(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || paused || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!("startViewTransition" in document)) return;
    event.preventDefault();
    const image = event.currentTarget.querySelector("img");
    if (!(await isHere(to))) return void navigate(to);
    document.querySelectorAll<HTMLElement>("[data-morph]").forEach((el) => { el.style.viewTransitionName = "none"; });
    if (image) image.style.viewTransitionName = "speaker-photo";
    document.startViewTransition(() => {
      const drawn = nextArrival();
      void navigate(to);
      return drawn;
    }).ready.catch(() => {}); // A quicker click elsewhere skips it.
  }
  return <Link to={to} onClick={(event) => void go(event)} {...rest} />;
}
