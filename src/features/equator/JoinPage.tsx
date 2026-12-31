import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BLDA_URL } from "./content";
import { GuidedForm } from "./GuidedForm";
import { Extra } from "../../components/Extra";
import { HeroScene } from "./HeroScene";
import { SCENES } from "./heroScenes";
import { MeetTheClubs, RecruitingTimeline } from "./Recruiting";
import { useDeviceReducedMotion, useMotionPaused } from "./motionPreference";
import { under } from "./sky/overhead";
import { useSky } from "./sky/useSky";
import { MEET_THE_CLUBS, RUSH } from "../../lib/recruiting";
import { applicationsLine, CONSULTING_APPLICATIONS_OPEN, type Values } from "../../lib/siteForms";
import { useClock } from "../../lib/useClock";
import "./join.css";

type Program = "membership" | "consulting";

/** Graduate students join the email list by email. The form is for members. */
const EMAIL_LIST = "mailto:snaber@umich.edu?subject=Add%20me%20to%20the%20UBLDA%20email%20list";

/** The two ways to join fill the opening view. Picking one opens its form
    where it stands and folds the other to a line. */
export function JoinPage() {
  const now = useClock(MEET_THE_CLUBS.over, RUSH.over);
  const paused = useMotionPaused();
  const sky = useSky(SCENES.join.outdoors, SCENES.join.night);
  const still = useDeviceReducedMotion() || paused;
  const { search, hash, key } = useLocation();
  const asked = new URLSearchParams(search).get("program");
  const linked = asked === "membership" || asked === "consulting" ? asked : null;
  const [open, setOpen] = useState<{ key: string; program: Program | null }>({ key, program: linked });
  // Answers carry over when someone switches between the two.
  const [answers, setAnswers] = useState<Values>({});
  const [sent, setSent] = useState<Partial<Record<Program, Values>>>({});
  // A link to this page opens the form it asks for. Join in the menu asks for
  // neither, so the next person at a shared laptop starts with empty forms.
  if (open.key !== key) {
    setOpen({ key, program: hash ? open.program : linked });
    if (!hash && !linked && Object.keys(sent).length) {
      setSent({});
      setAnswers({});
    }
  }
  /** When a form last opened. The second half of a double click lands on the
      other one, which has just moved under the pointer. */
  const picked = useRef(-1000);
  const root = useRef<HTMLDivElement>(null);

  const rush = now < RUSH.over ? `Recruitment is ${RUSH.starts} to ${RUSH.ends}.` : "Applications are closed.";
  const programs: { id: Program; title: string; line: ReactNode; act: string; form: { title: string; note: ReactNode } }[] = [
    {
      id: "membership",
      title: "General membership",
      line: <>Open to all U-M undergraduates. <br />No application required.</>,
      act: "Join the club",
      form: { title: "General membership", note: <>For undergraduates. Graduate students can come to every event and join our <a href={EMAIL_LIST}>email list</a>.</> },
    },
    {
      id: "consulting",
      title: "Consulting",
      line: <>Apply separately for client work. <br />{rush}</>,
      act: CONSULTING_APPLICATIONS_OPEN ? "Apply now" : "Join the interest list",
      form: { title: CONSULTING_APPLICATIONS_OPEN ? "Consulting application" : "Consulting interest form", note: `${applicationsLine(now)} All undergraduate majors are welcome.` },
    },
  ];

  const pick = (program: Program, at: number) => {
    if (at - picked.current < 500) return root.current!.querySelector<HTMLElement>("[data-picked=true] input")?.focus({ preventScroll: true });
    picked.current = at;
    const backs = [...root.current!.querySelectorAll<HTMLElement>(".joinup-back")];
    const before = backs.map((back) => back.getBoundingClientRect());
    flushSync(() => setOpen({ key, program }));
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
    // Phones lift the first field above the keyboard, with the title or the
    // folded choice still clear of the menu.
    const upright = innerHeight > innerWidth;
    const room = upright ? 156 : 96;
    // A phone on its side can't fit the title and the first field.
    const { bottom } = way.querySelector("input")?.getBoundingClientRect() ?? { bottom: 0 };
    const by = Math.max(top < room - 12 || top > innerHeight * (upright ? 0.25 : 0.4) ? top - room : 0, bottom + 24 - innerHeight);
    if (by) scrollBy({ top: by, behavior: still ? "instant" : "smooth" });
  };

  return (
    <div className="joinup">
      <div className={"joinup-open" + under(sky)}>
        <Extra><HeroScene scene="join" /></Extra>
        <h1>Join UBLDA</h1>
        <div className="joinup-ways" id="sign-up" ref={root} data-open={open.program ?? ""}>
          {programs.map(({ id, title, line, act, form }) => (
            <section className="joinup-way" key={id} data-way={id} data-picked={open.program === id} aria-label={title}>
              <span className="joinup-back" aria-hidden="true" />
              {open.program === id ? (
                <GuidedForm id={id} {...form} start={answers} onChange={setAnswers}
                  sent={sent[id]} onSent={(values) => setSent((all) => ({ ...all, [id]: values }))} />
              ) : (
                <div className="joinup-offer">
                  <div>
                    <h2>{title}</h2>
                    <p>{line}</p>
                  </div>
                  <button type="button" onClick={(e) => pick(id, e.timeStamp)}>
                    <span>{act}</span> <ArrowRight aria-hidden="true" />
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
      {open.program === "consulting" ? <RecruitingTimeline /> : <MeetTheClubs />}
      <section className="joinup-us" aria-labelledby="joinup-us-h">
        <h2 id="joinup-us-h">Get to know us</h2>
        <ul>
          {next.map(([label, to]) => (
            <li key={to}>
              <Link to={to}>{label} <ArrowRight aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="ledger" id="faq" aria-labelledby="join-faq-title">
        <div>
          <h2 id="join-faq-title">Frequently asked questions</h2>
        </div>
        <div>
          {questions(now).map(([q, a]) => (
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
  ["Connect with our team", "/#coffee"],
  ["Come to our events", "/events"],
  ["See our consulting work", "/consulting/work"],
];

const questions = (now: number): [question: string, answer: ReactNode][] => [
  ["What do members do?", "Meet other students, help choose speakers and ask business leaders about their work. You can also apply separately for consulting projects."],
  ["Does UBLDA charge membership dues?", "No. There’s no cost to join."],
  ["When can I join?", `Membership is open all year. Consulting has its own application. ${applicationsLine(now)}`],
  ["Do I need to have a disability to join?", "No. UBLDA is for students with and without disabilities."],
  [
    "Can graduate students join?",
    <>
      Graduate students are welcome at every event. Email{" "}
      <a href={EMAIL_LIST}>snaber@umich.edu</a> to join our email list.
      Membership is for undergraduates, and{" "}
      <a href={BLDA_URL}>Business Leaders for Diverse Abilities</a> is the club
      for Ross MBA students.
    </>,
  ],
  [
    "Do I need consulting experience?",
    <>
      No. You can apply without prior experience. To
      practice case interviews, we recommend{" "}
      <a href="https://www.youtube.com/@HackingtheCaseInterview">
        Hacking the Case Interview on YouTube
      </a>
      .
    </>,
  ],
  [
    "How can I request accessibility support?",
    <>
      Tell us on the <Link to="/contact?topic=access#write">contact page</Link>{" "}
      before the event or email{" "}
      <a href="mailto:snaber@umich.edu">snaber@umich.edu</a>.
    </>,
  ],
];
