// Rain, snow and fog over a picture of Ross that can't draw its own: one that is
// still on its way, on a device without a graphics card or on one that couldn't
// keep up. It looks like glsl/falling.ts, but each sheet of drops or flakes is
// painted once, on a tile, and the tiles then slide past. That takes any device
// a millisecond or two.
import type { Light } from "./light";

type Color = [number, number, number];
type Sheet = {
  tile: CanvasPattern;
  /** The size of the tile. */
  w: number;
  h: number;
  /** Pixels a second, down and with the wind. */
  down: number;
  along: number;
  /** How far it sways, in pixels, and when. */
  sway: number;
  phase: number;
};

const FRAME = 1000 / 30;
const MOST_PIXELS = 1_600_000;
/** How many metres away each sheet hangs, as in glsl/falling.ts. A picture is as many metres high, over 1.6. */
const RAIN_AT = [26, 15, 8.5];
const SNOW_AT = [25, 15, 8.8, 4.8, 2.4];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** glsl/tone.ts for one color, as CSS wants it. */
function shown(light: Color, day: number, alpha: number) {
  const film = (x: number) => (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  const c = light.map((x) => x * 1.1);
  const most = Math.max(...c, 1e-4);
  const [r, g, b] = c.map((x) => {
    const y = Math.min(1, mix(film(x), (x * film(most)) / most, 0.45) ** (1 / 2.2));
    return Math.round(255 * mix(y, y * y * (3 - 2 * y), 0.26 * day));
  });
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}
/** The colors of drops, flakes and fog under this light. */
function colors({ horizon, bright, shade, day }: Light) {
  const each = (make: (i: number) => number) => [make(0), make(1), make(2)] as Color;
  const white = shade[0] * 0.3 + shade[1] * 0.5 + shade[2] * 0.2;
  return {
    rain: shown(each((i) => mix(horizon[i], bright[i], 0.55) * mix(1.15, 0.95, day) + 0.012), day, mix(0.62, 0.5, day)),
    snow: shown(each((i) => mix(shade[i], white, mix(0.85, 0.55, day)) * 1.75 + 0.03 * (1 - day)), day, 0.92),
    fog: (alpha: number) => shown(horizon, day, alpha),
  };
}

function tile(on: CanvasRenderingContext2D, w: number, h: number, paint: (to: CanvasRenderingContext2D) => void) {
  const plate = document.createElement("canvas");
  plate.width = Math.max(1, Math.round(w));
  plate.height = Math.max(1, Math.round(h));
  paint(plate.getContext("2d")!);
  return on.createPattern(plate, "repeat")!;
}

/** One sheet of rain. `metre` is how many pixels a metre takes there. */
function rainSheet(on: CanvasRenderingContext2D, i: number, metre: number, { rain }: Light, color: string): Sheet {
  const lane = 0.36 - 0.06 * i, gap = 2.9 - 0.3 * i;
  const across = Math.max(8, Math.ceil(620 / (lane * metre))), rows = Math.max(2, Math.ceil(700 / (gap * metre)));
  const [w, h] = [Math.round(across * lane * metre), Math.round(rows * gap * metre)];
  const some = (0.22 + 0.74 * rain) * Math.min(rain * 7, 1) * 0.85;
  const pattern = tile(on, w, h, (to) => {
    for (let column = 0; column < across; column++) {
      const start = Math.random();
      for (let row = 0; row < rows; row++) {
        if (Math.random() > some) continue;
        const size = mix(0.55, 1, Math.random() ** 2), tall = (0.2 + 0.22 * size) * metre;
        const x = (column + 0.5 + 0.8 * (Math.random() - 0.5)) * lane * metre;
        const y = (((row + start + Math.random() * 0.8) * gap * metre) % h) - tall;
        const wide = 0.0068 * size * metre;
        // Thinner than a pixel, it is fainter instead.
        to.globalAlpha = Math.min(1, 0.45 + 0.55 * wide);
        to.lineWidth = Math.max(1, wide);
        for (const top of [y, y + h]) {
          const fade = to.createLinearGradient(0, top, 0, top + tall);
          fade.addColorStop(0, color.replace(/[\d.]+\)$/, "0)"));
          fade.addColorStop(0.6, color);
          fade.addColorStop(0.8, color);
          fade.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
          to.strokeStyle = fade;
          to.beginPath();
          to.moveTo(x, top);
          to.lineTo(x, top + tall);
          to.stroke();
        }
      }
    }
  });
  return { tile: pattern, w, h, down: (6 + 0.3 * i) * metre, along: 0, sway: 0, phase: i * 0.8 };
}

