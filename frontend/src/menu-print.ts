// A menu on paper (SPEC §7c): what is on it, as a page that prints and as an image. What guests may see and no more:
// no state, no notes and no names of people.

import type { Menu } from "./api.ts";
import { drawGlassAt, drawToFit, font, SANS, SERIF, wrapWords } from "./canvas.ts";
import { BOX, paths, SHAPES } from "./glasses.ts";
import { language, t } from "./i18n/index.ts";
import { groupName, menuGroups, type Home, type OnMenu } from "./menus.ts";
import { strength } from "./recipes.ts";

export const STYLES = ["classic", "plain"] as const;
export interface PrintOptions {
  style: (typeof STYLES)[number];
  ingredients: boolean;
  glass: boolean;
  strength: boolean;
  drawing: boolean;
}
export const PRINT_OPTIONS: PrintOptions = { style: "classic", ingredients: true, glass: false, strength: false, drawing: true };

export interface PrintRow {
  name: string;
  /** What is in it, or who makes it and what style it is. */
  about: string;
  facts: string;
  /** The glass to draw; null for none. */
  glass: string | null;
}
export interface PrintGroup {
  /** Empty when there is only one kind of thing on the menu. */
  title: string;
  rows: PrintRow[];
}

const percent = (abv: number): string => `${abv.toLocaleString(language(), { maximumFractionDigits: 1 })}%`;

function row(home: Home, one: OnMenu, options: PrintOptions): PrintRow {
  const { catalog, book } = home;
  let [about, strong] = ["", ""];
  if (one.version) {
    about = one.version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ");
    const abv = strength(one.version, book);
    // In the words of the guest page.
    strong = abv === undefined ? "" : abv < 0.5 ? t("guestMenu.noAlcohol") : t("guestMenu.about", { percent: Math.round(abv) });
  } else if (one.item) {
    const { item } = one;
    about = [item.producer, item.label ? catalog.name(item.ingredient_id) : ""].filter(Boolean).join(" · ");
    const abv = item.abv ?? catalog.abv(item.ingredient_id);
    strong = abv ? percent(abv) : "";
  }
  const glass = one.version ? book.glassName(one.version.glass, one.version.glass_text) : one.glass ? book.glassName(one.glass, one.item?.glass_text) : "";
  return {
    name: one.group === "soft" && !one.item ? t("guestHost.water") : one.name,
    // A bottle's maker and style are what it is, not what is in it.
    about: options.ingredients || one.item ? about : "",
    facts: [options.strength ? strong : "", options.glass ? glass : ""].filter(Boolean).join(" · "),
    glass: options.drawing && SHAPES[one.glass ?? ""] ? one.glass : null,
  };
}

/** What is printed: without what is off the guest menu, and without what can't be made when the menu says so. */
export function printGroups(home: Home, menu: Menu, choice: string, options: PrintOptions): PrintGroup[] {
  const groups = menuGroups(home, menu, choice, true)
    .map(({ group, things }) => ({ group, things: things.filter((one) => one.can || !menu.only_makeable) }))
    .filter(({ things }) => things.length);
  return groups.map(({ group, things }) => ({ title: groups.length > 1 ? groupName(group) : "", rows: things.map((one) => row(home, one, options)) }));
}

// --- As a page ------------------------------------------------------------------

const esc = (text: string): string => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

const CSS = `
@page { margin: 16mm 15mm; }
* { box-sizing: border-box; }
body { margin: 0; padding: 56px 52px; color: #1d1a16; background: #fff; font: 15px/1.4 ${SANS}; overflow-wrap: anywhere; }
@media print { body { padding: 0; } }
h1, h2, p { margin: 0; font-weight: 400; }
.group { break-after: avoid; }
.row { break-inside: avoid; }
.soft { color: #5f574c; }
svg { display: block; }
body.classic { font-family: ${SERIF}; text-align: center; }
.classic h1 { font-size: 40px; letter-spacing: .04em; line-height: 1.2; }
.classic h1::after { content: ""; display: block; width: 90px; margin: 18px auto 30px; border-top: 1px solid #a58d5f; }
.classic .group { margin: 34px 0 18px; font-size: 15px; letter-spacing: .18em; text-transform: uppercase; color: #8a7142; }
.classic .row { margin: 0 auto 22px; max-width: 470px; }
.classic .row svg { margin: 0 auto 6px; }
.classic .name { font-size: 22px; line-height: 1.25; }
.classic .facts { font-style: italic; }
.plain h1 { font-size: 34px; font-weight: 700; margin-bottom: 20px; line-height: 1.2; }
.plain .group { margin: 28px 0 4px; font-size: 18px; font-weight: 700; }
.plain .row { display: flex; align-items: center; min-height: 56px; padding: 10px 0; border-top: 1px solid #d8d3ca; }
.plain .row > div { flex: 1; min-width: 0; }
.plain .row svg { flex: none; margin-right: 16px; }
.plain .name { font-size: 18px; font-weight: 600; }
`;

