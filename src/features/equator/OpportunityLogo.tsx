import type { Opportunity } from "./opportunityList";

/**
 * Wide wordmarks and square badges get the same area rather than the same
 * width, so none of them shouts. `box` is the shape of the space around the
 * logo; without one the logo is sized in pixels. A listing with no logo shows
 * its name in type.
 */
export function Logo({ o, box, eager = false }: { o: Opportunity; box: number; eager?: boolean }) {
  if (!o.logo) return <span className="opps-logo is-text"><span className="opps-mark">{o.mark ?? o.org ?? o.name}</span></span>;
  const ratio = o.logoRatio ?? 3;
  const width = box ? `${Math.min(box > 2 ? 78 : 70, 100 * Math.sqrt((0.14 * ratio) / box)).toFixed(1)}%` : `${Math.round(Math.min(168, Math.sqrt(2500 * ratio)))}px`;
  return (
    <span className={o.logoDark ? "opps-logo is-dark" : "opps-logo"}>
      <img src={o.logo} alt="" style={{ width, aspectRatio: ratio }} loading={eager ? "eager" : "lazy"} decoding="async" />
    </span>
  );
}

/** The logo on a tile, or as a small chip on the write-up. */
export function Mark({ o, chip = false }: { o: Opportunity; chip?: boolean }) {
  const base = chip ? "opps-chip" : "opps-tile";
  return (
    <span className={o.logoDark ? `${base} is-dark` : base}>
      {o.logo ? (
        <Logo o={o} box={chip ? 0 : 4 / 3} eager={chip} />
      ) : (
        <span className="opps-mark">{o.mark ?? o.org ?? o.name}</span>
      )}
    </span>
  );
}