/** One sheet of snow, the same way. */
function snowSheet(on: CanvasRenderingContext2D, i: number, metre: number, { snow, wind }: Light, color: string): Sheet {
  const cell = [0.24, 0.19, 0.16, 0.15, 0.18][i];
  const size = Math.round(Math.max(420, 2.4 * metre));
  const count = Math.round((size / (cell * metre)) ** 2 * (0.12 + 0.8 * snow) * Math.min(snow * 7, 1) * (i > 3 ? 0.72 : 1));
  const blur = [0.0016, 0.0016, 0.0016, 0.003, 0.0065][i] * metre;
  const pattern = tile(on, size, size, (to) => {
    to.fillStyle = color;
    for (let n = 0; n < count; n++) {
      const real = mix(0.0032, 0.0125, Math.random() ** 3) * metre, round = Math.max(0.55, real + blur * 0.6);
      const [x, y] = [Math.random() * size, Math.random() * size];
      to.globalAlpha = Math.min(1, (1.6 * real * real) / (real * real + blur * blur + 0.12)) * (0.6 + 0.4 * Math.random());
      const flat = mix(0.6, 1, Math.random()), turn = Math.random() * 3;
      // One that reaches over an edge comes back in on the other side.
      for (const dx of x < round ? [0, size] : x > size - round ? [0, -size] : [0])
        for (const dy of y < round ? [0, size] : y > size - round ? [0, -size] : [0]) {
          to.beginPath();
          to.ellipse(x + dx, y + dy, round, round * flat, turn, 0, 7);
          to.fill();
        }
    }
  });
  return { tile: pattern, w: size, h: size, down: (0.94 + 0.09 * i) * metre, along: (0.25 + 4.8 * wind) * metre, sway: 0.12 * metre, phase: i * 2.1 };
}

export type Fall = {
  light: Light;
  /** Motion is paused or turned down: one picture of it, which stays. */
  held: boolean;
};

/** Lets rain, snow and fog fall in the canvas while the drawing beside it shows
    none. `drawing` says so itself: data-live once it covers the still, and
    data-dry when it leaves rain and snow to this one. */
