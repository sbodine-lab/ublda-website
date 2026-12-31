import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Search } from "lucide-react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { PageHeading } from "./PageHeading";
import { keepTurn, openingTurn, TURNS } from "./catalogTurn";
import { PhotoCredits } from "./OpportunityCatalog";
import { fields, readSaved, SAVED_OPPORTUNITIES, types, writeSaved, type Opportunity } from "./opportunityList";
import { feature } from "./opportunityPicks";
import { Found } from "./OpportunityResults";
import { Writeup } from "./OpportunitySheet";
import { everything, inHash, inSaved, readView, whoOptions, type View } from "./opportunityView";
import { useMotionPaused } from "./motionPreference";
import { writeParams } from "./search";
import { findPlace, keepPlace } from "./useArrive";
import { useDay } from "./useDay";
import "./opportunities.css";
import "./opportunityCatalog.css";

/** Counts visits, for the picks. Readers who come Back get what they left. */
let lastTurn: number | undefined;
/** Only turns the page's file holds too, so Back from a program finds the same picks. */
const after = (turn: number) => (turn + 1) % TURNS;

// The opening view is a catalog (OpportunityCatalog.tsx). Searching or picking a
// filter swaps it for a grid of cards. Every item opens our own short write-up
// with buttons out to the program.
export function Opportunities() {
  const paused = useMotionPaused();
  const day = useDay();
  const { key } = useLocation();
  const back = useNavigationType() === "POP";
  const [turn, setTurn] = useState(() => (lastTurn === undefined ? openingTurn() : back ? lastTurn : after(lastTurn)));
  const another = useCallback(() => setTurn(after), []);
  useEffect(() => {
    lastTurn = turn;
    keepTurn(turn);
  }, [turn]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new day has other picks
  const featured = useMemo(() => feature(turn), [turn, day]);
  const [view, setView] = useState(readView);
  const { q: query, field, type, who, michigan } = view;
  const change = useCallback((part: Partial<View>) => setView((was) => ({ ...was, ...part })), []);
  const [saved, setSaved] = useState(readSaved);
  // The Saved view keeps what it opened with, so a card can be saved again
  // after a slip and focus is never lost.
  const [shortlist, setShortlist] = useState<string[] | null>(() => (inSaved() ? readSaved() : null));
  const [open, setOpen] = useState(inHash);
  const input = useRef<HTMLInputElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  // The menu's link to this page, pressed while on it, starts over.
  const [visit, setVisit] = useState(key);
  if (visit !== key) {
    setVisit(key);
    setView(readView());
    setShortlist((was) => (inSaved() ? (was ?? readSaved()) : null));
    setOpen(inHash());
    if (!back) setTurn(after(turn));
  }

  // Letters show up at once; the results follow when a slow phone catches up.
  const q = useDeferredValue(query.trim());
  const narrowed = Object.values({ ...view, q }).some(Boolean);
  const browsing = !narrowed && !shortlist;
  useEffect(() => {
    const yes = (on: boolean) => (on ? "1" : "");
    const was = location.search;
    writeParams({ q, field, in: type, um: yes(michigan), open: yes(view.open), paid: yes(view.paid), who }, { saved: Boolean(shortlist) });
    // After Back the address is right already, and the page has yet to move.
    if (location.search !== was) keepPlace();
  }, [q, field, type, michigan, view.open, view.paid, who, shortlist]);
  // On a phone the careers and types slide, so bring the chosen ones into view.
  useEffect(() => {
    for (const row of tools.current?.querySelectorAll<HTMLElement>(".opps-fields, .opps-tabs") ?? []) {
      const on = row.querySelector<HTMLElement>('[aria-pressed="true"]');
      row.scrollLeft = on ? on.offsetLeft - row.offsetLeft - 24 : 0;
    }
  }, [field, type, browsing]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === SAVED_OPPORTUNITIES || event.key === null) setSaved(readSaved());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const toggleSaved = useCallback((id: string) => {
    // Another tab may have removed the last listing.
    const base = readSaved();
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
    writeSaved(next);
    setSaved(next);
  }, []);

  const clear = useCallback(() => {
    setView(everything);
    setShortlist(null);
    // On a phone, focus in the box would bring the keyboard up over the page.
    (matchMedia("(pointer: coarse)").matches ? tools : input).current?.focus({ preventScroll: true });
  }, []);
  // Moving from the catalog into a list is a page of its own, so Back returns.
  const go = useCallback((part: Partial<View>) => {
    // The catalog keeps its place and the list gets a key of its own, so Back
    // finds the first one again.
    keepPlace();
    history.pushState({ key: Date.now().toString(36) }, "", location.pathname);
    change(part);
    requestAnimationFrame(() => {
      tools.current?.scrollIntoView({ block: "start", behavior: "instant" });
      results.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
  }, [change]);
  useEffect(() => {
    const here = location.pathname;
    const read = () => setOpen(inHash());
    const back = () => {
      setView(readView());
      setShortlist((was) => (inSaved() ? (was ?? readSaved()) : null));
      read();
      if (location.pathname === here) requestAnimationFrame(findPlace);
    };
    window.addEventListener("popstate", back);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", back);
      window.removeEventListener("hashchange", read);
    };
  }, []);

  // Opening adds a history entry so the browser's Back button closes the
  // write-up. Closing it here takes that entry away again.
  const show = useCallback((o: Opportunity) => {
    keepPlace();
    history.pushState({ saved: inSaved(), sheet: true }, "", `#${o.id}`);
    // Forward and Reload bring the page behind it back to the same place too.
    keepPlace();
    setOpen(o);
  }, []);
  const close = () => {
    setOpen(null);
    if (!open || location.hash !== `#${open.id}`) return;
    if ((history.state as { sheet?: boolean } | null)?.sheet) return history.back();
    history.replaceState(history.state, "", location.pathname + location.search);
    keepPlace();
  };

  return (
    <div className="opps">
      <PageHeading>Internships, scholarships and programs</PageHeading>
      <div className="opps-tools" ref={tools} role="search" aria-label="Opportunities" tabIndex={-1}>
        <label className="opps-search">
          <Search aria-hidden="true" />
          <span className="sr-only">Search opportunities</span>
          <input type="search" ref={input} value={query} maxLength={120} enterKeyHint="search" onChange={(e) => change({ q: e.target.value })}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing || !query.trim()) return;
              // Puts the results in view and closes a phone's keyboard.
              e.currentTarget.blur();
              document.querySelector(".opps-status")?.scrollIntoView({ block: "start", behavior: paused ? "instant" : "smooth" });
            }}
            placeholder="Search finance, remote, autism" />
        </label>
        <div className="opps-whom" role="group" aria-label="Who it is for">
          {whoOptions.map(([value, label]) => (
            <button key={label} type="button" aria-pressed={who === value} onClick={() => change({ who: value })}>
              {label}
            </button>
          ))}
        </div>
        <div className="opps-toggles" role="group" aria-label="Narrow the list">
          <button type="button" aria-pressed={view.open} onClick={() => change({ open: !view.open })}>
            Open now
          </button>
          <button type="button" aria-pressed={view.paid} onClick={() => change({ paid: !view.paid })}>
            Paid or funded
          </button>
          <button type="button" aria-pressed={michigan} onClick={() => change({ michigan: !michigan })}>
            At Michigan
          </button>
          <button type="button" aria-pressed={Boolean(shortlist)} onClick={() => setShortlist(shortlist ? null : saved)}>
            <Bookmark aria-hidden="true" /> <span>{saved.length > 0 ? `Saved ${saved.length}` : "Saved"}</span>
          </button>
        </div>
        {!browsing && (
          <>
            <div className="opps-fields" role="group" aria-label="Career area">
              {fields.map((f) => (
                <button key={f} type="button" aria-pressed={field === f} onClick={() => change({ field: field === f ? "" : f })}>
                  {f}
                </button>
              ))}
            </div>
            <div className="opps-tabs" role="group" aria-label="Type">
              {["", ...types].map((t) => (
                <button key={t} type="button" aria-pressed={type === t} onClick={() => change({ type: t })}>
                  {t || "All"}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {/* A new day starts the lists over, so nothing is a day behind. */}
      <Found key={day} {...view} q={q} browsing={browsing} shortlist={shortlist} saved={saved} results={results} turn={turn} featured={featured} onTurn={another} show={show} go={go} clear={clear} onToggle={toggleSaved} />
      <p className="opps-suggest">
        <Link to="/contact?topic=opportunity#write">Suggest an opportunity</Link>
        <span>Program logos don’t mean a partnership with UBLDA.</span>
        {browsing && <PhotoCredits {...featured} />}
      </p>
      <Writeup o={open} saved={open ? saved.includes(open.id) : false} onSave={toggleSaved} onClose={close} />
    </div>
  );
}
