import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Pause, Play, ChevronDown, Landmark, Map, Mic, Users, BriefcaseBusiness, Handshake, GraduationCap, MessagesSquare, BookOpen, Mail } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Brand } from "./Brand";
import { menuPages } from "./menuPages";
import { useMotionPaused } from "./motionPreference";

const menuIcons: Record<string, typeof Landmark> = {
  "/about": Landmark, "/roadmap": Map, "/speakers": Mic, "/team": Users,
  "/consulting": BriefcaseBusiness, "/partnerships": Handshake,
  "/opportunities": GraduationCap, "/community": MessagesSquare, "/resources": BookOpen, "/contact": Mail,
};

export function Header({
  home,
  systemMotion,
  onToggleMotion,
}: {
  home: boolean;
  systemMotion: boolean;
  onToggleMotion: () => void;
}) {
  const paused = useMotionPaused();
  const { pathname } = useLocation();
  // A page inside a section marks the section's link.
  const here = (url: string) => (pathname === url ? ("page" as const) : pathname.startsWith(url + "/") ? ("true" as const) : undefined);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const expanded = open || hover;
  const [moved, setMoved] = useState(false);
  /** Until the page has been drawn once in its place, the bar takes its own
      without gliding there. */
  const [arriving, setArriving] = useState(true);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pointer = useRef<{ x?: number; y?: number }>({});
  /** The page moved the menu under a pointer that rests. */
  const resting = useRef(false);
  useLayoutEffect(() => {
    let frame = 0;
    // useArrive scrolls the page to its place right after this.
    queueMicrotask(() => {
      flushSync(() => setMoved(window.scrollY > 50));
      frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => setArriving(false))));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const scroll = () => setMoved(window.scrollY > 50);
    const escape = (e: KeyboardEvent) => {
      // Escape also puts away a menu that opened under the pointer.
      if (e.key === "Escape") setHover(false);
    };
    const close = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node)) {
        setOpen(false);
        setHover(false);
      }
    };
    const follow = ({ screenX: x, screenY: y }: PointerEvent) => { pointer.current = { x, y }; };
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointermove", follow, { passive: true });
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointermove", follow);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const travelled = ({ screenX, screenY }: { screenX: number; screenY: number }) =>
    screenX !== pointer.current.x || screenY !== pointer.current.y;
  return (
    <header
      className={
        "club-head" + (!moved ? " at-top" : "") + (home ? " on-home" : "") + (arriving ? " is-arriving" : "")
      }
    >
      <nav aria-label="Main">
        <Brand />
        <Link className="club-wide" to="/about" aria-current={here("/about")}>
          About
        </Link>
        <Link to="/events" aria-current={here("/events")}>Events</Link>
        <div
          className="club-explore"
          ref={menu}
          onPointerEnter={(e) => {
            resting.current = !travelled(e);
            if (e.pointerType === "mouse" && !resting.current) setHover(true);
          }}
          onPointerMove={(e) => {
            if (!resting.current || !travelled(e)) return;
            resting.current = false;
            if (e.pointerType === "mouse") setHover(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setHover(false);
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setOpen(false);
              setHover(false);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && expanded) {
              setOpen(false);
              setHover(false);
              trigger.current?.focus();
            }
          }}
        >
          <button
            ref={trigger}
            aria-expanded={expanded}
            aria-controls="club-menu"
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown") return;
              e.preventDefault();
              flushSync(() => setOpen(true));
              const links = menu.current?.querySelectorAll<HTMLAnchorElement>("a");
              Array.from(links ?? []).find((link) => link.getClientRects().length)?.focus();
            }}
            onClick={() => {
              setHover(false);
              setOpen(!open);
            }}
          >
            Explore <ChevronDown aria-hidden="true" size={14} />
          </button>
          <div hidden={!expanded} id="club-menu">
            {menuPages.map(([label, url]) => {
              const Icon = menuIcons[url] ?? Landmark;
              return (
                <Link
                  key={url}
                  to={url}
                  aria-current={here(url)}
                  className={url === "/about" || url === "/consulting" ? "club-narrow" : undefined}
                  onClick={() => {
                    setOpen(false);
                    setHover(false);
                  }}
                >
                  <Icon size={18} strokeWidth={1.65} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
        <Link className="club-wide" to="/consulting" aria-current={here("/consulting")}>
          Consulting
        </Link>
        <Link className="club-join" to="/join" aria-current={here("/join")}>Join</Link>
        {!systemMotion && (
          <button
            className="club-pause"
            onClick={onToggleMotion}
            aria-label={paused ? "Resume animations" : "Pause animations"}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>
        )}
      </nav>
    </header>
  );
}
