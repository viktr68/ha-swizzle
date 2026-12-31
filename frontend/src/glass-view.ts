// The picture of a glass (SPEC §4b). Its name is always written beside it.

import { html, nothing } from "lit";

declare const __GLASS_FILES__: Record<string, string>;

/** Up to this many CSS pixels, the small file is shown: the glass alone, cropped close so it can be made out. */
export const SMALL = 56;
/** The side of every picture in a list, of a drink, an ingredient or a bottle alike. */
export const IN_LIST = 56;

/** `side` in CSS pixels, at most. */
export function showGlass(id: string | null, side: number) {
  const version = __GLASS_FILES__[id ?? ""];
  if (!version) return nothing; // the user's own words have no picture
  const small = side <= SMALL;
  const url = new URL(`./glasses/${small ? "small/" : ""}${id}.webp?v=${version}`, import.meta.url);
  return html`<img class="glass" alt="" src=${url.href} width=${side} height=${side} style=${`flex: none; border-radius: ${small ? 8 : 12}px`} />`;
}
