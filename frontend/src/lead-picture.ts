// The picture large at the top of a page about an ingredient or something in a bar, as on a drink's (SPEC §4c). Apart
// from ingredient-pic.ts because the dashboard cards need no more than that.

import { css, html, nothing } from "lit";
import type { App } from "./app";
import { t } from "./i18n/index.ts";
import "./photos";

/** `ids`: its own photos. Without one it has its ingredient's picture, and says so. Nothing when there is neither. */
export function leadPicture(app: App, of: "item" | "ingredient", idOf: string, ids: string[], ingredientId: string) {
  const { catalog, canEdit } = app;
  const lent = catalog.lead(ingredientId);
  if (!ids.length && !lent) return nothing;
  // A built-in ingredient takes no photos.
  const takes = of === "item" || !catalog.get(ingredientId)?.builtin;
  const text = lent?.of ? t("photos.of", { name: lent.of.name }) : t(takes ? "photos.studio" : "photos.shared");
  return html`<swizzle-photos class="lead" .app=${app} .of=${of} .idOf=${idOf} .ids=${ids} .borrowed=${lent && { id: lent.id, text }} .large=${true} .can=${canEdit && takes}></swizzle-photos>`;
}

/** The rest of its photos, and the button to add one. */
export const morePhotos = (app: App, of: "item" | "ingredient", idOf: string, ids: string[]) =>
  app.canEdit || ids.length > 1
    ? html`<swizzle-photos class="more-photos" .app=${app} .of=${of} .idOf=${idOf} .ids=${ids} .above=${ids[0] ?? ""} .can=${app.canEdit}></swizzle-photos>`
    : nothing;

export const leadStyles = css`
  swizzle-photos.lead {
    display: block;
    margin: 0 0 12px;
  }
  swizzle-photos.more-photos {
    display: block;
    margin-top: 12px;
  }
`;
