import * as THREE from "three";
import { group, person, rider, rod, size, turn, C, type Frame } from "./kit";

/** Four people at a round table. The object in the middle changes with each choice. */
export function table(things: THREE.Group[], { top, foot, people }: { top: string; foot: string; people: string[] }) {
  const holders = things.map((thing) => group([0, 1.5, 0.2], thing));
  const [a, b, c, d] = people;
  return {
    parts: [
      group([0, 0, 0], rod(2.75, 2.75, 0.2, top, [0, 1.3, 0], 64), rod(0.3, 0.42, 1.3, foot), rod(1.3, 1.4, 0.12, foot, [0, 0, 0], 48), ...holders),
      group([-4, 0, 0.8], turn(size(rider(a, C.sand, foot), 1.75), 0.1)),
      group([-2.5, 0, -2.9], person(b, C.sand, 2.15)), group([2.5, 0, -2.9], person(c, C.sand, 2.05)),
      group([4, 0, 0.6], person(d, C.sand, 2)),
    ],
    change({ on }: Frame) {
      holders.forEach((h, i) => {
        const t = on(i);
        h.visible = t > 0.02;
        h.scale.setScalar(Math.max(t, 0.0001));
        h.position.y = 1.5 + Math.sin(t * Math.PI) * 0.9;
        h.rotation.y = (1 - t) * 2.4;
      });
    },
  };
}
