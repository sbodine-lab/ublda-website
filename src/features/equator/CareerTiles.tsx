import "./careerTiles.css";

/* What you take to an interview, a first day or a conference. Product photos
   with the background cut away, set in the same blocks as the speakers tile. */
const things = [
  ["chair", 548, 900],
  ["briefcase", 900, 628],
  ["headphones", 642, 900],
  ["suitcase", 484, 900],
] as const;

export function CareerTiles() {
  return (
    <span className="work-photo career-tiles" role="img" aria-label="An office chair, a briefcase, headphones and a suitcase">
      {things.map(([id, width, height]) => (
        <span key={id} className={"thing-" + id}>
          <img src={`/careers/${id}.webp`} alt="" width={width} height={height} loading="lazy" decoding="async" />
        </span>
      ))}
    </span>
  );
}
