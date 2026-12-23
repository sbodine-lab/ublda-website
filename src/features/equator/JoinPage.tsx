import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { BLDA_URL } from "./content";
import { GuidedForm } from "./GuidedForm";
import { MeetTheClubs, RecruitingTimeline } from "./Recruiting";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import { RUSH } from "../../lib/recruiting";
import type { Values } from "../../lib/siteForms";
import { useClock } from "../../lib/useClock";
import "./join.css";

type Program = "membership" | "consulting";

/** The two ways to join fill the opening view. Picking one opens its form
    where it stands and folds the other to a line. */
export function JoinPage() {
  const now = useClock(RUSH.over);
  const paused = useMotionPaused();
  const still = useDeviceReducedMotion() || paused;
  const { search } = useLocation();
  const asked = new URLSearchParams(search).get("program");
  const linked = asked === "membership" || asked === "consulting" ? asked : null;
  const [open, setOpen] = useState<{ search: string; program: Program | null }>({ search, program: linked });
  if (open.search !== search) setOpen({ search, program: linked });
  // Answers carry over when someone switches between the two.
  const [answers, setAnswers] = useState<Values>({});
  const root = useRef<HTMLDivElement>(null);

  const rush = now < RUSH.over ? `Rush runs ${RUSH.starts} to ${RUSH.ends}.` : "Rush is over for this winter.";
  const programs: { id: Program; title: string; line: string; act: string; form: { title: string; note: ReactNode } }[] = [
    {
      id: "membership",
      title: "General membership",
      line: "Open to all undergraduates. No rush and no application.",
      act: "Join now",
      form: { title: "General membership", note: <>For undergraduates. Graduate students can join <a href={BLDA_URL}>BLDA</a>.</> },
    },
    {
      id: "consulting",
      title: "Consulting",
      line: `Work for a real client. ${rush}`,
      act: "I’m interested",
      form: { title: "Consulting interest form", note: `${rush} We take all majors.` },
    },
  ];

  const pick = (program: Program) => {
    const backs = [...root.current!.querySelectorAll<HTMLElement>(".joinup-back")];
    const before = backs.map((back) => back.getBoundingClientRect());
    flushSync(() => setOpen({ search, program }));
    const way = root.current!.querySelector<HTMLElement>(`[data-way="${program}"]`)!;
    // Focus inside the tap itself, or phones keep the keyboard closed.
    way.querySelector<HTMLElement>("input")?.focus({ preventScroll: true });
    // Each colour grows or folds from where it stood.
    if (!still)
      backs.forEach((back, i) => {
        const from = before[i], to = back.getBoundingClientRect();
        back.animate(
          [
            { left: `${from.left - to.left}px`, top: `${from.top - to.top}px`, width: `${from.width}px`, height: `${from.height}px` },
            { left: 0, top: 0, width: `${to.width}px`, height: `${to.height}px` },
          ],
          { duration: 520, easing: "cubic-bezier(.3,0,.1,1)" },
        );
      });
    const top = way.getBoundingClientRect().top;
    if (top < 84 || top > innerHeight * 0.4) scrollBy({ top: top - 96, behavior: still ? "instant" : "smooth" });
  };

  return (
    <div className="joinup">
      <div className="joinup-open">
        <div className="edition-title">
          <h1>Join UBLDA</h1>
        </div>
        <div className="joinup-ways" id="sign-up" ref={root} data-open={open.program ?? ""}>
          {programs.map(({ id, title, line, act, form }) => (
            <section className="joinup-way" key={id} data-way={id} data-picked={open.program === id} aria-label={title}>
              <span className="joinup-back" aria-hidden="true" />
              {open.program === id ? (
                <GuidedForm id={id} {...form} start={answers} onChange={setAnswers} />
              ) : (
                <div className="joinup-offer">
                  <div>
                    <h2>{title}</h2>
                    <p>{line}</p>
                  </div>
                  <button type="button" onClick={() => pick(id)}>
                    <span>{act}</span> <ArrowRight aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
      {open.program === "consulting" ? <RecruitingTimeline /> : <MeetTheClubs />}
      <figure className="joinup-us">
        <img src="/team/moments/join-1940.webp" srcSet="/team/moments/join-1100.webp 1100w, /team/moments/join-1940.webp 1940w" sizes="(max-width: 767px) 850px, 100vw"
          width={1940} height={526} alt="Fourteen UBLDA members with their arms around each other after a fireside chat" loading="lazy" />
      </figure>
      <ul className="joinup-after">
        {next.map(([label, to]) => (
          <li key={to}>
            <Link to={to}>
              {label} <ArrowUpRight aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <section className="ledger">
        <div>
          <h2>Questions</h2>
        </div>
        <div>
          {questions.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <span aria-hidden="true">+</span>
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

const next = [
  ["Why join UBLDA?", "/#why-join"],
  ["Come to our events", "/events"],
  ["See our consulting work", "/consulting/work"],
];

const questions: [question: string, answer: ReactNode][] = [
  ["Do I need to have a disability to join?", "No. UBLDA is for students with and without disabilities."],
  [
    "Can graduate students join?",
    <>
      UBLDA is for undergraduates. Graduate students can join{" "}
      <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a>, the MBA
      club at Ross. Our events are open to every U-M student.
    </>,
  ],
  [
    "Do I need consulting experience?",
    <>
      No. We do expect motivation to learn and effort throughout recruiting. To
      practice case interviews, we most recommend{" "}
      <a href="https://www.youtube.com/@HackingtheCaseInterview">
        Hacking the Case Interview on YouTube
      </a>
      .
    </>,
  ],
  [
    "How can I request accessibility support?",
    "Tell us on the contact page before the event or email snaber@umich.edu.",
  ],
];
