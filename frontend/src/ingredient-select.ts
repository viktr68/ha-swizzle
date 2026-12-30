// A drop-down with the whole ingredient tree, under its kinds.

import { html, nothing } from "lit";
import { t, type Key } from "./i18n/index.ts";
import type { Catalog } from "./model";

/** The start of a value that means "this kind, under nothing in particular". */
const KIND = "kind:";

/** What was chosen, as the server wants it. */
export const chosen = (value: string): { parent_id: string | null; kind?: string } =>
  value.startsWith(KIND) ? { parent_id: null, kind: value.slice(KIND.length) } : { parent_id: value };

/** The value for where one of the user's own stands now. */
export const placed = (one: { parent_id?: string | null; kind: string }): string => one.parent_id ?? KIND + one.kind;

/** `kinds` adds "something else" to each kind. */
export function ingredientOptions(catalog: Catalog, selected: string, kinds = false) {
  return html`${selected ? nothing : html`<option value="" selected disabled>${t("add.ownPick")}</option>`}
  ${catalog.kinds.map((kind) => {
    const name = t(`kind.${kind}` as Key);
    return html`<optgroup label=${name}>
      ${catalog.tree(kind).map(({ one, depth }) => html`<option value=${one.id} ?selected=${one.id === selected}>${"\u2003".repeat(depth)}${one.name}</option>`)}
      ${kinds ? html`<option value=${KIND + kind} ?selected=${KIND + kind === selected}>${t("add.ownOther", { kind: name })}</option>` : nothing}
    </optgroup>`;
  })}`;
}

/** Whether one of the user's own is flavoured (SPEC §5). Only for one that stands under another: there is nothing else it could be taken for. */
export function flavouredField(catalog: Catalog, under: string, on = false) {
  const { parent_id } = under ? chosen(under) : { parent_id: null };
  if (!parent_id) return nothing;
  return html`<label class="check">
    <input type="checkbox" name="flavoured" .defaultChecked=${on} />
    <span>${t("add.flavoured")}<span class="hint">${t("add.flavouredHint", { name: catalog.inline(parent_id) })}</span></span>
  </label>`;
}
