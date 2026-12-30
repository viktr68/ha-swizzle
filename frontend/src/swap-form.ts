// Allowing a swap (SPEC §5, rule 5): in Settings for anything, and on a drink's page for what it lacks.

import { LitElement, css, html, nothing } from "lit";
import { api } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { ingredientOptions } from "./ingredient-select";
import { byName, type Ingredient } from "./model";
import { shared } from "./styles";

/** Change what may stand in for something, with a way back. */
export async function setSwaps({ hass, catalog, run, say }: App, id: string, substitutes: string[], text: string) {
  const was = catalog.swaps(id).map((one) => one.id);
  if ((await run(api.setSwaps(hass, id, substitutes))) === undefined) return false;
  say(text, () => run(api.setSwaps(hass, id, was)));
  return true;
}

class SwapForm extends LitElement {
  static properties = { app: { attribute: false }, of: { attribute: false }, _for: { state: true } };
  app!: App;
  /** The ingredients to choose from; none given: all of them. */
  of?: string[];
  _for = "";

  render() {
    const { catalog, data } = this.app;
    const of = this.of?.map((id) => catalog.get(id)!);
    const asked = of?.length === 1 ? of[0].id : this._for;
    const there = [...new Set(data.items.filter((item) => item.status !== "out").map((item) => item.ingredient_id))]
      .map((id) => catalog.get(id))
      .filter((one): one is Ingredient => !!one && one.id !== asked)
      .sort(byName);
    return html`<form @submit=${this.save}>
      <div class="pair">
        <label>${t("swap.asks")}
          <select name="for" required @change=${(ev: Event) => (this._for = (ev.target as HTMLSelectElement).value)}>
            ${of
              ? html`${of.length > 1 ? html`<option value="" disabled ?selected=${!asked}>${t("add.ownPick")}</option>` : nothing}
                  ${of.map((one) => html`<option value=${one.id} ?selected=${one.id === asked}>${one.name}</option>`)}`
              : ingredientOptions(catalog, asked)}
          </select>
        </label>
        <label>${t("swap.use")}
          <select name="use" required>
            <option value="" disabled selected>${t("add.ownPick")}</option>
            ${there.length ? html`<optgroup label=${t("swap.atHome")}>${there.map((one) => html`<option value=${one.id}>${one.name}</option>`)}</optgroup>` : nothing}
            ${ingredientOptions(catalog, "-")}
          </select>
        </label>
      </div>
      <button>${t("swap.allow")}</button>
    </form>`;
  }

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    const element = ev.target as HTMLFormElement;
    const form = new FormData(element);
    const [asked, use] = [String(form.get("for")), String(form.get("use"))];
    const { catalog } = this.app;
    const now = catalog.swaps(asked).map((one) => one.id);
    if (!(await setSwaps(this.app, asked, [...new Set([...now, use])], t("swap.allowed", { use: catalog.name(use), for: catalog.inline(asked) })))) return;
    this._for = "";
    element.reset();
  };

  static styles = [
    shared,
    css`
      .pair {
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      }
    `,
  ];
}
define("swizzle-swap-form", SwapForm);
