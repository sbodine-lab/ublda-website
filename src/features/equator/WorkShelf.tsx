import { Fragment, type CSSProperties } from "react";
import type { Piece, Show } from "./speakerProfiles";

export type Shown = Piece & { show: Show };

const ratio = (s: Show) => (s.form === "paper" ? 0.74 : s.width / s.height);
/** How much of the shelf something takes, as a share of its height. */
const room = (s: Show) => ratio(s) * s.tall * (s.form === "audio" ? 1.2 : 1);

/** Someone's books, films, papers and podcasts standing on a shelf in 3D, with
    their real covers. Each is a link and turns to face whoever points at it.
    A phone gets one shelf for each row, a wide window joins them into one. */
export function WorkShelf({ items }: { items: Shown[] }) {
  const each = items.every((i) => i.show.form === "book") ? 3 : 2;
  const rows = Array.from({ length: Math.ceil(items.length / each) }, (_, i) => items.slice(i * each, i * each + each));
  const total = (list: Shown[]) => list.reduce((sum, { show }) => sum + room(show), 0);
  return (
    <div className="shelf-frame"><div className="shelf" style={{ "--all": total(items), "--count": items.length } as CSSProperties}>
      {rows.map((row) => (
        <ul key={row[0].title} style={{ "--sum": total(row), "--n": row.length } as CSSProperties}>
          {row.map(({ kind, title, url, show }) => (
            <li key={title} data-form={show.form} style={{ "--ratio": ratio(show), "--room": room(show), "--tall": show.tall, "--thick": show.thick, "--side": show.side } as CSSProperties}>
              <a href={url}>
                <span className="shelf-slot" aria-hidden="true">
                  <span className="thing">
                    {show.form === "audio" && <i className="thing-disc" />}
                    <i className="thing-side" /><i className="thing-far" /><i className="thing-top" />
                    <span className="thing-front">
                      {show.form === "paper"
                        ? <Fragment><small className="thing-by">{show.from}</small><b>{title}</b><small className="thing-by">{show.by}</small><i /></Fragment>
                        : <img src={`/work/${show.image}.webp`} alt="" width={show.width} height={show.height} loading="lazy" decoding="async" />}
                    </span>
                    {show.form === "film" && <i className="thing-feet" />}
                  </span>
                  <i className="thing-shadow" />
                </span>
                <span className="shelf-name"><strong>{title}</strong><small>{kind}</small></span>
              </a>
            </li>
          ))}
        </ul>
      ))}
    </div></div>
  );
}
