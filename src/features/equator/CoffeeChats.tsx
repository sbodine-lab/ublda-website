import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONSULTANTS } from "../../lib/consultingTeam";
import { chatMembers, checkChat, fortnight, HOURS, hourName, longDay, mixed, monthOf, slotOf } from "../../lib/coffeeChats";
import { board, teamPhoto } from "./content";
import { FormProblem, FormTrap } from "./FormParts";
import { useMotionPaused } from "./motionPreference";
import { useSend } from "./useSend";
import "./siteForm.css";
import "./guidedForm.css";
import "./coffeeChats.css";

type Person = { name: string; role: string };
const firstName = (name: string) => name.split(" ")[0];
const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Fortnights a visitor can look ahead. */
const PAGES = 6;

/** Members sit behind a table. Choosing one pours their coffee and opens a
    request for a day and time. The order changes every visit. Hidden when nobody is taking requests. */
export function CoffeeChats() {
  const [seated, setSeated] = useState<Person[]>([]);
  useEffect(() => {
    const stop = new AbortController();
    chatMembers(stop.signal).then((names) => {
      const on = (group: Person[]) => group.filter((p) => names.includes(p.name));
      setSeated(mixed(on(board), on(CONSULTANTS)));
    }, () => {});
    return () => stop.abort();
  }, []);
  return seated.length ? <Table seated={seated} /> : null;
}

