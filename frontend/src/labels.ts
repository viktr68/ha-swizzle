// Labels (SPEC §7c): what one opens, the address in its code, and how it looks on paper and as an image. A label
// holds an address the user picked and a page of the panel, and never anything secret. No drawing on the screen here.

import type { Hass, SwizzleData, TargetKind } from "./api.ts";
import { font, wrapWords } from "./canvas.ts";
import { language, t } from "./i18n/index.ts";
import { itemName, type Catalog } from "./model.ts";
import { toPath } from "./nav.ts";
import { encodeQr, qrSvg, type QrCode } from "./qr.ts";

export interface Target {
  kind: TargetKind;
  id: string;
}
export const targetKey = ({ kind, id }: Target): string => `${kind}/${id}`;
export const targetFrom = (key: string): Target => ({ kind: key.slice(0, key.indexOf("/")) as TargetKind, id: key.slice(key.indexOf("/") + 1) });

/** The page a label opens, as `path` in tags.py has it. */
export const labelPath = ({ kind, id }: Target): string => (kind === "bar" ? toPath("tonight", "at", id) : toPath("bar", kind, id));
/** The page to make a label for one thing. */
export const makePath = ({ kind, id }: Target): string => toPath("settings", "labels", kind, id);

type Home = { data: SwizzleData; catalog: Catalog };

/** What is written on a label: its name, and under it what tells it from others. Undefined when it is gone. */
export function written({ data, catalog }: Home, { kind, id }: Target): { name: string; detail: string } | undefined {
  if (kind === "bar") {
    const bar = data.bars.find((one) => one.id === id);
    return bar && { name: bar.name, detail: t("nav.tonight") };
  }
  if (kind === "place") {
    const place = data.settings.locations.find((one) => one.id === id);
    return place && { name: place.name, detail: "" };
  }
  const item = data.items.find((one) => one.id === id);
  if (!item) return undefined;
  const bar = data.bars.length > 1 ? data.bars.find((one) => one.id === item.bar_id)?.name : "";
  return { name: itemName(item, catalog), detail: [item.label ? catalog.name(item.ingredient_id) : "", item.producer, bar].filter(Boolean).join("\u00a0· ") };
}

// --- The address in the code ---------------------------------------------------------

export const OPENS = ["app", "web"] as const;
export type Opens = (typeof OPENS)[number];

