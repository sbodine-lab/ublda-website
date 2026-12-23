import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./whyJoin.css";

/* After Traced's opening: one photograph, half of it behind frosted glass. The
   five reasons stand on the glass, all of them readable at once, and the
   photograph changes to the one the reader has scrolled to. */

const reasons = [
  {
    title: "Join a fun community",
    text: "Get to know students who care about this as much as you do.",
    photo: "table",
    alt: "Three UBLDA board members smiling beside the club’s poster at an outdoor student fair",
  },
  {
    title: "Make an impact",
    text: "There is plenty left to shape. Help pick our next speaker or bring an idea of your own.",
    photo: "lead",
    alt: "An UBLDA board member standing to speak with guests in a Ross classroom",
  },
  {
    title: "Build your resume",
    text: "Work for a real client. Arc Thrift Stores was our first and you could work for the next.",
    photo: "client",
    alt: "UBLDA members after Lloyd Lewis, CEO of Arc Thrift Stores, spoke with us",
  },
  {
    title: "Find great opportunities",
    text: "We find new programs every week, from paid internships to startup accelerators.",
    photo: "path",
    alt: "A student with a backpack walking across the Diag under red and orange trees",
  },
  {
    title: "Make work better for all of\u00a0us",
    text: "At our first client, people with and without disabilities work side by side. Work with us to make that normal.",
    photo: "store",
    alt: "An Arc Thrift Stores employee smiling on the sales floor",
  },
];
const file = (photo: string, size: string) => `/team/moments/why-${photo}-${size}.webp`;
const last = reasons.length - 1;

/** The section stays put on large screens. Elsewhere it scrolls normally. */
const isPinned = (section: HTMLElement) => getComputedStyle(section).getPropertyValue("--pinned").trim() === "1";

export function WhyJoin() {
  const section = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState(0);
  const [near, setNear] = useState(false);

  // All the photographs load as the section comes near. Left to itself, the
  // browser waits until each one shows.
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
      const photo = view.current!.getBoundingClientRect();
      if (photo.width > innerWidth / 2 + 1) {
        // On phones, the last reason that has come up toward the photograph.
        const line = photo.bottom + innerHeight * 0.26;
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
        <div className="why-glass" aria-hidden="true">
          {reasons.map(({ photo }, i) => (
            <img key={photo} className={i === on ? "is-on" : undefined} src={file(photo, "glass")} alt="" width={96} height={72} loading={near ? "eager" : "lazy"} decoding="async" />
          ))}
        </div>
        <div className="why-head">
          <h2 id="why-join-title">Why join UBLDA?</h2>
          <p>Ross BBAs had no club for disability in business until us.</p>
        </div>
        <div className="why-view" ref={view}>
          {reasons.map(({ photo, alt }, i) => (
            <img
              key={photo}
              className={i <= on ? "is-up" : undefined}
              src={file(photo, "large")}
              srcSet={`${file(photo, "720")} 720w, ${file(photo, "large")} 1200w`}
              sizes="(max-width:900px) 100vw, 56vw"
              alt={alt}
              aria-hidden={i !== on}
              width={1200}
              height={1200}
              loading={near ? "eager" : "lazy"}
              decoding="async"
            />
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
