// A drop-down with the whole ingredient tree, under its kinds.

import { html, nothing } from "lit";
import { t, type Key } from "./i18n/index.ts";
import type { Catalog } from "./model";

/** The start of a value that means "this kind, under nothing in particular". */
const KIND = "kind:";

/** What was chosen, as the server wants it. */
export const chosen = (value: string): { parent_id: string | null; kind?: string } =>
  value.startsWith(KIND) ? { parent_id: null, kind: value.slice(KIND.length) } : { parent_id: value };

/** `kinds` adds "something else" to each kind. */
export function ingredientOptions(catalog: Catalog, selected: string, kinds = false) {
  return html`${selected ? nothing : html`<option value="" selected disabled>${t("add.ownPick")}</option>`}
  ${catalog.kinds.map((kind) => {
    const name = t(`kind.${kind}` as Key);
    return html`<optgroup label=${name}>
      ${catalog.tree(kind).map(({ one, depth }) => html`<option value=${one.id} ?selected=${one.id === selected}>${"\u2003".repeat(depth)}${one.name}</option>`)}
      ${kinds ? html`<option value=${KIND + kind}>${t("add.ownOther", { kind: name })}</option>` : nothing}
    </optgroup>`;
  })}`;
}
