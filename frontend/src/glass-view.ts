// Draws a glass in the theme's colours. Everything is to one scale, so sizes compare.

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