/** The glasses all to one scale, but no taller than the tallest one here: a rocks glass isn't lost in the space above it. */
const tallest = (groups: PrintGroup[]): number => Math.max(0, ...groups.flatMap(({ rows }) => rows.map(({ glass }) => (glass ? SHAPES[glass].bowl[0][1] : 0))));

function glassSvg(id: string, high: number, plain: boolean): string {
  const { drink, glass } = paths(SHAPES[id]);
  const scale = 0.3;
  const top = plain ? high : SHAPES[id].bowl[0][1];
  return `<svg aria-hidden="true" width="${BOX.half * 2 * scale}" height="${(top + 6) * scale}" viewBox="${-BOX.half} ${BOX.height - top - 3} ${BOX.half * 2} ${top + 6}"><path d="${drink}" fill="#d8c59a"/><path d="${glass}" fill="none" stroke="#4d4538" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/** The menu as a page of its own, which is what is seen and what prints. */
export function printDocument(title: string, groups: PrintGroup[], { style }: PrintOptions): string {
  const plain = style === "plain";
  const high = tallest(groups);
  const blank = high ? `<svg aria-hidden="true" width="${BOX.half * 2 * 0.3}" height="1"></svg>` : "";
  const line = (one: PrintRow) => `<div class="row">${one.glass ? glassSvg(one.glass, high, plain) : plain ? blank : ""}<div><p class="name">${esc(one.name)}</p>${one.about ? `<p class="soft">${esc(one.about)}</p>` : ""}${one.facts ? `<p class="soft facts">${esc(one.facts)}</p>` : ""}</div></div>`;
  return `<!doctype html><html lang="${language()}"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body class="${style}"><h1>${esc(title)}</h1>${groups
    .map((group) => `${group.title ? `<h2 class="group">${esc(group.title)}</h2>` : ""}${group.rows.map(line).join("")}`)
    .join("")}</body></html>`;
}

// --- As an image ------------------------------------------------------------------

/** A4 at 150 dots to the inch. */
const PAPER = { width: 1240, height: 1754 };
const [INK, SOFT, GOLD, DRINK] = ["#1d1a16", "#5f574c", "#8a7142", "#d8c59a"];

export function drawMenu(canvas: HTMLCanvasElement, title: string, groups: PrintGroup[], { style }: PrintOptions): void {
  const classic = style === "classic";
  const family = classic ? SERIF : SANS;
  const pad = 110;
  const width = classic ? 820 : PAPER.width - 2 * pad;
  const high = tallest(groups);
  const SCALE = 0.55;
  drawToFit(canvas, PAPER.width, PAPER.height, (ctx, height) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, PAPER.width, height);
    let y = pad;
    const middle = PAPER.width / 2;
    /** Lines of text from `y` on, which moves it. */
    const write = (text: string, size: number, color: string, { weight = 400, italic = false, x = pad, w = width } = {}) => {
      ctx.font = font(size, { weight, italic, family });
      ctx.fillStyle = color;
      ctx.textAlign = classic ? "center" : "left";
      for (const line of wrapWords((some) => ctx.measureText(some).width, text, w)) {
        y += Math.round(size * 1.32);
        ctx.fillText(line, classic ? middle : x, y - Math.round(size * 0.3));
      }
    };
    write(title, classic ? 74 : 62, INK, { weight: classic ? 400 : 700, w: PAPER.width - 2 * pad });
    if (classic) {
      ctx.fillStyle = "#a58d5f";
      ctx.fillRect(middle - 85, y + 34, 170, 2);
      y += 76;
    } else y += 36;
    for (const group of groups) {
      if (group.title) {
        y += 38;
        if (classic) write(group.title.toLocaleUpperCase(language()), 28, GOLD);
        else write(group.title, 34, INK, { weight: 700 });
        y += classic ? 26 : 10;
      }
      for (const one of group.rows) {
        if (classic) {
          if (one.glass) {
            y += SHAPES[one.glass].bowl[0][1] * SCALE;
            drawGlassAt(ctx, one.glass, middle, y, BOX.height * SCALE, "#4d4538", DRINK);
            y += 12;
          }
          write(one.name, 42, INK);
          if (one.about) write(one.about, 28, SOFT);
          if (one.facts) write(one.facts, 28, SOFT, { italic: true });
          y += 40;
          continue;
        }
        ctx.fillStyle = "#d8d3ca";
        ctx.fillRect(pad, y, width, 2);
        const top = y;
        const inset = high ? BOX.half * 2 * SCALE + 32 : 0;
        const text = { x: pad + inset, w: width - inset };
        y += 18;
        write(one.name, 34, INK, { weight: 600, ...text });
        if (one.about) write(one.about, 28, SOFT, text);
        if (one.facts) write(one.facts, 28, SOFT, text);
        y = Math.max(y + 18, top + high * SCALE + 28);
        if (one.glass) drawGlassAt(ctx, one.glass, pad + BOX.half * SCALE, y - 14, BOX.height * SCALE, "#4d4538", DRINK);
      }
    }
    return y + pad;
  });
}
