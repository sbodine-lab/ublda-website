import type { Recap } from "./recaps";
import "./eveningPhoto.css";

/* The group photo that ends a recap. On a wide screen scenes/evening.ts opens
   it from the guests in the middle to everyone. */
export function EveningPhoto({ id, alt, widths, width, height }: NonNullable<Recap["evening"]>) {
  const src = (w: number) => `/events/night/${id}-${w}.webp`;
  return (
    <figure className="evening">
      <div className="evening-frame">
        <img
          src={src(widths.at(-1)!)} srcSet={widths.map((w) => `${src(w)} ${w}w`).join(", ")} sizes="100vw"
          width={width} height={height} alt={alt} loading="lazy" decoding="async"
        />
      </div>
    </figure>
  );
}
