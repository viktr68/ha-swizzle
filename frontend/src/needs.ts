// What so many drinks take and what to buy for them (SPEC §7e): on a menu's page, and for an evening that is prepared.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import type { Buy, Need, Needs } from "./api";
import type { App } from "./app";
import { canBatch } from "./batch.ts";
import { define } from "./define";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { ingredientPic, picStyles } from "./ingredient-pic";
import { haveOf, needText } from "./menus";
import { itemName } from "./model";
import { follow, toPath } from "./nav";
import { buyKey, buyText, iceText, leftText, wantedOf } from "./plans.ts";
import { amountText, listOf } from "./recipes";
import { addToList, hasList } from "./shopping-list";
import { shared } from "./styles";
import { fromMl } from "./units.ts";

const ICE = "ice";

class NeedsList extends LitElement {
  static properties = { app: { attribute: false }, question: { attribute: false }, barId: { attribute: false }, ask: { attribute: false }, _needs: { state: true }, _ticks: { state: true } };
  app!: App;
  /** What is asked, in a form that can be compared: it is worked out again when this changes, or something in the bar. */
  question = "";
  barId = "";
  ask!: () => Promise<Needs>;
  _needs?: Needs;
  /** What was ticked or unticked by hand. */
  _ticks: Record<string, boolean> = {};
  private asked = 0;

  protected updated(changed: PropertyValues) {
    if (changed.has("app") || changed.has("question")) void this.load();
  }

  private async load() {
    const turn = ++this.asked;
    let needs: Needs | undefined;
    try {
      needs = await this.ask();
    } catch (err) {
      await this.app.run(Promise.reject(err));
    }
    if (needs && turn === this.asked) this._needs = needs;
  }

  render() {
    if (!this._needs) return html`<p class="muted">${t("common.loading")}</p>`;
    const { needs, buy, bottled, ahead, make, ice_g } = this._needs;
    const { book, catalog, data } = this.app;
    if (!needs.length && !buy.length && !bottled.length) return html`<p class="muted">${t("menus.nothing")}</p>`;
    const away = needs.filter((one) => haveOf(one.state) === "elsewhere");
    const there = needs.filter((one) => haveOf(one.state) === "there");
    const juice = make.filter((one) => catalog.get(one.ingredient_id)?.kind === "juice");
    const before = make.filter((one) => !juice.includes(one));
    const mixes = ahead.filter((one) => canBatch(book.version(one.version_id)!, catalog));
    return html`
      <div role="status">${this.toBuy(buy)}</div>
      ${away.length ? html`<h3>${t("menus.have_elsewhere")}</h3><ul>${away.map((one) => this.need(one))}</ul>` : nothing}
      ${bottled.length
        ? html`<h3>${t("plan.bottled")}</h3>
            <ul>${bottled.map((one) => this.row(toPath("drinks", "batch", one.batch_id), this.named(one.version_id), t("log.drinks", { count: one.servings })))}</ul>`
        : nothing}
      ${mixes.length || before.length || ice_g
        ? html`<h3>${t("plan.ahead")}</h3>
            <ul>
              ${mixes.map((one) => this.row(this.app.canEdit ? toPath("drinks", "mix", one.version_id, String(one.servings), this.barId) : "", t("plan.batch", { name: this.named(one.version_id) }), t("log.drinks", { count: one.servings })))}
              ${before.map((one) => this.made(one))}
              ${ice_g ? this.row("", t("plan.ice"), t("plan.about", { amount: iceText(ice_g, data.settings.weights) })) : nothing}
            </ul>`
        : nothing}
      ${juice.length ? html`<h3>${t("plan.onTheDay")}</h3><ul>${juice.map((one) => this.made(one))}</ul>` : nothing}
      ${there.length
        ? html`<details><summary>${t("menus.have_there")} <span class="muted">${there.length}</span></summary>
            <p class="muted">${t("plan.thereHint")}</p>
            <ul>${there.map((one) => this.need(one))}</ul>
          </details>`
        : nothing}
    `;
  }

  private named(versionId: string): string {
    const { book, ready } = this.app;
    const version = book.version(versionId);
    if (!version) return "";
    const drink = book.drink(version.drink_id)!;
    return version === drink.house ? drink.name : ready.versionName(version);
  }

  // --- To buy ---------------------------------------------------------------------

  private ticked = (buy: Buy): boolean => this._ticks[buyKey(buy)] ?? !buy.maybe;

