import type { CardGradient } from "./cardGradient";
import type { Look } from "./cardLooks";

/* The picture a new member saves. The card sits on the mint of the page with room around it,
   upright at 4:5, the tallest shape LinkedIn and Instagram show whole. */
const WIDTH = 1440, HEIGHT = 1800;
// The card in the measures of memberCard.css.
const CARD = { width: 312, height: 452, pad: 24, round: 26 };
const NAVY = "#0a3658", GROUND = "#dcefeb";

type Card = { name: string; studies: string; since: string; long: boolean; look: Look; gradient: CardGradient | null };

const load = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

/** Two lines at most, broken between words or after a hyphen, as on the page.
    A word too long for a line of its own breaks where the line is full. */
export function lines(pen: Pick<CanvasRenderingContext2D, "measureText">, words: string, room: number) {
  const fits = (text: string) => pen.measureText(text).width <= room;
  const out = [""];
  for (const word of words.replace(/\s+/g, " ").match(/\s*[^\s-]+-*|\s*-+/g) ?? []) {
    const longer = (out[out.length - 1] + word).trimStart();
    if (fits(longer)) {
      out[out.length - 1] = longer;
      continue;
    }
    if (out[out.length - 1]) out.push("");
    for (const letter of whole(word.trimStart())) {
      if (out[out.length - 1] && !fits(out[out.length - 1] + letter)) out.push("");
      out[out.length - 1] += letter;
    }
  }
  if (out.length < 3) return out;
  const last = whole(out[1]);
  while (last.length && !fits(last.join("").trimEnd() + "…")) last.pop();
  return [out[0], last.join("").trimEnd() + "…"];
}
/** Letters with their accents and emoji in one piece. */
const whole = (text: string) => ("Segmenter" in Intl ? [...new Intl.Segmenter().segment(text)].map((it) => it.segment) : [...text]);

export async function cardPicture({ name, studies, since, long, look, gradient }: Card): Promise<File> {
  const sheet = document.createElement("canvas");
  sheet.width = WIDTH;
  sheet.height = HEIGHT;
  const pen = sheet.getContext("2d")!;
  const scale = 1280 / CARD.height;
  const left = (WIDTH - CARD.width * scale) / 2, top = (HEIGHT - 1280) / 2 - 36;
  const { width, height, pad, round } = CARD;

  const size = long ? 28 : 38;
  const [logo] = await Promise.all([load("/logo-symbol.svg"), ...[`400 ${size}px ClubSerif`, "700 16px ClubSans", "400 16px ClubSans"].map((font) => document.fonts.load(font, name + studies))]);
  const sans = "400 16px ClubSans, Arial, sans-serif", serif = `400 ${size}px ClubSerif, Georgia, serif`;
  const space = (px: number) => {
    if ("letterSpacing" in pen) pen.letterSpacing = `${px}px`;
  };
  pen.font = sans;
  const about = lines(pen, studies, width - pad * 2);
  pen.font = serif;
  space(-0.03 * size);
  const rows = lines(pen, name, width - pad * 2);
  space(0);

  pen.fillStyle = GROUND;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.setTransform(scale, 0, 0, scale, left, top);
  pen.beginPath();
  pen.roundRect(0, 0, width, height, round);
  pen.shadowColor = "#06213c59";
  pen.shadowBlur = 90;
  pen.shadowOffsetY = 40;
  pen.fillStyle = "#fff";
  pen.fill();
  pen.shadowColor = "transparent";
  pen.save();
  pen.clip();
  if (gradient) pen.drawImage(gradient.picture((pad + rows.length * size * 1.08 + about.length * 21 + 35) / height), 0, 0, width, height);
  else {
    const glow = pen.createRadialGradient(width, 0, 0, width, 0, Math.hypot(width, height));
    [0.05, 0.14, 0.24, 0.31, 0.37].forEach((stop, i) => glow.addColorStop(stop, look.colors[4 - i]));
    glow.addColorStop(0.46, `${look.colors[0]}00`);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, width, height);
  }
  pen.restore();

  pen.drawImage(logo, 256, 236, 498, 500, pad - 5, pad - 7, 37, 37);
  pen.fillStyle = NAVY;
  pen.font = "700 16px ClubSans, Arial, sans-serif";
  pen.fillText("UBLDA", pad + 36, pad + 17);
  pen.font = sans;
  pen.fillText(since, pad, height - pad - 5);
  about.forEach((row, i) => pen.fillText(row, pad, height - pad - 30 - (about.length - 1 - i) * 21));
  pen.font = serif;
  space(-0.03 * size);
  rows.forEach((row, i) => pen.fillText(row, pad, height - pad - 45 - about.length * 21 - (rows.length - 1 - i) * size * 1.08));

  pen.setTransform(1, 0, 0, 1, 0, 0);
  space(0);
  pen.fillStyle = NAVY;
  pen.textAlign = "center";
  pen.font = "400 36px ClubSans, Arial, sans-serif";
  pen.fillText("Undergraduate Business Leaders for Diverse Abilities", WIDTH / 2, HEIGHT - 104);

  const blob = await new Promise<Blob | null>((done) => sheet.toBlob(done, "image/jpeg", 0.94));
  if (!blob) throw new Error("no picture");
  return new File([blob], "UBLDA membership card.jpg", { type: blob.type });
}

/** Phones open the share sheet, which can save to photos or post. Computers
    download the file. */
export async function keep(file: File) {
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (error) {
      // Closing the sheet is an answer. Anything else falls back to a download.
      if ((error as Error).name === "AbortError") return;
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
