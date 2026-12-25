import type { CSSProperties } from "react";
import type { Recap } from "./recaps";
import "./eveningPhotos.css";

/* Real photos to end a recap. On a wide screen scenes/evening.ts zooms through
   the wall until the first photo fills the frame. Elsewhere it stays a grid. */
export function EveningPhotos({ photos }: { photos: NonNullable<Recap["evening"]> }) {
  return (
    <section className="evening" aria-label="Photos from the evening">
      <ul className="evening-wall">
        {photos.map(({ id, alt, widths, width, height }, i) => {
          const src = (w: number) => `/events/night/${id}-${w}.webp`;
          return (
            <li key={id} className={`evening-${id}`} style={{ "--r": width / height } as CSSProperties}>
              <img
                src={src(widths.at(-1)!)} srcSet={widths.map((w) => `${src(w)} ${w}w`).join(", ")}
                sizes={i ? `(max-width:767px) ${width / height > 2 ? 90 : 55}vw, 48vw` : "calc(100vw - 48px)"}
                width={width} height={height} alt={alt} loading="lazy" decoding="async"
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
