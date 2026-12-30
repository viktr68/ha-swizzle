// Five stars, some of them full: for the panel and for the guest page, which draws without Lit's elements.

import { svg } from "lit/html.js";

const STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z";
const five = [0, 1, 2, 3, 4].map((i) => svg`<path d=${STAR} transform=${`translate(${i * 24} 0)`} />`);

/** `height` in CSS pixels. */
export function drawStars(value: number, height: number, empty = "var(--divider-color)", full = "var(--swizzle-star-color, #f5a623)") {
  return svg`<svg height=${height} width=${height * 5} viewBox="0 0 120 24" aria-hidden="true">
    <g fill=${empty}>${five}</g>
    <svg width=${value * 24} height="24"><g fill=${full}>${five}</g></svg>
  </svg>`;
}

/** How many a finger on them means: the left part of a star is a half. */
export function starsAt(x: number, stars: Element): number {
  const box = stars.getBoundingClientRect();
  const place = Math.min(Math.max((x - box.left) / box.width, 0), 0.999) * 5;
  return Math.floor(place) + (place % 1 < 0.45 ? 0.5 : 1);
}
