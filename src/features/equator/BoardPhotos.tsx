import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { orderSeen } from "../../lib/firstLook";
import { mixed } from "../../lib/mixed";
import "./boardPhotos.css";

type Photo = { id: string; alt: string; widths: [number, number]; width: number; height: number };

const PHOTOS: Photo[] = [
  { id: "fair", alt: "Four UBLDA board members smiling at the club’s table and banner under the trees at an outdoor student fair", widths: [900, 1800], width: 1800, height: 1201 },
  { id: "selfie", alt: "Two board members smiling close together in a selfie, one holding up two fingers", widths: [700, 1400], width: 1400, height: 1167 },
  { id: "floor", alt: "Three board members sitting together with their arms around each other", widths: [700, 1100], width: 1100, height: 734 },
  { id: "smiles", alt: "Five board members and a guest speaker smiling with their arms around each other after a panel", widths: [700, 1400], width: 1400, height: 1000 },
  { id: "kitchen", alt: "Two board members laughing together in a kitchen", widths: [900, 1600], width: 1600, height: 1067 },
  { id: "wolverine", alt: "Three board members with their arms around each other below a stuffed wolverine in a glass case", widths: [700, 1400], width: 1400, height: 1012 },
  { id: "banner", alt: "Two board members in front of the UBLDA banner, one giving a thumbs up and one holding a laptop", widths: [700, 1100], width: 1100, height: 734 },
  { id: "duo", alt: "Two board members standing side by side in front of a lecture hall screen", widths: [700, 1400], width: 1400, height: 1013 },
  { id: "laugh", alt: "A board member in a baseball cap laughing on a couch", widths: [700, 1395], width: 1395, height: 1140 },
  { id: "hosts", alt: "Two board members listening among the panelists in a Ross classroom", widths: [700, 1400], width: 1400, height: 700 },
];

function Shot({ photo, sizes, lazy = true }: { photo: Photo; sizes: string; lazy?: boolean }) {
  const src = (w: number) => `/team/moments/${photo.id}-${w}.webp`;
  return (
    <img
      src={src(photo.widths[1])}
      srcSet={photo.widths.map((w) => `${src(w)} ${w}w`).join(", ")}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
    />
  );
}

/** Home: the board in their own photos, in a new order every visit. Each slot has
    its place in boardPhotos.css and scrollScenes.ts moves the photos into it. */
export function BoardPhotos() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photos] = useState(() => orderSeen(mixed(PHOTOS), ".board-shots", ({ id }) => `/moments/${id}-`));
  const [open, setOpen] = useState<number | null>(null);
  const step = (by: number) =>
    setOpen((i) => (i === null ? i : (i + by + photos.length) % photos.length));
  return (
    <section className="board-photos" aria-labelledby="board-photos-h">
      <div className="board-stage">
        <div className="board-title">
          <h2 id="board-photos-h">
            The people{" "}
            <br />
            <em>behind UBLDA</em>
          </h2>
          <Link to="/team">Meet the team</Link>
        </div>
        <ul className="board-shots">
          {photos.map((photo, i) => (
            <li key={photo.id} className={`slot-${i} shot-${photo.id}`}>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  // The controls have to exist before the dialog opens, so focus lands on them.
                  flushSync(() => setOpen(i));
                  dialog.current?.showModal();
                }}
              >
                <Shot photo={photo} sizes="(max-width: 767px) 48vw, 28vw" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <dialog
        ref={dialog}
        className="board-viewer"
        aria-label="Board photos"
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        {open !== null && (
          <>
            <div aria-live="polite">
              <Shot key={open} photo={photos[open]} sizes="92vw" lazy={false} />
            </div>
            <div className="board-controls">
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)}>
                <ChevronLeft aria-hidden="true" />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => step(1)}>
                <ChevronRight aria-hidden="true" />
              </button>
              <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
                <X aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
