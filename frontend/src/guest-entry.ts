// How one thing on the menu looks to a guest (SPEC §7b). Shared by the guest page and the printed menu's texts, so
// it draws with plain elements and no inline `style`, which the page's policy refuses.

import { html, nothing, svg, type TemplateResult } from "lit/html.js";
import { BOX, paths, SHAPES } from "./glasses.ts";
import type { MenuEntry } from "./guest-picker.ts";
import { language, t } from "./i18n/index.ts";

export const ENTRY_CSS = `
.group { font-size: .8rem; letter-spacing: .12em; text-transform: uppercase; color: var(--soft); }
.name { font-size: 1.2rem; line-height: 1.3; }
.what { font-size: .95rem; margin-top: .1rem; }
.facts { font-style: italic; font-size: .95rem; color: var(--soft); margin-top: .1rem; }
.drawn { position: relative; min-height: 4.5rem; padding-left: 5.5rem; }
.drawn svg { position: absolute; left: 0; top: 0; width: 4.5rem; height: 4.5rem; color: var(--soft); }
.picture.none + .text .why, .picture.none + .text .out { padding-left: 5.5rem; }
.why + .drawn svg { top: -1.2rem; }
.large .drawn { min-height: 6rem; padding-left: 7rem; }
.large .drawn svg { width: 6rem; height: 6rem; }
.large .picture.none + .text .why, .large .picture.none + .text .out { padding-left: 7rem; }
.drawn + .out { margin-top: -1.2rem; }
.large .drawn + .out { margin-top: -1.6rem; }
`;

const HIGH = BOX.height + 6;

/** The glass, in the colours of the page. Nothing for the household's own words for one. */
export function glassDrawing(id: string | null): TemplateResult | typeof nothing {
  const shape = SHAPES[id ?? ""];
  if (!shape) return nothing;
  const { drink, glass } = paths(shape);
  // As tall as it is wide, so it stands where a photo would.
  return html`<svg aria-hidden="true" viewBox=${`${-HIGH / 2} -3 ${HIGH} ${HIGH}`}>
    ${svg`<path d=${drink} fill="var(--gold)" fill-opacity="0.45"></path>
    <path d=${glass} fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"></path>`}
  </svg>`;
}

/** "about 24%", "6.4%", "Alcohol-free", or nothing when nobody knows. */
export function strengthLine(entry: Pick<MenuEntry, "abv" | "alcohol" | "group">): string {
  if (!entry.alcohol) return t("guestMenu.noAlcohol");
  if (entry.abv == null) return "";
  const percent = new Intl.NumberFormat(language(), { maximumFractionDigits: 1 }).format(entry.abv);
  return t(entry.group === "drink" ? "guestMenu.about" : "guestMenu.strength", { percent });
}

/** What is said about it under its name, in one line. */
export function facts(entry: MenuEntry): string {
  const alcohol = strengthLine(entry);
  // Soft drinks are under "Alcohol-free" already.
  return [entry.style, entry.vintage, entry.group === "soft" ? "" : alcohol, entry.glass_name].filter(Boolean).join(" · ");
}

export function entryText(entry: MenuEntry): TemplateResult {
  const above = entry.group === "drink" ? "" : [t(`guestMenu.${entry.group}`), entry.producer].filter(Boolean).join(" · ");
  const line = facts(entry);
  const text = html`${above ? html`<p class="group">${above}</p>` : nothing}
    <p class="name">${entry.name}</p>
    ${entry.ingredients.length ? html`<p class="what">${entry.ingredients.join(", ")}</p>` : nothing}
    ${line ? html`<p class="facts">${line}</p>` : nothing}`;
  return entry.photo_id ? text : html`<div class="drawn">${glassDrawing(entry.glass)}${text}</div>`;
}