  private toBuy(buy: Buy[]) {
    const { app } = this;
    if (!buy.length) return html`<h3>${t("menus.have_buy")}</h3><p class="muted">${t("plan.buyNone")}</p>`;
    const chosen = buy.filter(this.ticked);
    const list = hasList(app);
    return html`<h3>${t("menus.have_buy")}</h3>
      <ul class="buy">${buy.map((one) => this.buy(one, list))}</ul>
      ${list
        ? html`<button class="primary" ?disabled=${!chosen.length} @click=${() => addToList(app, wantedOf(chosen, app.data))}><ha-icon icon="mdi:cart-plus"></ha-icon>${t("plan.add", { count: chosen.length })}</button>`
        : app.canEdit
          ? html`<p class="muted">${t("plan.noList")}</p>`
          : nothing}`;
  }

  private buy(buy: Buy, list: boolean) {
    const { app } = this;
    const { catalog, data } = app;
    const item = data.items.find((one) => one.id === buy.item_id);
    const left = leftText(buy, data);
    const about = [
      buy.versions.length ? t("plan.for", { list: listOf(buy.versions.map((id) => this.named(id))) }) : "",
      buy.optional ? t("menus.optional") : "",
      left ? t("plan.left", { amount: left }) : "",
      buy.maybe ? t(buy.ingredient_id === ICE ? "plan.muchIce" : "plan.low") : "",
    ];
    const inside = html`${ingredientPic(app.hass, catalog, buy.ingredient_id, IN_LIST, item?.photo_ids[0])}
      <span class="thing"><span>${item ? itemName(item, catalog) : catalog.name(buy.ingredient_id)}</span><span class="muted">${about.filter(Boolean).join(" · ")}</span></span>
      <span class="amount">${buyText(buy, data)}</span>`;
    return list
      ? html`<li><label class="tick"><input type="checkbox" .checked=${live(this.ticked(buy))} @change=${(ev: Event) => (this._ticks = { ...this._ticks, [buyKey(buy)]: (ev.target as HTMLInputElement).checked })} />${inside}</label></li>`
      : html`<li>${inside}</li>`;
  }

  // --- What there is, and what to make ----------------------------------------------

  private need(need: Need) {
    const { catalog, data, ready } = this.app;
    const item = data.items.find((one) => one.id === need.item_id);
    const about = [need.state ? ready.line(need.state, need.ingredient_id) : "", need.past ? t("plan.past") : ""].filter(Boolean).join(" · ");
    return html`<li>
      <span class="thing"><span>${item ? itemName(item, catalog) : catalog.name(need.ingredient_id)}</span>${about ? html`<span class="muted">${about}</span>` : nothing}</span>
      <span class="amount">${needText(need, data)}</span>
    </li>`;
  }

  private row(path: string, name: string, amount: string) {
    return html`<li><span class="thing">${path ? html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${name}</a>` : name}</span><span class="amount">${amount}</span></li>`;
  }

  private made({ ingredient_id, ml }: Needs["make"][number]) {
    const { catalog, data, ready } = this.app;
    const unit = data.settings.units;
    return html`<li>
      <span class="thing"><span>${catalog.name(ingredient_id)}</span><span class="muted">${ready.made(ingredient_id)}</span></span>
      <span class="amount">${amountText({ amount: fromMl(ml, unit), unit })}</span>
    </li>`;
  }

  static styles = [
    shared,
    picStyles,
    css`
      h3 {
        margin: 20px 0 4px;
        font-size: 17px;
        font-weight: 500;
      }
      div:first-child > h3 {
        margin-top: 0;
      }
      p {
        margin: 0 0 8px;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li,
      .tick {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      li {
        padding: 6px 0;
      }
      li + li {
        border-top: 1px solid var(--divider-color);
      }
      .tick {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: inherit;
        color: inherit;
        cursor: pointer;
      }
      .tick input {
        flex: none;
        width: 20px;
        height: 20px;
        margin: 0;
        accent-color: var(--primary-color);
      }
      .thing {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow-wrap: anywhere;
      }
      .thing .muted {
        font-size: 13px;
      }
      .thing a {
        color: var(--primary-color);
      }
      .amount {
        flex: none;
        max-width: 45%;
        text-align: end;
        font-weight: 500;
      }
      button {
        margin-top: 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      summary {
        margin-top: 16px;
        min-height: 32px;
        line-height: 32px;
        font-size: 17px;
        font-weight: 500;
        cursor: pointer;
      }
    `,
  ];
}
define("swizzle-needs", NeedsList);
