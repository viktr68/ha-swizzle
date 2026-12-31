// Drawing text and pictures into an image on this device (SPEC §7c, Printed menu and recipe card). Nothing is
// uploaded, and what the canvas saves holds no data about where or when it was made.

import { BOX, paths, SHAPES } from "./glasses.ts";

export const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", "Noto Serif", serif';
export const font = (size: number, { weight = 400, family = SANS, italic = false } = {}): string => `${italic ? "italic " : ""}${weight} ${size}px ${family}`;

/**
 * Text in lines no wider than `width`. It breaks between words; a word wider than the line is broken where it must
 * be, since nothing that is on a menu may run off the paper.
 */
export function wrapWords(measure: (text: string) => number, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (measure(next) <= width) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      while (measure(word) > width && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && measure(word.slice(0, cut)) > width) cut--;
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Draw a photo so that it fills the box, cropped from the middle. */
export function fill(ctx: CanvasRenderingContext2D, img: ImageBitmap | HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const scale = Math.max(w / img.width, h / img.height);
  const [sw, sh] = [w / scale, h / scale];
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

/** How many spots down its edge a backdrop's colour is taken at. */
const BANDS = 8;

/** Draw a square picture whole in a box that is wider, and carry its plain backdrop on to the sides. */
export function showWhole(ctx: CanvasRenderingContext2D, img: ImageBitmap | HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const whole = document.createElement("canvas");
  whole.width = whole.height = h;
  const on = whole.getContext("2d", { willReadFrequently: true })!;
  on.drawImage(img, 0, 0, h, h);
  // Beside it: the colours of its outermost strip, evened out so that its grain leaves no streaks.
  const [strip, high] = [Math.round(h * 0.03), Math.floor(h / BANDS)];
  for (const [from, to] of [[0, x], [h - strip, x + w / 2]]) {
    const down = ctx.createLinearGradient(0, y, 0, y + h);
    for (let band = 0; band < BANDS; band++) {
      const { data } = on.getImageData(from, band * high, strip, high);
      const sums = [0, 0, 0];
      for (let at = 0; at < data.length; at += 4) for (const c of [0, 1, 2]) sums[c] += data[at + c];
      down.addColorStop((band + 0.5) / BANDS, `rgb(${sums.map((sum) => Math.round((sum * 4) / data.length)).join(" ")})`);
    }
    ctx.fillStyle = down;
    ctx.fillRect(to, y, w / 2, h);
  }
  // The picture itself is faded into that, so that its edges can't be seen.
  const fade = on.createLinearGradient(0, 0, h, 0);
  for (const [at, colour] of [[0, "transparent"], [0.12, "#000"], [0.88, "#000"], [1, "transparent"]] as const) fade.addColorStop(at, colour);
  on.globalCompositeOperation = "destination-in";
  on.fillStyle = fade;
  on.fillRect(0, 0, h, h);
  ctx.drawImage(whole, x + (w - h) / 2, y);
}

/** Draw a glass standing at `bottom`, with its middle at `x`, to the scale at which the tallest is `height`. False: there is no drawing of it. */
export function drawGlassAt(ctx: CanvasRenderingContext2D, id: string | null, x: number, bottom: number, height: number, ink: string, drink: string): boolean {
  const shape = SHAPES[id ?? ""];
  if (!shape) return false;
  const outline = paths(shape);
  const scale = height / BOX.height;
  ctx.save();
  // The drawings have their top at 0 and stand on BOX.height.
  ctx.translate(x, bottom - BOX.height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = drink;
  ctx.fill(new Path2D(outline.drink));
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.stroke(new Path2D(outline.glass));
  ctx.restore();
  return true;
}

/** The tallest image that is made at full size: phones refuse a larger canvas. */
const TALLEST = 12000;

/** Set the canvas to what `lay` needs and draw with it: it is asked twice, first only for how high it gets. */
export function drawToFit(canvas: HTMLCanvasElement, width: number, least: number, lay: (ctx: CanvasRenderingContext2D, height: number) => number): void {
  canvas.width = canvas.height = 1;
  const height = Math.max(least, Math.ceil(lay(canvas.getContext("2d")!, 0)));
  const scale = Math.min(1, TALLEST / height);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  lay(ctx, height);
}

/** A canvas as a file: encoders write no place, time or camera into it. */
export const imageFile = (canvas: HTMLCanvasElement, name: string): Promise<File | undefined> =>
  new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ? new File([blob], fileName(name), { type: blob.type }) : undefined), "image/jpeg", 0.92));

/** "negroni.jpg": plain letters, so that everything a phone can share it with takes it. */
export const fileName = (name: string): string =>
  `${name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "") || "swizzle"}.jpg`;