function Table({ seated }: { seated: Person[] }) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const seats = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const paused = useMotionPaused();
  const [now] = useState(() => Date.now());
  const [here, setHere] = useState(false);
  const [member, setMember] = useState("");
  const [page, setPage] = useState(0);
  const [day, setDay] = useState("");
  const [hour, setHour] = useState<number>();
  const [values, setValues] = useState({ name: "", uniqname: "", topic: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, problem, send, again, clearProblem } = useSend("coffee");
  const days = fortnight(now, page);
  const months = [...new Set(days.map((d) => monthOf(d.day)))].join(" and ");
  const ready = !!member && !!day && hour !== undefined;
  const when = ready ? `${longDay(day)} at ${hourName(hour)}` : "";
  const sent = state === "done";
  const busy = state === "sending" || sent;

  useEffect(() => {
    // The page grew, so the scroll scenes below need new positions.
    ScrollTrigger.refresh();
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setHere(true);
      watch.disconnect();
    }, { threshold: 0.35 });
    watch.observe(seats.current!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (ready) details.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [ready]);
  useEffect(() => {
    if (!sent) return;
    done.current?.focus({ preventScroll: true });
    // Wait a frame: the browser first corrects its scroll for the shorter page.
    const frame = requestAnimationFrame(() => done.current?.scrollIntoView({ block: "center", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [sent]);

  const slide = (way: number) => seats.current!.scrollBy({ left: way * seats.current!.clientWidth * 0.7, behavior: paused ? "instant" : "smooth" });

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !ready) return;
    clearProblem();
    const form = e.currentTarget;
    const found = checkChat(values);
    setErrors(found);
    const wrong = Object.keys(found)[0];
    if (wrong) return form.querySelector<HTMLElement>(`[name="${wrong}"]`)?.focus();
    const refused = await send({ ...values, member, slot: slotOf(day, hour), website: String(new FormData(form).get("website") ?? "") });
    if (refused) setErrors(refused);
  }
  const field = (name: "name" | "uniqname") => ({
    id: `${uid}-${name}`,
    name,
    value: values[name],
    required: true,
    maxLength: 100,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${uid}-${name}-error` : undefined,
    onChange: (e: { target: { value: string } }) => {
      setValues({ ...values, [name]: e.target.value });
      setErrors({ ...errors, [name]: "" });
    },
  });

  return (
    <section className="chats" ref={root} aria-labelledby={`${uid}-h`} data-here={here}>
      <div className="chats-top">
        <h2 id={`${uid}-h`}>Get coffee with a member</h2>
        <div className="chat-arrows">
          <button type="button" aria-label="Previous members" onClick={() => slide(-1)}><ArrowLeft aria-hidden="true" /></button>
          <button type="button" aria-label="More members" onClick={() => slide(1)}><ArrowRight aria-hidden="true" /></button>
        </div>
      </div>
      <div className="chat-seats" ref={seats} role="group" aria-label="Choose a member">
        {seated.map(({ name, role }, i) => (
          <button
            key={name}
            type="button"
            className="chat-seat"
            style={{ "--i": Math.min(i, 8) } as CSSProperties}
            aria-pressed={member === name}
            aria-disabled={busy}
            onClick={() => {
              if (busy) return;
              flushSync(() => setMember(name));
              clearProblem();
              // The question appears below, so take keyboards and screen readers to it.
              question.current?.focus({ preventScroll: true });
              question.current?.scrollIntoView({ block: "nearest", behavior: paused ? "instant" : "smooth" });
            }}
          >
            <span className="chat-name">
              <strong>{name}</strong>
              {role}
            </span>
            <span className="chat-person" aria-hidden="true">
              <img src={teamPhoto(name)} alt="" width="800" height="800" loading="lazy" />
              <Cup />
            </span>
          </button>
        ))}
      </div>
      <div className="chat-table">
        {sent ? (
          <div className="chat-done">
            <h3 ref={done} tabIndex={-1}>{firstName(member)} has your request.</h3>
            <p>
              You suggested {when}.
              <br />
              {firstName(member)} will email you to settle on a time.
            </p>
            <button type="button" className="guided-next" onClick={() => {
              flushSync(() => {
                again();
                setMember("");
                setDay("");
                setHour(undefined);
              });
              seats.current?.querySelector("button")?.focus();
            }}>
              Ask someone else
            </button>
          </div>
        ) : member ? (
          <>
            <div className="chat-when">
              <h3 ref={question} tabIndex={-1}>When would you like to meet {firstName(member)}?</h3>
              <div className="chat-month">
                <p role="status">{months}</p>
                <button type="button" aria-label="Earlier dates" aria-disabled={!page} onClick={() => setPage(Math.max(0, page - 1))}><ArrowLeft aria-hidden="true" /></button>
                <button type="button" aria-label="Later dates" aria-disabled={page === PAGES - 1} onClick={() => setPage(Math.min(PAGES - 1, page + 1))}><ArrowRight aria-hidden="true" /></button>
              </div>
              <div className="chat-days" role="group" aria-label="Day">
                {WEEK.map((name) => <span key={name} aria-hidden="true">{name.slice(0, 3)}</span>)}
                {days.map(({ day: d, open }) => (
                  <button key={d} type="button" disabled={!open} aria-pressed={day === d} aria-label={longDay(d)} onClick={() => !busy && setDay(d)}>
                    {Number(d.slice(8))}
                  </button>
                ))}
              </div>
              <div className="guided-options" role="group" aria-label="Time">
                {HOURS.map((h) => (
                  <button key={h} type="button" aria-pressed={hour === h} onClick={() => !busy && setHour(h)}>
                    {hourName(h)}
                  </button>
                ))}
              </div>
            </div>
            {ready && (
              <form ref={details} onSubmit={submit} noValidate aria-label="Your details">
                <h3>{when}</h3>
                <p>{firstName(member)} may suggest another time.</p>
                <div className="guided-answer">
                  <label htmlFor={`${uid}-name`}>Full name</label>
                  <input {...field("name")} autoComplete="name" />
                  {errors.name && <span className="sform-error" id={`${uid}-name-error`} role="alert">{errors.name}</span>}
                </div>
                <div className="guided-answer">
                  <label htmlFor={`${uid}-uniqname`}>Uniqname</label>
                  <input {...field("uniqname")} autoComplete="username" autoCapitalize="none" spellCheck={false} />
                  {errors.uniqname && <span className="sform-error" id={`${uid}-uniqname-error`} role="alert">{errors.uniqname}</span>}
                </div>
                <div className="guided-answer">
                  <label htmlFor={`${uid}-topic`}>What would you like to talk about? (optional)</label>
                  <input id={`${uid}-topic`} name="topic" maxLength={300} value={values.topic} onChange={(e) => setValues({ ...values, topic: e.target.value })} />
                </div>
                <FormTrap />
                <button type="submit" className="guided-next" aria-disabled={busy}>
                  {state === "sending" ? "Sending" : `Send request to ${firstName(member)}`}
                </button>
                <p className="sr-only" role="status">{state === "sending" && "Sending"}</p>
                <FormProblem problem={problem} />
              </form>
            )}
          </>
        ) : (
          <p className="chat-start">Choose who you’d like to meet.</p>
        )}
      </div>
    </section>
  );
}

function Cup() {
  const uid = useId();
  return (
    <svg className="chat-cup" viewBox="0 0 96 104">
      <g className="chat-steam">
        <path d="M30 34c-7-8 6-13 0-24" />
        <path d="M45 30c-7-8 6-13 0-24" />
        <path d="M60 34c-7-8 6-13 0-24" />
      </g>
      <clipPath id={uid}>
        <path d="M12 44h66l-5 46a10 10 0 0 1-10 9H27a10 10 0 0 1-10-9z" />
      </clipPath>
      <path className="chat-handle" d="M75 54h6a10 10 0 0 1 0 25h-9" />
      <g clipPath={`url(#${uid})`}>
        <path className="chat-glass" d="M0 40h96v64H0z" />
        <path className="chat-coffee" d="M0 52h96v60H0z" />
      </g>
    </svg>
  );
}
