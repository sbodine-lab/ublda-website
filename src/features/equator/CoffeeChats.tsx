import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CONSULTANTS } from "../../lib/consultingTeam";
import { chatClock, chatDay, chatDays, checkChat, openChats, type ChatTime } from "../../lib/coffeeChats";
import { board, teamPhoto } from "./content";
import { FormProblem, FormTrap } from "./FormParts";
import { useSend } from "./useSend";
import "./siteForm.css";
import "./guidedForm.css";
import "./coffeeChats.css";

const roles = new Map([...CONSULTANTS, ...board].map((person) => [person.name, person.role]));
const firstName = (name: string) => name.split(" ")[0];

/** Members with open times sit behind a table. Choosing one pours their coffee
    and lays out their times. The section stays away until someone has a time. */
export function CoffeeChats() {
  const [times, setTimes] = useState<ChatTime[]>([]);
  useEffect(() => {
    const stop = new AbortController();
    openChats(stop.signal).then(setTimes, () => {});
    return () => stop.abort();
  }, []);
  return times.length ? <Table times={times} drop={(gone) => setTimes(times.filter((t) => t !== gone))} /> : null;
}

function Table({ times, drop }: { times: ChatTime[]; drop: (gone: ChatTime) => void }) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const details = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const [here, setHere] = useState(false);
  const [member, setMember] = useState("");
  const [time, setTime] = useState<ChatTime>();
  const [taken, setTaken] = useState("");
  const [values, setValues] = useState({ name: "", uniqname: "", topic: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { state, problem, send, clearProblem } = useSend("coffee");
  // Sorted once, so nobody changes seats when a time goes.
  const [members] = useState(() => [...new Set(times.map((t) => t.member))].sort());
  const days = chatDays(times.filter((t) => t.member === member));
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
    watch.observe(root.current!.querySelector(".chat-seats")!);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (time) details.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [time]);
  useEffect(() => {
    if (!sent) return;
    done.current?.focus({ preventScroll: true });
    // Wait a frame: the browser first corrects its scroll for the shorter page.
    const frame = requestAnimationFrame(() => done.current?.scrollIntoView({ block: "center", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [sent]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !time) return;
    clearProblem();
    setTaken("");
    const form = e.currentTarget;
    const found = checkChat(values);
    setErrors(found);
    const wrong = Object.keys(found)[0];
    if (wrong) return form.querySelector<HTMLElement>(`[name="${wrong}"]`)?.focus();
    const refused = await send({ ...values, member: time.member, slot: time.slot, website: String(new FormData(form).get("website") ?? "") });
    if (refused?.slot) {
      clearProblem();
      setTaken(refused.slot);
      setTime(undefined);
      drop(time);
    } else if (refused) setErrors(refused);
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
      <h2 id={`${uid}-h`}>Get coffee with a member</h2>
      <div className="chat-seats" role="group" aria-label="Choose a member">
        {members.map((name, i) => (
          <button
            key={name}
            type="button"
            className="chat-seat"
            style={{ "--i": i } as CSSProperties}
            aria-pressed={member === name}
            aria-disabled={busy}
            onClick={() => {
              if (busy) return;
              setMember(name);
              setTime(undefined);
              setTaken("");
              clearProblem();
            }}
          >
            <span className="chat-name">
              <strong>{name}</strong>
              {roles.get(name)}
            </span>
            <span className="chat-person" aria-hidden="true">
              <img src={teamPhoto(name)} alt="" width="800" height="800" loading="lazy" />
              <Cup />
            </span>
          </button>
        ))}
      </div>
      <div className="chat-table">
        {sent && time ? (
          <div className="chat-done">
            <h3 ref={done} tabIndex={-1}>{firstName(time.member)} has your request.</h3>
            <p>
              {chatDay(time.slot)} at {chatClock(time.slot)}
              {time.place && <><br />{time.place}</>}
            </p>
            <p>The details are in your U&#8288;-&#8288;M email.</p>
          </div>
        ) : member ? (
          <>
            <div className="chat-times" key={member}>
              <h3>When are you free?</h3>
              <p className="chat-taken" role="alert">{taken}</p>
              {!days.length && <p>{firstName(member)} has no other times open.</p>}
              {days.map(({ key, day, place, times: open }) => (
                <div key={key} className="chat-day">
                  <p id={`${uid}-${key}`}>
                    <strong>{day}</strong>
                    {place}
                  </p>
                  <div className="guided-options" role="group" aria-labelledby={`${uid}-${key}`}>
                    {open.map((t) => (
                      <button key={t.slot} type="button" aria-pressed={time === t} aria-disabled={busy} onClick={() => {
                        if (busy) return;
                        setTime(t);
                        setTaken("");
                      }}>
                        {chatClock(t.slot)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {time && (
              <form ref={details} onSubmit={submit} noValidate aria-label="Your details">
                <h3>
                  {chatDay(time.slot)} at {chatClock(time.slot)}
                </h3>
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
          <p className="chat-start">Choose someone to see their open times.</p>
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
