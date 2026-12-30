// A glass (SPEC §4b): drawn in the theme's colours, all to one scale so sizes compare, or as a picture where there is
// room for one.

import { svg, html, nothing } from "lit";
import { BOX, paths, SHAPES } from "./glasses";

/** `height` in CSS pixels, for the height of the tallest glass. Its name is always written beside it. */
export function drawGlass(id: string | null, height: number) {
  const shape = SHAPES[id ?? ""];
  if (!shape) return nothing; // the user's own words have no picture
  const { drink, glass } = paths(shape);
  return html`<svg class="glass" aria-hidden="true" height=${height} width=${(height * BOX.half * 2) / BOX.height} viewBox=${`${-BOX.half} -3 ${BOX.half * 2} ${BOX.height + 6}`}>
    ${svg`<path d=${drink} fill="var(--primary-color)" fill-opacity="0.35" />
    <path d=${glass} fill="none" stroke="currentColor" stroke-width=${height < 80 ? 4 : 2.5} stroke-linejoin="round" stroke-linecap="round" />`}
  </svg>`;
}

declare const __GLASS_FILES__: Record<string, string>;

/** The picture of a glass, `side` CSS pixels at most. For lists it is too small to make out: draw it there. */
export function showGlass(id: string | null, side: number) {
  const version = __GLASS_FILES__[id ?? ""];
  if (!version) return nothing; // the user's own words have no picture
  const url = new URL(`./glasses/${id}.webp?v=${version}`, import.meta.url);
  return html`<img class="glass" alt="" src=${url.href} width=${side} height=${side} style="flex: none; border-radius: 12px" />`;
}