/** Where a web address can start: the one open now, and those Home Assistant is set up with. */
export function webAddresses(hass: Hass): { name: "here" | "home" | "away"; url: string }[] {
  const seen = new Set<string>();
  const all = [
    { name: "here" as const, url: hass.auth?.data?.hassUrl || globalThis.location?.origin },
    { name: "home" as const, url: hass.config?.internal_url },
    { name: "away" as const, url: hass.config?.external_url },
  ];
  return all.map(({ name, url }) => ({ name, url: (url ?? "").replace(/\/+$/, "") })).filter(({ url }) => /^https?:\/\//i.test(url) && !seen.has(url) && !!seen.add(url));
}

/** The app's own kind of link, or a web address. */
export const linkTo = (target: Target, opens: Opens, base: string): string => (opens === "app" ? `homeassistant://navigate${labelPath(target)}` : `${base}${labelPath(target)}`);

export interface Label {
  target: Target;
  name: string;
  detail: string;
  link: string;
  code: QrCode;
}
export function labelFor(home: Home, target: Target, opens: Opens, base: string): Label | undefined {
  const text = written(home, target);
  const link = linkTo(target, opens, base);
  return text && { target, ...text, link, code: encodeQr(link) };
}

// --- On paper ----------------------------------------------------------------------

export const SIZES = ["small", "medium", "large"] as const;
export type Size = (typeof SIZES)[number];
/** Width and height in mm, the space inside, how large the name is, and how many lines of detail there is room for
 *  under a name of four. The same sizes as Vitola's. */
export const SIZE: Record<Size, { width: number; height: number; pad: number; font: number; lines: number }> = {
  small: { width: 40, height: 25, pad: 2, font: 2.6, lines: 2 },
  medium: { width: 60, height: 35, pad: 2.5, font: 3.4, lines: 3 },
  large: { width: 90, height: 50, pad: 2.5, font: 4.6, lines: 3 },
};
const MARK = "Swizzle";
const FONTS = "Helvetica, Arial, sans-serif";
/** A4 is 210 mm wide, with 10 mm on each side left free. Letter is a little wider. */
const PAPER = 210;
const MARGIN = 10;

const esc = (text: string): string => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

/** How many stand side by side on paper. */
const beside = (count: number, size: Size): number => Math.min(count, Math.floor((PAPER - 2 * MARGIN) / SIZE[size].width));
/** How much of the paper's width there are labels on, with its margins, in mm: what is worth showing. */
export const sheetWidth = (count: number, size: Size): number => 2 * MARGIN + beside(count, size) * SIZE[size].width;

/** The labels as a page of its own, black on white whatever the theme: what is seen is what prints. */
export function sheetDocument(labels: Label[], size: Size): string {
  const { width, height, pad, font: name, lines } = SIZE[size];
  const qr = height - 2 * pad;
  const css = `
@page { margin: ${MARGIN}mm; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; padding: ${MARGIN}mm; background: #fff; color: #000; font-family: ${FONTS}; }
@media print { body { padding: 0; } }
.sheet { display: grid; grid-template-columns: repeat(auto-fill, ${width}mm); }
.label { width: ${width}mm; height: ${height}mm; padding: ${pad}mm; display: flex; gap: ${pad}mm; border: .25mm dashed #000; margin: -.125mm; break-inside: avoid; overflow: hidden; }
.qr { flex: none; width: ${qr}mm; height: ${qr}mm; }
.qr svg { display: block; width: 100%; height: 100%; }
.text { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow-wrap: anywhere; }
.name, .detail, .mark { flex: none; }
.name { font-size: ${name}mm; line-height: 1.15; font-weight: 700; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; }
.detail { font-size: ${name * 0.75}mm; line-height: 1.2; margin-top: .8mm; overflow: hidden; display: -webkit-box; -webkit-line-clamp: ${lines}; -webkit-box-orient: vertical; }
.mark { margin-top: auto; padding-top: .5mm; font-size: ${Math.max(2, name * 0.6)}mm; line-height: 1; letter-spacing: .08em; text-transform: uppercase; }`;
  const one = ({ name, detail, code }: Label) =>
    `<div class="label"><div class="qr">${qrSvg(code, { title: name })}</div><div class="text"><div class="name">${esc(name)}</div>${detail ? `<div class="detail">${esc(detail)}</div>` : ""}<div class="mark">${MARK}</div></div></div>`;
  return `<!doctype html><html lang="${language()}"><head><meta charset="utf-8"><title>${esc(t("labels.title"))}</title><style>${css}</style></head><body><div class="sheet">${labels.map(one).join("")}</div></body></html>`;
}

// --- As an image -----------------------------------------------------------------

/** Pixels in a mm: 300 to the inch. */
const PX = 12;
/** What every phone's browser can still draw. */
const MOST_PIXELS = 16_000_000;

/** How the labels stand in an image, or undefined when there are too many for one. */
export function layout(count: number, size: Size): { across: number; width: number; height: number } | undefined {
  const { width, height } = SIZE[size];
  const across = beside(count, size);
  if (!across) return undefined;
  const [w, h] = [across * width * PX, Math.ceil(count / across) * height * PX];
  return w * h > MOST_PIXELS ? undefined : { across, width: w, height: h };
}

export function drawLabels(canvas: HTMLCanvasElement, labels: Label[], size: Size): void {
  const { across, width, height } = layout(labels.length, size)!;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  const of = SIZE[size];
  labels.forEach((label, at) => drawOne(ctx, label, (at % across) * of.width * PX, Math.floor(at / across) * of.height * PX, size));
}

function drawOne(ctx: CanvasRenderingContext2D, { name, detail, code }: Label, left: number, top: number, size: Size): void {
  const { width, height, pad, font: big, lines: most } = SIZE[size];
  const [w, h, space] = [width * PX, height * PX, pad * PX];
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(left + 1, top + 1, w - 2, h - 2);
  ctx.fillStyle = "#000";
  // Whole pixels for each module, so that no hairlines come between them, and four of them free around the code.
  const side = h - 2 * space;
  const module = Math.floor(side / (code.size + 8));
  const inset = Math.floor((side - module * code.size) / 2);
  code.modules.forEach((row, y) => row.forEach((dark, x) => dark && ctx.fillRect(left + space + inset + x * module, top + space + inset + y * module, module, module)));
  const from = left + 2 * space + side;
  const room = left + w - space - from;
  ctx.textBaseline = "top";
  let y = top + space;
  const write = (text: string, mm: number, weight: number, lines: number) => {
    ctx.font = font(mm * PX, { weight, family: FONTS });
    const all = wrapWords((one) => ctx.measureText(one).width, text, room);
    all.slice(0, lines).forEach((line, at) => {
      ctx.fillText(at === lines - 1 && all.length > lines ? `${line.slice(0, -1)}…` : line, from, y, room);
      y += mm * PX * 1.18;
    });
  };
  write(name, big, 700, 4);
  y += 0.8 * PX;
  if (detail) write(detail, big * 0.75, 400, most);
  const mark = Math.max(2, big * 0.6);
  y = Math.max(y, top + h - space - mark * PX);
  if (y + mark * PX <= top + h) write(MARK.toUpperCase(), mark, 400, 1);
}
