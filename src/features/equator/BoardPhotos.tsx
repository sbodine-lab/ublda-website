import { Link } from "react-router-dom";
import "./boardPhotos.css";

type Photo = { id: string; alt: string; widths: [number, number]; width: number; height: number };

const HOME: Photo[] = [
  { id: "fair", alt: "Four UBLDA board members smiling at the club's table and banner under the trees at an outdoor student fair", widths: [900, 1800], width: 1800, height: 1201 },
  { id: "floor", alt: "Three board members sitting together with their arms around each other", widths: [700, 1100], width: 1100, height: 734 },
  { id: "banner", alt: "Two board members in front of the UBLDA banner, one giving a thumbs up and one holding a laptop", widths: [700, 1100], width: 1100, height: 734 },
];

const TEAM: Photo[] = [
  { id: "kitchen", alt: "Two board members laughing together in a kitchen", widths: [900, 1600], width: 1600, height: 1067 },
  { id: "poster", alt: "A board member drawing on a sheet of navy card", widths: [700, 1100], width: 1100, height: 1375 },
];

function Shot({ photo, sizes }: { photo: Photo; sizes: string }) {
  const src = (w: number) => `/team/moments/${photo.id}-${w}.webp`;
  return (
    <img
      src={src(photo.widths[1])}
      srcSet={photo.widths.map((w) => `${src(w)} ${w}w`).join(", ")}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading="lazy"
      decoding="async"
    />
  );
}

/** Home: the board in their own photos. */
export function BoardPhotos() {
  return (
    <section className="board-photos" aria-labelledby="board-photos-h">
      <div className="club-row">
        <h2 id="board-photos-h">
          The people
          <br />
          <em>behind UBLDA</em>
        </h2>
        <Link to="/team">Meet the team</Link>
      </div>
      <div className="board-shots">
        {HOME.map((photo, i) => (
          <Shot
            key={photo.id}
            photo={photo}
            sizes={i ? "(max-width: 767px) 92vw, 32vw" : "(max-width: 767px) 92vw, 65vw"}
          />
        ))}
      </div>
    </section>
  );
}

/** Team page: more of the board's own photos. */
export function TeamPhotos() {
  return (
    <div className="team-shots">
      {TEAM.map((photo) => (
        <Shot key={photo.id} photo={photo} sizes="(max-width: 767px) 92vw, 45vw" />
      ))}
    </div>
  );
}
