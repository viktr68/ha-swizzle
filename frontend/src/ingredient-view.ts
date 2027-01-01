// One ingredient (SPEC §7): what it is, what counts as it, what there is of it, and what to make with it. One of the
// household's own is also changed here.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { api, STATES, type Item } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { rememberedBar } from "./device.ts";
import { drinkRow, listStyles, stateStyles } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { colon, t, type Key } from "./i18n/index.ts";
import "./homemade-card";
import "./ingredient-form";
import { ingredientPic, itemPic, picStyles } from "./ingredient-pic";
import { leadPicture, leadStyles, morePhotos } from "./lead-picture";
import { byName, itemName, onHand, type Ingredient } from "./model";
import { follow, ingredientPath, leavePage, toPath } from "./nav";
import { shared } from "./styles";

/** As many drinks as are shown at first. */
const FIRST = 8;

class IngredientView extends LitElement {
  static properties = { app: { attribute: false }, ingredientId: { attribute: false }, _all: { state: true }, _editing: { state: true } };
  app!: App;
  ingredientId = "";
  _all = false;
  _editing = false;

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("ingredientId")) return;
    this._all = (history.state as { all?: boolean } | null)?.all ?? false;
    this._editing = false;
  }

  render() {
    const { catalog, canEdit, hass } = this.app;
    const one = catalog.get(this.ingredientId);
    if (!one) return html`<div class="card"><p class="muted">${t("ingredients.gone")}</p></div>`;
    const above = catalog.line(one.id).slice(1).reverse();
    const photos = one.photo_ids ?? [];
    const lead = leadPicture(this.app, "ingredient", one.id, photos, one.id);
    return html`
      <div class="card">
        ${lead}
        <div class="top">
          ${lead === nothing ? ingredientPic(hass, catalog, one.id, 112) : nothing}
          <div>
            <p class="muted">${t(`kind.${one.kind}` as Key)}${above.map((up) => html` › ${this.link(up)}`)}</p>
            <h2>${one.name}</h2>
            ${one.builtin ? nothing : html`<p class="muted">${t("ingredients.yours")}</p>`}
            ${one.aliases?.length ? html`<p class="muted">${t("ingredients.onBottles", { names: one.aliases.join(", ") })}</p>` : nothing}
            ${one.flavoured && above.length ? html`<p class="muted">${t("ingredients.notAs", { name: catalog.inline(above.at(-1)!.id) })}</p>` : nothing}
          </div>
        </div>
        ${one.builtin ? nothing : morePhotos(this.app, "ingredient", one.id, photos)}
      </div>
      ${this.home(one)}
      <swizzle-homemade .app=${this.app} .ingredientId=${one.id}></swizzle-homemade>
      ${this.counts(one)}
      ${this.drinks(one)}
      ${!one.builtin && canEdit ? this.own(one) : nothing}
    `;
  }

  private link(one: Ingredient, pill = false) {
    const path = ingredientPath(one.id);
    return html`<a class=${pill ? "pill" : ""} href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${one.name}</a>`;
  }

  /** What there is of it: itself, and whatever counts as it, the bars in use first. */
  private home(one: Ingredient) {
    const { catalog, canEdit, data, hass } = this.app;
    const bar = (item: Item) => data.bars.find((some) => some.id === item.bar_id);
    const away = (item: Item) => !!bar(item)?.away;
    const items = data.items
      .filter((item) => catalog.countsAs(item.ingredient_id).has(one.id))
      .sort((a, b) => Number(away(a)) - Number(away(b)) || Number(!onHand(a)) - Number(!onHand(b)) || byName({ name: itemName(a, catalog) }, { name: itemName(b, catalog) }));
    const add = toPath("bar", "new", one.id);
    return html`<div class="card list">
      <h3>${t("ingredients.home")}</h3>
      ${items.map((item) => {
        const path = toPath("bar", "item", item.id);
        const about = [
          item.label ? catalog.name(item.ingredient_id) : "",
          data.bars.length > 1 ? (bar(item)?.name ?? t("common.shared")) + (away(item) ? ` (${t("settings.away").toLocaleLowerCase()})` : "") : "",
          t(`bar.${item.status}`),
          item.unmixed ? t("item.isUnmixed") : "",
        ];
        return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
          ${itemPic(hass, catalog, item, IN_LIST)}
          <span class="what"><span>${itemName(item, catalog)}</span><span class="muted">${about.filter(Boolean).join(" · ")}</span></span>
        </a>`;
      })}
      ${items.length ? nothing : html`<p class="muted in">${t(one.staple ? "ingredients.staple" : "ingredients.homeNone")}</p>`}
      ${canEdit ? html`<div class="in"><a class="button" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("ingredients.addTo")}</a></div>` : nothing}
    </div>`;
  }

  /** What a recipe that asks for it can be made with (SPEC §5). */
  private counts(one: Ingredient) {
    const { catalog, ready } = this.app;
    const { counts, flavoured } = catalog.beneath(one.id);
    const swaps = catalog.swaps(one.id);
    const from = (one.from ?? []).flatMap((id) => catalog.get(id) ?? []);
    const links = (some: Ingredient[]) => html`<div class="pills">${some.map((other) => this.link(other, true))}</div>`;
    const pills = (title: string, some: Ingredient[]) => (some.length ? html`<h4>${title}</h4>${links(some)}` : nothing);
    return html`${counts.length || swaps.length || from.length
      ? html`<div class="card">
          <h3>${t("ingredients.counts")}</h3>
          <p class="muted">${t("ingredients.countsHint", { name: catalog.inline(one.id) })}</p>
          ${pills(t("ingredients.kinds"), counts)}
          ${pills(`${t("ingredients.made")}${colon()} ${from.length ? ready.made(one.id) : ""}`, from)}
          ${pills(t("ingredients.swaps"), swaps)}
        </div>`
      : nothing}
    ${flavoured.length ? html`<div class="card"><h3>${t("ingredients.flavoured")}</h3><p class="muted">${t("ingredients.flavouredHint")}</p>${links(flavoured)}</div>` : nothing}`;
  }

  /** Those that can be made first; each version that can use it counts, and the readiest is shown. */
  private drinks(one: Ingredient) {
    const { book, catalog, ready } = this.app;
    const choice = ready.pick(rememberedBar());
    // How far off it is: what has to be bought counts for more than whether to fetch or swap.
    const state = (id: string) => {
      const { match } = ready.version(id, choice);
      return STATES.indexOf(match.state) + match.buy.length * STATES.length;
    };
    const found = book
      .using(one.id)
      .map(({ drink, uses }) => ({ drink, ...uses.map((use) => ({ use, at: state(use.version.id) })).reduce((best, other) => (other.at < best.at ? other : best)) }))
      .sort((a, b) => a.at - b.at);
    if (!found.length) return html`<div class="card"><h3>${t("ingredients.drinks")}</h3><p class="muted">${t("ingredients.drinksNone")}</p></div>`;
    const shown = this._all ? found : found.slice(0, FIRST);
    return html`<div class="card list">
      <h3>${t("ingredients.drinks")}</h3>
      ${shown.map(({ drink, use }) => drinkRow(this.app, drink, choice, { only: use.version, why: use.asks ? t("ingredients.asksFor", { name: catalog.inline(use.asks) }) : "" }))}
      ${shown.length < found.length ? html`<button class="more" @click=${this.showAll}>${t("shopping.all", { count: found.length })}</button>` : nothing}
    </div>`;
  }

  private showAll = () => {
    history.replaceState({ ...history.state, all: true }, "");
    this._all = true;
  };

  /** The household's own: changing it, deleting it. */
  private own(one: Ingredient) {
    return html`<div class="card">
      ${this._editing
          ? html`<swizzle-ingredient-form .app=${this.app} .one=${one} @saved=${this.saved} @cancelled=${() => (this._editing = false)}></swizzle-ingredient-form>`
          : html`<div class="actions">
              <button @click=${() => (this._editing = true)}><ha-icon icon="mdi:pencil"></ha-icon>${t("settings.editBar", { name: one.name })}</button>
              <swizzle-delete-button @confirmed=${() => this.discard(one)}></swizzle-delete-button>
            </div>
            <p class="muted">${t("ingredients.deleteHint")}</p>`}
    </div>`;
  }

  private saved = () => {
    this._editing = false;
    this.app.say(t("item.saved"));
  };

  private async discard(one: Ingredient) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteIngredient(hass, one.id))) === undefined) return;
    say(t("item.deleted", { name: one.name }));
    leavePage("bar");
  }

  static styles = [
    shared,
    listStyles,
    stateStyles,
    picStyles,
    leadStyles,
    css`
      .top {
        display: flex;
        gap: 16px;
      }
      .top > div {
        flex: 1;
        min-width: 0;
      }
      .top a {
        color: var(--primary-color);
        display: inline-block;
        padding: 4px 0;
      }
      h2 {
        overflow-wrap: anywhere;
      }
      p {
        margin: 0 0 4px;
        overflow-wrap: anywhere;
      }
      h3 {
        margin: 0 0 4px;
        font-size: 17px;
        font-weight: 500;
      }
      .list h3 {
        padding: 16px 16px 8px;
        margin: 0;
      }
      h4 {
        margin: 12px 0 0;
        font-size: 14px;
        font-weight: 500;
        color: var(--secondary-text-color);
      }
      .pills {
        display: flex;
        flex-wrap: wrap;
        gap: 0 8px;
      }
      .in {
        margin: 0;
        padding: 0 16px 12px;
      }
      .row + .in {
        padding-top: 12px;
        border-top: 1px solid var(--divider-color);
      }
      .more {
        width: 100%;
        border: 0;
        border-top: 1px solid var(--divider-color);
        border-radius: 0;
        min-height: 48px;
      }
      .actions {
        margin-bottom: 8px;
      }
      .button ha-icon,
      button ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-ingredient-view", IngredientView);
