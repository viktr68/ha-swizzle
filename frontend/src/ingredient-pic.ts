// The picture of an ingredient (SPEC §4c): the household's photo of it, else the picture it shares with others like
// it, else an icon for its kind, all in the same place and size. Its name is always written beside it.

import { css, html } from "lit";
import type { Hass, Item } from "./api";
import type { Catalog } from "./model";
import { SMALL } from "./glass-view";
import "./photo";
import { isStudio, studioUrl } from "./studio.ts";

/** For what has no picture yet, and for the user's own that stand under a kind alone. */
export const KIND_ICONS: Record<string, string> = {
  spirit: "bottle-tonic",
  liqueur: "bottle-tonic-outline",
  fortified_wine: "glass-wine",
  wine: "bottle-wine",
  beer_cider: "glass-mug-variant",
  bitters: "eyedropper",
  syrup: "water",
  juice: "cup",
  mixer: "bottle-soda-classic-outline",
  fresh: "fruit-citrus",
  dairy_egg: "egg-outline",
  pantry: "shaker-outline",
  other: "food-variant",
};

/** `side` in CSS pixels. `photo` goes first: a bottle's own. */
export function ingredientPic(hass: Hass, catalog: Catalog, id: string, side: number, photo = catalog.lead(id)?.id) {
  const size = `width: ${side}px; height: ${side}px; --mdc-icon-size: ${Math.round(side * 0.6)}px`;
  const small = side <= SMALL;
  return html`<span class="ipic ${small ? "" : "big"}" style=${size}>${
    !photo
      ? html`<ha-icon icon=${`mdi:${KIND_ICONS[catalog.get(id)?.kind ?? "other"] ?? KIND_ICONS.other}`}></ha-icon>`
      : isStudio(photo)
        ? html`<img alt="" loading="lazy" src=${studioUrl(photo, small)} width=${side} height=${side} />`
        : html`<swizzle-photo .hass=${hass} .photoId=${photo} .small=${small}></swizzle-photo>`
  }</span>`;
}

/** What stands in a bar: a bottle's own photo, else the picture of what it is. */
export const itemPic = (hass: Hass, catalog: Catalog, item: Pick<Item, "ingredient_id" | "photo_ids">, side: number) =>
  ingredientPic(hass, catalog, item.ingredient_id, side, catalog.cover(item));

export const picStyles = css`
  /* A picture that opens what the name beside it does. */
  .tap {
    flex: none;
    align-self: flex-start;
    line-height: 0;
  }
  .ipic {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 8px;
    line-height: 0;
    color: var(--secondary-text-color);
    background: var(--secondary-background-color);
  }
  .ipic.big {
    border-radius: 12px;
  }
  .ipic img,
  .ipic swizzle-photo {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 0;
  }
`;
