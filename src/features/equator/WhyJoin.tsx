import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./whyJoin.css";

/* Five reasons beside a wall of the club's own photographs. The wall stays whole.
   The photograph that goes with the reason in view grows and its neighbours make
   room. Every file is cut from the full-size original, so a photograph is still
   sharp at its largest. */

const reasons = [
  {
    title: "Join a fun community",
    text: "Get to know students who care about this as much as you do.",
  },
  {
    title: "Make an impact",
    text: "There is plenty left to shape. Help pick our next speaker or bring an idea of your own.",
  },
  {
    title: "Build your resume",
    text: "Work for a real client. Arc Thrift Stores was our first and you could work for the next.",
  },
  {
    title: "Find great opportunities",
    text: "We find new programs every week, from paid internships to startup accelerators.",
  },
  {
    title: "Make work better for all of\u00a0us",
    text: "At our first client, people with and without disabilities work side by side. Work with us to make that normal.",
  },
];
const last = reasons.length - 1;

type Photo = { id: string; reason?: number; widths: number[]; alt: string };
const wall: Photo[][] = [
  [
    { id: "couch", reason: 0, widths: [900, 1600, 2400], alt: "Three UBLDA board members sitting together with their arms around each other" },
    { id: "poster", widths: [900, 1600], alt: "Two board members beside the club’s handmade poster at a student fair" },
    { id: "listen", reason: 3, widths: [900, 1600, 2400], alt: "Students listening to the December panel from the rows of a Ross classroom" },
  ],
  [{ id: "guests", reason: 1, widths: [900, 1600, 2400], alt: "Board members and guest speakers with their arms around each other after the December panel" }],
  [
    { id: "six", reason: 2, widths: [900, 1600, 2400], alt: "Six board members arm in arm after Lloyd Lewis, CEO of Arc Thrift Stores, spoke with us" },
    { id: "store", reason: 4, widths: [900, 1500], alt: "An Arc Thrift Stores employee laughing while hanging bags of toys on the sales floor" },
  ],
];
const file = (id: string, width: number) => `/team/moments/join-${id}-${width}.webp`;

/** The section stays put on large screens. Elsewhere it scrolls normally. */
const isPinned = (section: HTMLElement) => getComputedStyle(section).getPropertyValue("--pinned").trim() === "1";

export function WhyJoin() {
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(0);
  const [near, setNear] = useState(false);

  // All the photographs load as the section comes near.
  useEffect(() => {
    const watch = new IntersectionObserver((entries) => {
      if (!entries.at(-1)!.isIntersecting) return;
      setNear(true);
      watch.disconnect();
    }, { rootMargin: "150% 0px" });
    watch.observe(section.current!);
    return () => watch.disconnect();
  }, []);

  // Which reason the page has reached.
  useEffect(() => {
    const root = section.current!;
    let frame = 0;
    const read = () => {
      frame = 0;
      const { top, height } = root.getBoundingClientRect();
      if (top > innerHeight || top + height < 0) return;
      const photos = view.current!.getBoundingClientRect();
      if (photos.width > innerWidth * 0.9) {
        // On phones, the last reason that has come up toward the photographs.
        const line = photos.bottom + innerHeight * 0.26;
        const passed = [...list.current!.children].filter((row) => row.getBoundingClientRect().top < line).length;
        setOn(Math.max(0, passed - 1));
        return;
      }
      const through = isPinned(root) ? -top / (height - innerHeight) : (innerHeight / 2 - top) / height;
      setOn(Math.min(last, Math.max(0, Math.floor(through * reasons.length))));
    };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    read();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, []);

  // The marker on the rail sits beside the reason in view.
  useLayoutEffect(() => {
    const place = () => {
      const row = list.current!.children[on] as HTMLElement;
      list.current!.style.setProperty("--at", `${row.offsetTop}px`);
      list.current!.style.setProperty("--tall", `${row.offsetHeight}px`);
    };
    const watch = new ResizeObserver(place);
    watch.observe(list.current!);
    place();
    return () => watch.disconnect();
  }, [on]);

  const go = (i: number) => {
    const root = section.current!;
    const { top, height } = root.getBoundingClientRect();
    if (isPinned(root)) scrollBy({ top: top + ((i + 0.5) / reasons.length) * (height - innerHeight) });
    else setOn(i);
  };

  return (
    <section className="why-join" id="why-join" aria-labelledby="why-join-title" ref={section}>
      <div className="why-stage">
        <div className="why-head">
          <h2 id="why-join-title">Why join UBLDA?</h2>
          <p>Ross BBAs had no club for disability in business until us.</p>
        </div>
        <div className="why-wall" ref={view}>
          {wall.map((row, r) => (
            <div key={r} className={row.some(({ reason }) => reason === on) ? "is-on" : undefined}>
              {row.map(({ id, reason, widths, alt }) => (
                <img
                  key={id}
                  className={reason === on ? `why-${id} is-on` : `why-${id}`}
                  src={file(id, 900)}
                  srcSet={widths.map((width) => `${file(id, width)} ${width}w`).join(", ")}
                  sizes={id === "guests" ? "(max-width:900px) 100vw, 61vw" : "(max-width:900px) 75vw, 50vw"}
                  alt={alt}
                  loading={near ? "eager" : "lazy"}
                  decoding="async"
                />
              ))}
            </div>
          ))}
        </div>
        <ol className="why-reasons" ref={list}>
          {reasons.map(({ title, text }, i) => (
            <li key={title} className={i === on ? "is-on" : undefined}>
              <h3>
                <button type="button" aria-current={i === on} onClick={() => go(i)}>{title}</button>
              </h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="why-act">
          <Link className="club-btn" to="/join">Join UBLDA</Link>
        </div>
      </div>
    </section>
  );
}
