// The mist that rain and snow leave on the glass. A mouse moved over it wipes a
// trail, which slowly mists over again.
import { ROOM } from "./endView";

const [WIDTH, HEIGHT] = [330, 200];
/** Seconds a trail stays clear, and until it is gone. */
const [CLEAR, GONE] = [2.5, 9];

export function mist() {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [WIDTH, HEIGHT];
  const pen = canvas.getContext("2d")!;
  let trail: { x: number; y: number; at: number }[] = [];
  let blank = true;
  return {
    canvas,
    /** A point of the room's picture that the mouse is over, in seconds. */
    wipe(x: number, y: number, at: number) {
      const point = { x: ((x - ROOM[0]) / (ROOM[1] - ROOM[0])) * WIDTH, y: ((ROOM[3] - y) / (ROOM[3] - ROOM[2])) * HEIGHT, at };
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 1.5) trail.push(point);
    },
    /** Draws the trail as it is now. False when there is nothing new to see. */
    draw(now: number) {
      trail = trail.filter(({ at }) => now - at < GONE).slice(-240);
      if (!trail.length && blank) return false;
      blank = !trail.length;
      pen.globalCompositeOperation = "source-over";
      pen.fillStyle = "#000";
      pen.fillRect(0, 0, WIDTH, HEIGHT);
      pen.globalCompositeOperation = "lighten";
      pen.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const [a, b] = [trail[i - 1], trail[i]];
        if (b.at - a.at > 0.25) continue; // The mouse was elsewhere in between.
        const left = 1 - Math.max(0, now - b.at - CLEAR) / (GONE - CLEAR);
        pen.strokeStyle = `rgb(${Math.round(255 * left)} 0 0)`;
        pen.lineWidth = 3 + 3.5 * left;
        pen.beginPath();
        pen.moveTo(a.x, a.y);
        pen.lineTo(b.x, b.y);
        pen.stroke();
      }
      return true;
    },
    get blank() {
      return blank;
    },
  };
}
