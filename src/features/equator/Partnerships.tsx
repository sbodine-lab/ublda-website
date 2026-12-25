import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PARTNER_WAYS, type Values } from "../../lib/siteForms";
import { companyContact } from "./content";
import { EmailText } from "./EmailText";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import { SiteForm } from "./SiteForm";
import "./partnerships.css";

/** The names used in links such as /partnerships?way=speak. */
const IDS = ["recruit", "speak", "event", "project"];
/** A form on the page. The last one stays while its row closes. */
type Shown = { at: number; turn: number; start: Values };

/** Keeps "co-host" on one line. */
const whole = (title: string) => title.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} className="rel-whole">{part}</span> : part));

/** Four things a company can ask for. Picking one opens its form underneath. */
export function Partnerships() {
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const { search } = useLocation();
  const [shown, setShown] = useState<Shown[]>(() => [{ at: IDS.indexOf(new URLSearchParams(search).get("way") ?? ""), turn: 0, start: {} }]);
  const [{ at: open, turn }] = shown;
  // What someone typed follows them from one choice to the next.
  const typed = useRef<Values>({});
  const list = useRef<HTMLUListElement>(null);
  const picked = useRef(-1000);

  const pick = (at: number, time: number) => {
    // The second half of a double click would close what the first one opened.
    if (time - picked.current < 500) return;
    picked.current = time;
    const rows = [...list.current!.children] as HTMLElement[];
    // Where this row ends up once the open form above it has closed.
    const closing = open >= 0 && open < at ? rows[open].lastElementChild!.getBoundingClientRect().height : 0;
    flushSync(() => setShown([{ at: at === open ? -1 : at, turn: turn + 1, start: { ...typed.current } }, shown[0]]));
    if (at === open) return;
    const top = rows[at].getBoundingClientRect().top - closing;
    const bottom = top + rows[at].firstElementChild!.clientHeight + rows[at].querySelector(".rel-form")!.scrollHeight;
    // Bring the whole form up if it runs off the screen, with its title below the menu.
    const by = Math.min(top - 96, Math.max(0, bottom - innerHeight + 24));
    if (by) scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
  };

  return (
    <div className="journal relate">
      <div className="edition-title">
        <h1>Corporate relations</h1>
        <p>Share job openings, speak at Ross or bring our student consultants a business decision to research.</p>
        <address>
          {companyContact.name}, {companyContact.role}
          <a href={`mailto:${companyContact.email}`}><EmailText of={companyContact.email} /></a>
        </address>
      </div>
      <ul className="rel-ways" ref={list} onInput={({ target }) => {
        const { name, value } = target as HTMLInputElement;
        typed.current[name] = value;
      }}>
        {PARTNER_WAYS.map((way, at) => {
          const form = shown.find((s) => s.at === at);
          return (
            <li key={way} data-open={at === open}>
              <h2>
                <button type="button" aria-expanded={at === open} aria-controls={`rel-${IDS[at]}`} onClick={(e) => pick(at, e.timeStamp)}>
                  <span>{whole(way)}</span> <ArrowRight aria-hidden="true" />
                </button>
              </h2>
              <div className="rel-fold" id={`rel-${IDS[at]}`} inert={at !== open}>
                <div className="rel-form">
                  {form && <SiteForm key={form.turn} id="partner" preset={form.start} fixed={{ way }} onDone={() => (typed.current.message = "")} />}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