export function falls(el: HTMLCanvasElement, drawing: HTMLCanvasElement, read: () => Fall | undefined) {
  const on = el.getContext("2d");
  if (!on) return { wake() {}, stop() {} };
  const glass = el.parentElement!.querySelector<HTMLElement>(".film-glass");
  let sheets: Sheet[] = [];
  let made = ""; // What the sheets were made for.
  let request = 0;
  let rest = 0;
  let visible = false;
  let last = 0;
  let clock = 40;
  let scale = 1;
  let paced = 1; // Fewer pixels where even this is slow.
  let slow = 0;

  const covered = () => "live" in drawing.dataset && !("dry" in drawing.dataset);
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = el;
    scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(MOST_PIXELS / (w * h || 1))) * paced;
    const [wide, tall] = [Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale))];
    if (el.width === wide && el.height === tall) return;
    [el.width, el.height] = [wide, tall];
    made = "";
  };
  const make = (light: Light) => {
    const wanted = [light.rain, light.snow, light.wind, light.day, light.fog].map((x) => x.toFixed(1)).join() + el.height;
    if (wanted === made) return;
    made = wanted;
    // The picture behind it is as tall as the drawing, of which this may be a part.
    const tall = drawing.clientHeight * scale;
    const { rain, snow } = colors(light);
    sheets = [
      ...(light.rain > 0.02 ? RAIN_AT.map((far, i) => rainSheet(on, i, (tall * 1.6) / far, light, rain)) : []),
      ...(light.snow > 0.02 ? SNOW_AT.map((far, i) => snowSheet(on, i, (tall * 1.6) / far, light, snow)) : []),
    ];
  };
  const paint = (light: Light) => {
    const { width: w, height: h } = el;
    on.setTransform(1, 0, 0, 1, 0, 0);
    on.clearRect(0, 0, w, h);
    // A drawing without rain and snow still has its own fog.
    if (light.fog > 0.02 && !("live" in drawing.dataset)) {
      const { fog } = colors(light), haze = on.createLinearGradient(0, 0, 0, h);
      haze.addColorStop(0, fog(0.25 * light.fog));
      haze.addColorStop(1, fog(0.6 * light.fog));
      on.fillStyle = haze;
      on.fillRect(0, 0, w, h);
    }
    for (const { tile: it, w: wide, h: tall, down, along, sway, phase } of sheets) {
      // Gusts lean the rain over a little.
      const lean = along ? 0 : 0.02 + 0.17 * light.wind + 0.03 * (1 + light.wind) * Math.sin(clock * 0.23 + phase);
      const x = (along * clock + sway * Math.sin(clock * 0.9 + phase)) % wide, y = (down * clock) % tall;
      it.setTransform(new DOMMatrix([1, 0, lean, 1, x + lean * y, y]));
      on.fillStyle = it;
      on.fillRect(0, 0, w, h);
    }
  };
  const draw = (now: number) => {
    // Someone has just left the page. Without a size there would be no end of flakes.
    if (!drawing.clientHeight) return;
    const fall = read();
    const { light, held } = fall ?? {};
    if (!light || !(light.rain + light.snow + light.fog > 0.02)) return void delete el.dataset.live;
    if (!held) request = requestAnimationFrame(draw);
    const passed = now - last;
    // Behind closed glass nobody can tell that it has stopped.
    if (last && (passed < FRAME - 4 || glass?.style.getPropertyValue("--wipe") === "100%")) return;
    // Thirty frames a second are the aim. A device far below that gets fewer pixels.
    slow = last && passed > 90 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 10 && paced > 0.5) {
      paced *= 0.7;
      slow = 0;
      resize();
    }
    if (last) clock += Math.min(passed, 100) / 1000;
    last = now;
    make(light);
    paint(light);
    el.dataset.live = "";
  };
  const leave = () => {
    rest = 0;
    cancelAnimationFrame(request);
    delete el.dataset.live;
    sheets = [];
    el.width = el.height = 1;
    made = "";
  };
  const wake = () => {
    const over = covered();
    // The drawing has its own rain now. This one goes on until it is out of sight.
    if (over && "live" in el.dataset) rest ||= window.setTimeout(leave, 1000);
    if (!over) {
      clearTimeout(rest);
      rest = 0;
    }
    cancelAnimationFrame(request);
    last = 0;
    if (!visible || document.hidden || (over && !rest)) return;
    if (!over) resize();
    request = requestAnimationFrame(draw);
  };
  const size = new ResizeObserver(wake);
  const sight = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    wake();
  });
  // The drawing says that it is live again with every frame.
  let was = covered();
  const change = new MutationObserver(() => {
    if (was !== (was = covered())) wake();
  });
  size.observe(el);
  sight.observe(el);
  change.observe(drawing, { attributeFilter: ["data-live", "data-dry"] });
  document.addEventListener("visibilitychange", wake);
  return {
    wake,
    stop() {
      cancelAnimationFrame(request);
      clearTimeout(rest);
      size.disconnect();
      sight.disconnect();
      change.disconnect();
      document.removeEventListener("visibilitychange", wake);
    },
  };
}
