// Making a collection and changing one (SPEC §4, §7): its name, its note, and the order of its drinks.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, type Collection } from "./api";
import type { App } from "./app";
import { drinksIn, moved } from "./collections.ts";
import { define } from "./define";
import { listStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { leavePage, replacePage, toPath } from "./nav";
import { picture } from "./photo";
import type { Drink } from "./recipes";
import { shared } from "./styles";

const NEW = "new";

class CollectionForm extends LitElement {
  static properties = { app: { attribute: false }, collectionId: { attribute: false }, first: { attribute: false }, _ids: { state: true }, _busy: { state: true } };
  app!: App;
  /** "new" for one that isn't there yet. */
  collectionId = "";
  /** The drink a new one starts with, by id: it was begun on that drink's page. */
  first = "";
  _ids: string[] = [];
  _busy = false;
  /** The drinks were moved or taken out here. If not, they aren't sent: somebody may be adding one meanwhile. */
  private touched = false;

  private get collection(): Collection | undefined {
    return this.app.data.collections.find((one) => one.id === this.collectionId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("collectionId") || changed.has("first")) this.touched = false;
    if (!this.touched) this._ids = this.collection?.drink_ids ?? (this.first ? [this.first] : []);
  }

  render() {
    const { collection } = this;
    if (!collection && this.collectionId !== NEW) return html`<div class="card"><p class="muted">${t("collections.gone")}</p></div>`;
    const drinks = drinksIn(this._ids, this.app.book);
    return html`
      <form class="card" id="collection" @submit=${this.save}>
        <h2>${collection?.name ?? t("collections.add")}</h2>
        <label>${t("collections.name")}<input name="name" required maxlength="80" placeholder=${t("collections.nameHint")} .defaultValue=${collection?.name ?? ""} /></label>
        <label>${t("want.note")}<textarea name="note" rows="2" maxlength="5000" .defaultValue=${collection?.note ?? ""}></textarea></label>
      </form>
      ${drinks.length ? html`<div class="card list">${drinks.map((drink, index) => this.row(drink, index, drinks.length))}</div>` : nothing}
      <div class="actions save">
        <button class="primary" form="collection" ?disabled=${this._busy}>${t("common.save")}</button>
        <button type="button" @click=${() => leavePage("drinks")}>${t("common.cancel")}</button>
      </div>
    `;
  }

  private row(drink: Drink, index: number, count: number) {
    const { book, hass } = this.app;
    const { id, name } = drink;
    const button = (icon: string, label: string, ids: () => string[], disabled = false) =>
      html`<button type="button" class="icon" ?disabled=${disabled} aria-label=${label} @click=${() => this.put(ids())}><ha-icon .icon=${icon}></ha-icon></button>`;
    return html`<div class="row">
      ${picture(hass, book.cover(drink), drink.house.glass, IN_LIST)}
      <span class="what"><span>${name}</span></span>
      <span class="order">
        ${button("mdi:arrow-up", t("menus.up", { name }), () => moved(this._ids, id, -1, book), index === 0)}
        ${button("mdi:arrow-down", t("menus.down", { name }), () => moved(this._ids, id, 1, book), index === count - 1)}
        ${button("mdi:close", t("menus.remove", { name }), () => this._ids.filter((one) => one !== id))}
      </span>
    </div>`;
  }

  private put(ids: string[]) {
    this.touched = true;
    this._ids = ids;
  }

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._busy) return;
    const form = new FormData(ev.target as HTMLFormElement);
    const { book, hass, run, say } = this.app;
    const { collection } = this;
    // A drink may have been deleted while this was open.
    const drinks = this.touched || !collection ? { drink_ids: this._ids.filter((id) => book.drink(id)) } : {};
    this._busy = true;
    const saved = await run(api.saveCollection(hass, { name: String(form.get("name")).trim(), note: String(form.get("note")).trim() || null, ...drinks }, collection?.id));
    this._busy = false;
    if (!saved) return;
    say(t("menus.saved"));
    if (collection || this.first) leavePage("drinks");
    else replacePage(toPath("drinks", "collection", saved.id));
  };

  static styles = [
    shared,
    listStyles,
    css`
      h2 {
        margin-bottom: 12px;
        overflow-wrap: anywhere;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .icon {
        flex: none;
        width: 40px;
        padding: 0;
        border: 0;
      }
      .order {
        flex: none;
        display: flex;
      }
      .list .row {
        padding-inline-end: 4px;
      }
      .save {
        margin-bottom: 12px;
      }
      @media (max-width: 420px) {
        .order .icon {
          width: 36px;
        }
      }
    `,
  ];
}
define("swizzle-collection-form", CollectionForm);
