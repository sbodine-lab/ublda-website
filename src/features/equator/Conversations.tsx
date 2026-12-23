import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useNavigationType } from "react-router-dom";
import { guests } from "./guests";

/** The speaker on top, for readers who open a profile and come Back. */
let onTop = 0;
export function Conversations() {
  const back = useNavigationType() === "POP";
  const [index, setIndex] = useState(() => (back ? onTop : 0));
  const [moved, setMoved] = useState(false);
  useEffect(() => { onTop = index; }, [index]);
  const go = (to: number) => {
    setMoved(true);
    setIndex(Math.max(0, Math.min(guests.length - 1, to)));
  };
  const touch = useRef({ x: 0, y: 0 });
  return (
    <section
      className="club-talks"
      id="our-work"
      aria-labelledby="talks-title"
      aria-roledescription="carousel"
    >
      <div className="club-row">
        <div>
          <h2 id="talks-title">
            Who we heard from{" "}
            <br />
            <em>in 2026</em>
          </h2>
        </div>
        <Link to="/speakers">Meet our speakers</Link>
      </div>
      <div
        className="club-deck"
        onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
        onTouchEnd={(e) => {
          const across = touch.current.x - e.changedTouches[0].clientX;
          const down = touch.current.y - e.changedTouches[0].clientY;
          // A scroll that drifts sideways is not a swipe.
          if (Math.abs(across) > 45 && Math.abs(across) > Math.abs(down) * 1.5)
            go(index + Math.sign(across));
        }}
      >
        <div
          className="club-track"
          style={{ "--slide": index } as CSSProperties}
        >
          {guests.map((_, i) => {
            const [name, img, role, story] = guests[i];
            return (
              <article key={name} aria-hidden={i !== index} onClick={i !== index ? () => go(i) : undefined}>
                <div>
                  <div className="portrait-frame">
                    <img
                      loading="lazy"
                      decoding="async"
                      src={"/guests/" + img + "-900.webp"}
                      alt=""
                    />
                  </div>
                  <h3>{i === index ? <Link className="card-link" to={"/speakers/" + img}>{name}</Link> : name}</h3>
                  <p>{role}</p>
                </div>
                <p>{story}</p>
              </article>
            );
          })}
        </div>
      </div>
      <p className="sr-only" role="status">
        {moved && `${guests[index][0]}, ${index + 1} of ${guests.length}`}
      </p>
      <div className="club-controls">
        <button
          aria-label="Previous speaker"
          aria-disabled={!index}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft />
        </button>
        <button
          aria-label="Next speaker"
          aria-disabled={index === guests.length - 1}
          onClick={() => go(index + 1)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
