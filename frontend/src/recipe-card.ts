// One version of a drink as an image to send to a friend (SPEC §7c, Recipe card).

import { drawGlassAt, drawToFit, fill, font, SANS, SERIF, showWhole, wrapWords } from "./canvas.ts";

export const LOOKS = ["light", "dark"] as const;
export type Look = (typeof LOOKS)[number];

/** Everything the card says. What is empty is left out. */
export interface CardContent {
  name: string;
  version: string;
  /** Families, how it is made, how strong. */
  facts: string;
  /** "Makes 2", when it isn't one. */
  makes: string;
  lines: [amount: string, what: string][];
  garnish: { title: string; lines: [amount: string, what: string][] };
  steps: { title: string; lines: string[] };
  notes: { title: string; text: string };
  source: string;
  rating: { stars: number; text: string } | null;
  glass: string | null;
  glassName: string;
  photo: ImageBitmap | HTMLImageElement | null;
  /** The photo is a studio picture (SPEC §4d): it is shown whole. */
  studio: boolean;
}

const COLOURS = {
  light: { paper: "#f8f3e8", ink: "#2a2118", soft: "#6d5f4e", gold: "#8a6420", line: "#ddd0b8", drink: "#d9bf8a", star: "#c98a1b" },
  dark: { paper: "#1a1510", ink: "#f2e8d6", soft: "#bfae95", gold: "#d5b066", line: "#40362a", drink: "#80683a", star: "#e0a83c" },
};
const WIDTH = 1080;
const PAD = 72;
const STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z";

export function drawRecipe(canvas: HTMLCanvasElement, card: CardContent, look: Look): void {
  const { paper, ink, soft, gold, line, drink, star } = COLOURS[look];
  drawToFit(canvas, WIDTH, WIDTH, (ctx, height) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, WIDTH, height);
    let y = PAD;
    /** Lines of text from `y` on, which moves it. */
    const write = (text: string, size: number, color: string, { weight = 400, family = SANS, italic = false, x = PAD, w = WIDTH - 2 * PAD } = {}) => {
      if (!text) return;
      ctx.font = font(size, { weight, italic, family });
      ctx.fillStyle = color;
      for (const one of wrapWords((some) => ctx.measureText(some).width, text, w)) {
        y += Math.round(size * 1.35);
        ctx.fillText(one, x, y - Math.round(size * 0.32));
      }
    };
    const heading = (text: string) => {
      y += 30;
      write(text, 28, gold, { weight: 600 });
      y += 6;
    };
    const rows = (some: [string, string][]) => {
      ctx.font = font(34, { weight: 600 });
      // As wide as the longest amount, but never so wide that the names have no room.
      const column = Math.min(300, Math.max(0, ...some.map(([amount]) => ctx.measureText(amount).width)) + 32);
      for (const [amount, what] of some) {
        const top = y;
        write(amount, 34, ink, { weight: 600, w: column - 16 });
        const under = y;
        y = top;
        write(what, 34, ink, { x: PAD + column, w: WIDTH - 2 * PAD - column });
        y = Math.max(y, under) + 8;
      }
    };

    if (card.photo) {
      (card.studio ? showWhole : fill)(ctx, card.photo, 0, 0, WIDTH, 720);
      y = 720 + 44;
    }
    // Without a photo the glass stands beside the name.
    const beside = !card.photo && card.glass ? 240 : 0;
    const top = y;
    const w = WIDTH - 2 * PAD - beside;
    write(card.name, 76, ink, { family: SERIF, w });
    write(card.version, 34, gold, { weight: 600, w });
    y += 8;
    write(card.facts, 30, soft, { w });
    write([card.glassName, card.makes].filter(Boolean).join(" · "), 30, soft, { w });
    if (beside && drawGlassAt(ctx, card.glass, WIDTH - PAD - 95, top + 300, 300, soft, drink)) y = Math.max(y, top + 300);
    if (card.rating) {
      y += 18;
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(PAD + i * 46, y);
        ctx.scale(1.8, 1.8);
        ctx.fillStyle = line;
        ctx.fill(new Path2D(STAR));
        ctx.beginPath();
        ctx.rect(0, 0, 24 * Math.min(1, Math.max(0, card.rating.stars - i)), 24);
        ctx.clip();
        ctx.fillStyle = star;
        ctx.fill(new Path2D(STAR));
        ctx.restore();
      }
      ctx.font = font(28);
      ctx.fillStyle = soft;
      ctx.fillText(card.rating.text, PAD + 5 * 46 + 12, y + 32);
      y += 48;
    }
    y += 28;
    ctx.fillStyle = line;
    ctx.fillRect(PAD, y, WIDTH - 2 * PAD, 2);
    y += 24;
    rows(card.lines);
    if (card.garnish.lines.length) {
      heading(card.garnish.title);
      rows(card.garnish.lines);
    }
    if (card.steps.lines.length) {
      heading(card.steps.title);
      card.steps.lines.forEach((step, i) => {
        const before = y;
        write(`${i + 1}.`, 32, gold, { weight: 600 });
        y = before;
        write(step, 32, ink, { x: PAD + 52, w: WIDTH - 2 * PAD - 52 });
        y += 8;
      });
    }
    if (card.notes.text) {
      heading(card.notes.title);
      write(card.notes.text, 32, ink, { family: SERIF });
    }
    if (card.source) {
      y += 20;
      write(card.source, 28, soft, { italic: true });
    }
    y += 40;
    // At the foot, also when the card is higher than what is on it.
    const foot = Math.max(y, height - PAD - 32);
    ctx.font = font(30, { family: SERIF });
    ctx.fillStyle = soft;
    ctx.textAlign = "right";
    ctx.fillText("Swizzle", WIDTH - PAD, foot + 28);
    ctx.textAlign = "left";
    return foot + 32 + PAD - 16;
  });
}
