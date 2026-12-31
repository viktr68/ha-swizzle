// How cold an ingredient is best served (SPEC §6c): part of an item's form, and of the form for one of the user's
// own ingredients. It is said of the ingredient, so it holds for every bottle of it.

import { html, nothing } from "lit";
import type { Range } from "./api";
import { colon, t } from "./i18n/index.ts";
import type { Catalog } from "./model";
import { rangeText, toC, toField, type Degrees } from "./serving.ts";

const OWN = "own";
/** To begin with, when nothing is known: as a fridge is. */
const START: Range = [4, 8];

/** Fields named `cold`, `cold_from` and `cold_to`, folded away. Only for what is served as it is. */
export function coldFields(catalog: Catalog, id: string, unit: Degrees) {
  if (!catalog.isServed(id)) return nothing;
  const said = catalog.saidServes(id);
  const usual = catalog.usuallyServes(id);
  const text = (range: Range | null) => (range ? rangeText(range, unit) : t("temperature.notSaid"));
  const [from, to] = said ?? usual ?? START;
  const pick = (ev: Event) => {
    const select = ev.target as HTMLSelectElement;
    const range = select.closest("details")!.querySelector<HTMLElement>(".range")!;
    range.hidden = select.value !== OWN;
    for (const one of range.querySelectorAll("input")) one.disabled = range.hidden;
    if (!range.hidden) range.querySelector("input")!.focus();
  };
  const field = (name: string, label: string, value: number) => html`<label>${label}
    <input type="number" name=${name} min=${toField(-10, unit)} max=${toField(80, unit)} step="0.5" required ?disabled=${!said} .defaultValue=${String(toField(value, unit))} />
  </label>`;
  return html`<details class="keeps">
    <summary>${t("temperature.serve")}${colon()} ${text(catalog.serves(id))}</summary>
    <label>${t("temperature.serveFor", { name: catalog.name(id) })}
      <select name="cold" @change=${pick}>
        <option value="" ?selected=${!said}>${t("temperature.usual", { range: text(usual) })}</option>
        <option value=${OWN} ?selected=${!!said}>${t("temperature.own")}</option>
      </select>
    </label>
    <div class="pair range" ?hidden=${!said}>
      ${field("cold_from", t("temperature.from", { unit }), from)}
      ${field("cold_to", t("temperature.to", { unit }), to)}
    </div>
    <p class="hint">${t("temperature.serveHint")}</p>
  </details>`;
}

/** What to save from them; undefined: it is as it was. */
export function coldFrom(form: FormData, catalog: Catalog, id: string, unit: Degrees): Range | null | undefined {
  if (!form.has("cold")) return undefined;
  const said = catalog.saidServes(id);
  if (form.get("cold") !== OWN) return said ? null : undefined;
  const typed = [Number(form.get("cold_from")), Number(form.get("cold_to"))].sort((a, b) => a - b);
  // As the fields had it: in °F they are rounded, which is no change.
  if (said && typed[0] === toField(said[0], unit) && typed[1] === toField(said[1], unit)) return undefined;
  return [toC(typed[0], unit), toC(typed[1], unit)];
}
