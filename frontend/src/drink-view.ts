// A drink's page (SPEC §7): its versions, the recipe, and what makes one version differ from another.

import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { api, STATES } from "./api";
import type { App } from "./app";
import { batchLink, batchRow, inOrder } from "./batch-parts";
import { collectionsOf, collectionsWith } from "./collections.ts";
import { putInCollection } from "./collection-view";
import { define } from "./define";
import "./delete-button";
import { rememberedBar } from "./device.ts";
import { drinkRow, listStyles, forgetVersion, openedVersion, openVersion, originField, pastLine, stateLine, stateStyles, wantMark } from "./drink-parts";
import { howtoStyles, stepList } from "./howto-parts";
import { colon, type Key, t } from "./i18n/index.ts";
import { picStyles } from "./ingredient-pic";
import { moreLike, type Alike } from "./like";
import { follow, leavePage, replacePage, toPath } from "./nav";
import "./share-card";
import "./swap-form";
import { showInLog } from "./log-view";
import "./photos";
import { logDrink, pastPours, pourStyles } from "./pour-parts";
import { glassBlock, lineRows, toolsBlock } from "./recipe-parts";
import { align, amountText, differences, lineName, listOf, placeName, guided, strengthText, type Borrowed, type Drink, type Version } from "./recipes";
import { isStudio } from "./studio.ts";
import { recipeStyles, shared } from "./styles";
import { toolStyles } from "./tool-parts";
import { shown } from "./units";
import type { Line, LineMatch } from "./api";

class DrinkView extends LitElement {
  static properties = { app: { attribute: false }, drinkId: { attribute: false }, versionId: { attribute: false }, _version: { state: true }, _other: { state: true }, _busy: { state: true }, _collecting: { state: true } };
  app!: App;
  drinkId = "";
  /** The version in the address, from a dashboard card. */
  versionId = "";
  _version = "";
  /** The version shown beside it. */
  _other = "";
  _busy = false;
  /** The collections to put it in are shown. */
  _collecting = false;

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("drinkId") && !(changed.has("versionId") && this.versionId)) return;
    // The one that lists and cards show, for who comes from elsewhere. Settled once: it doesn't change under the reader.
    const { book, ready } = this.app;
    const drink = book.drink(this.drinkId);
    const asked = drink?.versions.find((one) => one.id === this.versionId);
    if (asked) openVersion(asked);
    this._version = openedVersion(this.drinkId) || (drink ? ready.drink(drink, ready.pick(rememberedBar())).version.id : "");
    this._other = "";
    this._collecting = false;
  }

  /** From then on it is the drink's page, so back from Make returns to the version picked last. */
  protected updated() {
    if (this.versionId) replacePage(toPath("drinks", "drink", this.drinkId));
  }

  private pick(version: Version) {
    this._version = version.id;
    this._other = "";
    openVersion(version);
  }

  /** What to say of a picture that isn't this version's own photo. */
  private whose({ id, of }: Borrowed, version: Version): string {
    if (!of) return t("photos.ofDrink");
    if (!isStudio(id)) return t("photos.ofVersion", { name: of.name });
    return of === version ? t("photos.studio") : t("photos.studioOf", { name: of.name });
  }

  render() {
    const { book, canEdit, data, hass, log, ready } = this.app;
    const drink = book.drink(this.drinkId);
    if (!drink) return html`<div class="card"><p class="muted">${t("drinks.gone")}</p></div>`;
    const version = drink.versions.find((one) => one.id === this._version) ?? drink.house;
    const lead = book.lead(drink, version);
    const ofDrink = lead?.own === "drink";
    const several = drink.versions.length > 1;
    const choice = ready.pick(rememberedBar());
    const found = ready.version(version.id, choice);
    const have = canEdit ? found.bar.id : undefined;
    const want = ready.want(drink.id);
    const batches = inOrder(data.batches.filter((one) => one.left && one.drink_id === drink.id));
    const riffOf = book.drink(drink.riff_of);
    const riffs = book.riffs(drink.id);
    const collections = collectionsWith(data, drink.id);
    const units = data.settings.units;
    const base = book.version(version.based_on);
    const changes = base ? differences(base, version, book, units) : [];
    const favourite = data.favourites.includes(version.id);
    const make = toPath("drinks", "make", version.id);
    // Not the name it already has here: a Glühwein is "also called" that only in English.
    const also = drink.aliases.filter((alias) => alias.localeCompare(drink.name, undefined, { sensitivity: "base" }) !== 0);
    const pictured = { hass, side: 36, links: true };
    const facts = [t(`method.${version.method}` as Key), t(`ice.${version.ice}` as Key), strengthText(version, book), version.serves > 1 ? `${t("recipe.serves")} ${version.serves}` : ""];
    return html`
      ${drink.hidden
        ? html`<div class="card note"><p>${t("drinks.hiddenNote")}</p>${canEdit ? html`<button class="primary" @click=${() => this.hide(drink, false)}>${t("drinks.show")}</button>` : nothing}</div>`
        : nothing}
      <div class="card">
        ${lead
          ? html`<swizzle-photos
              class="lead"
              .app=${this.app}
              .of=${ofDrink ? "drink" : "version"}
              .idOf=${ofDrink ? drink.id : version.id}
              .ids=${ofDrink ? drink.photo_ids : version.photo_ids}
              .borrowed=${lead.borrowed && { id: lead.id, text: this.whose(lead.borrowed, version) }}
              .large=${true}
              .can=${canEdit}
            ></swizzle-photos>`
          : nothing}
        <h2>${drink.name}</h2>
        <p class="muted">${[...drink.families.map((one) => t(`family.${one}` as Key)), ...drink.occasions.map((one) => t(`occasion.${one}` as Key))].join(" · ")}</p>
        ${drink.origins.length ? html`<p class="muted">${t("drinks.origin")}${colon()} ${listOf(drink.origins.map(placeName))}</p>` : nothing}
        ${also.length ? html`<p class="muted">${t("drinks.alsoCalled", { names: also.join(", ") })}</p>` : nothing}
        ${riffOf ? html`<p class="muted">${t("drinks.riffOf")} ${this.link(riffOf)}</p>` : nothing}
        ${riffs.length ? html`<p class="muted">${t("drinks.riffs")}${colon()} ${riffs.map((one, i) => html`${i ? ", " : ""}${this.link(one)}`)}</p>` : nothing}
        ${collections.length ? html`<p class="muted">${t("collections.title")}${colon()} ${collections.map((one, i) => html`${i ? ", " : ""}${this.link(one, "collection")}`)}</p>` : nothing}
        ${drink.versions.length > 1
          ? html`<div class="choices versions" role="group" aria-label=${t("drinks.which")}>
              ${drink.versions.map(
                (one) => html`<button aria-pressed=${one === version} @click=${() => this.pick(one)}>
                  ${one === drink.house ? html`<ha-icon icon="mdi:home"></ha-icon>` : nothing}${one.name}${data.favourites.includes(one.id) ? html`<ha-icon icon="mdi:heart" role="img" aria-label=${t("drinks.favourite")}></ha-icon>` : nothing}
                </button>`,
              )}
            </div>`
          : nothing}
        ${canEdit || version.photo_ids.some((id) => id !== lead?.id)
          ? html`<swizzle-photos
              .app=${this.app}
              .of=${"version"}
              .idOf=${version.id}
              .ids=${version.photo_ids}
              .above=${lead?.id}
              .text=${several ? t("photos.addToVersion") : ""}
              .can=${canEdit}
            ></swizzle-photos>`
          : nothing}
      </div>

      ${batches.length ? html`<div class="card list">${batches.map((one) => batchRow(this.app, one, choice))}</div>` : nothing}

      <div class="card">
        <div class="top">
          <div>
            <div class="name">
              <h3>${version.name}${drink.versions.length > 1 && version === drink.house ? html` <span class="about">${t("drinks.house")}</span>` : nothing}</h3>
              ${canEdit
                ? html`<button class="heart" aria-label=${`${t("drinks.favourite")}${colon()} ${version.name}`} aria-pressed=${favourite} @click=${() => this.app.run(api.setFavourite(this.app.hass, version.id, !favourite))}>
                    <ha-icon icon=${favourite ? "mdi:heart" : "mdi:heart-outline"}></ha-icon>
                  </button>`
                : favourite
                  ? html`<ha-icon icon="mdi:heart" role="img" aria-label=${t("drinks.favourite")}></ha-icon>`
                  : nothing}
            </div>
            <p class="muted">${facts.filter(Boolean).join(" · ")}</p>
            ${stateLine(this.app, found, choice)}
            ${pastLine(this.app, found)}
          </div>
          ${glassBlock(version, book, 120)}
          <div class="recipe">
            <ul class="lines">${lineRows(version.lines, book, units, 1, { ready, found: found.match.lines, bar: found.bar.id, have }, pictured)}</ul>
            ${version.garnish.length
              ? html`<h4>${t("recipe.garnish")}</h4>
                  <ul class="lines">${lineRows(version.garnish.map((line) => ({ ...line, optional: false })), book, units, 1, { ready, found: found.match.garnish, bar: found.bar.id, have }, pictured)}</ul>`
              : nothing}
          </div>
        </div>
        ${canEdit ? this.offerSwap(version, [...found.match.lines, ...found.match.garnish]) : nothing}
        <div class="actions main">
          <a class="button primary" href=${make} @click=${(ev: MouseEvent) => follow(ev, make)}><ha-icon icon="mdi:glass-cocktail"></ha-icon>${t("drinks.make")}</a>
          <button ?disabled=${this._busy} @click=${() => this.made(version, choice)}><ha-icon icon="mdi:check"></ha-icon>${t("log.madeIt")}</button>
          ${canEdit
            ? html`<button aria-pressed=${!!want} @click=${() => this.toggleWant(drink)}><ha-icon icon=${want ? "mdi:bookmark" : "mdi:bookmark-outline"}></ha-icon>${t(want ? "want.listed" : "want.title")}</button>`
            : want
              ? wantMark()
              : nothing}
          ${canEdit ? batchLink(version, book) : nothing}
          ${canEdit ? html`<button aria-expanded=${this._collecting} @click=${() => (this._collecting = !this._collecting)}><ha-icon icon="mdi:bookmark-multiple-outline"></ha-icon>${t("collections.title")}</button>` : nothing}
          ${canEdit ? this.go("tweak", version.id, t("drinks.tweak")) : nothing}
          ${canEdit && version !== drink.house ? html`<button @click=${() => this.setHouse(version)}>${t("drinks.setHouse")}</button>` : nothing}
        </div>
        ${canEdit && this._collecting ? this.collect(drink) : nothing}
      </div>

      ${base
        ? html`<div class="card">
            <h3>${t("diff.from", { name: base.name })}</h3>
            ${changes.length ? html`<ul class="changes">${changes.map((change) => html`<li>${change}</li>`)}</ul>` : html`<p class="muted">${t("diff.none")}</p>`}
          </div>`
        : nothing}

      <div class="card">
        <h3>${t("recipe.steps")}</h3>
        ${toolsBlock(version, book, 40)}
        ${stepList(guided(version, book, units))}
        ${version.notes ? html`<h4>${t("recipe.notes")}</h4><p class="notes">${version.notes}</p>` : nothing}
        ${version.source || version.by
          ? html`<p class="muted source">${[version.source, version.by ? t("drinks.by", { name: version.by }) : ""].filter(Boolean).join(" · ")}</p>`
          : nothing}
      </div>

      ${pastPours(this.app, log.ofDrink(drink.id), `drink:${drink.id}`, showInLog)}

      ${drink.versions.length > 1 ? this.compare(drink, version) : nothing}

      ${this.alike(drink, choice)}

      ${(canEdit && several) || drink.photo_ids.some((id) => id !== lead?.id)
        ? html`<div class="card">
            <swizzle-photos .app=${this.app} .of=${"drink"} .idOf=${drink.id} .ids=${drink.photo_ids} .above=${lead?.id} .text=${t("photos.addToDrink")} .can=${canEdit}></swizzle-photos>
            ${several ? html`<p class="muted">${t("photos.drinkHint")}</p>` : nothing}
          </div>`
        : nothing}

      <swizzle-share-card .app=${this.app} .drink=${drink} .version=${version}></swizzle-share-card>

      ${canEdit
        ? html`<div class="card">
            ${drink.builtin ? html`${this.occasions(drink)}${originField(this.app, drink.origins, (origins) => this.setOrigins(drink, origins), this._busy)}` : nothing}
            <label class="check">
              <input type="checkbox" .checked=${live(drink.off_menu)} @change=${(ev: Event) => this.offMenu(drink, (ev.target as HTMLInputElement).checked)} />
              <span>${t("menus.offMenu")}<span class="hint">${t("menus.offMenuHint")}</span></span>
            </label>
            <div class="actions">
            ${version.builtin ? nothing : this.go("version", version.id, t("drinks.editVersion"))}
            ${version.builtin || drink.versions.length === 1
              ? nothing
              : html`<swizzle-delete-button text=${t("drinks.deleteVersion")} @confirmed=${() => this.deleteVersion(version)}></swizzle-delete-button>`}
            ${drink.builtin
              ? drink.hidden
                ? nothing
                : html`<button @click=${() => this.hide(drink, true)}>${t("drinks.hide")}</button>`
              : html`${this.go("edit", drink.id, t("drinks.editDrink"))}
                  <swizzle-delete-button text=${t("drinks.deleteDrink")} @confirmed=${() => this.deleteDrink(drink)}></swizzle-delete-button>`}
            </div>
          </div>`
        : nothing}
    `;
  }

  /** Where the household says a built-in drink is from. */
  private async setOrigins(drink: Drink, origins: string[]) {
    this._busy = true;
    await this.app.run(api.setOrigins(this.app.hass, drink.id, origins));
    this._busy = false;
  }

  /** When the household serves a built-in drink. On one of their own it is in the form. */
  private occasions(drink: Drink) {
    const { book, hass, run } = this.app;
    const put = async (occasions: string[]) => {
      this._busy = true; // the next tap starts from what this one saved
      await run(api.setOccasions(hass, drink.id, occasions));
      this._busy = false;
    };
    return html`<div class="field">${t("edit.occasions")}
      <div class="choices occasions" role="group" aria-label=${t("edit.occasions")}>
        ${book.lists.occasions.map((one) => {
          const on = drink.occasions.includes(one);
          return html`<button type="button" aria-pressed=${on} ?disabled=${this._busy} @click=${() => put(on ? drink.occasions.filter((other) => other !== one) : [...drink.occasions, one])}>${t(`occasion.${one}` as Key)}</button>`;
        })}
      </div>
    </div>`;
  }

  /** What is ready comes first; among those, what is most like it. */
  private alike(drink: Drink, choice: string) {
    const { book, ready } = this.app;
    const state = ({ one }: Alike<Drink>) => STATES.indexOf(ready.drink(one, choice).match.state);
    const some = moreLike(drink, book).sort((a, b) => state(a) - state(b));
    return some.length
      ? html`<div class="card list alike"><h3>${t("like.title")}</h3>${some.map(({ one, why }) => drinkRow(this.app, one, choice, { why }))}</div>`
      : nothing;
  }

  /** Something is missing: the user may say that something else will do, from now on (SPEC §5). */
  private offerSwap(version: Version, found: (LineMatch | null)[]) {
    const lines = [...version.lines, ...version.garnish];
    const of = [...new Set(lines.filter((_, i) => ["missing", "not_enough"].includes(found[i]?.how ?? "")).map((line) => line.ingredient_id))];
    if (!of.length) return nothing;
    return html`<details class="allow">
      <summary>${t("swap.offer")}</summary>
      <p class="muted">${t("swap.offerHint")}</p>
      <swizzle-swap-form .app=${this.app} .of=${of}></swizzle-swap-form>
    </details>`;
  }

  private async made(version: Version, choice: string) {
    this._busy = true;
    await logDrink(this.app, version, choice);
    this._busy = false;
  }

  /** Every collection, with those it is in marked. A tap puts it in or takes it out. */
  private collect(drink: Drink) {
    const add = toPath("drinks", "collection-edit", "new", drink.id);
    return html`<div class="choices collect" role="group" aria-label=${t("collections.title")}>
      ${collectionsOf(this.app.data).map((one) => {
        const inside = one.drink_ids.includes(drink.id);
        return html`<button aria-pressed=${inside} @click=${() => putInCollection(this.app, one, drink, !inside)}>${one.name}</button>`;
      })}
      <a class="button" href=${add} @click=${(ev: MouseEvent) => follow(ev, add)}><ha-icon icon="mdi:plus"></ha-icon>${t("collections.add")}</a>
    </div>`;
  }

  private link({ id, name }: { id: string; name: string }, page = "drink") {
    const path = toPath("drinks", page, id);
    return html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${name}</a>`;
  }

  private go(page: string, id: string, text: string) {
    const path = toPath("drinks", page, id);
    return html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${text}</a>`;
  }

  /** Two versions side by side, the same ingredient on the same row (SPEC §4). */
  private compare(drink: Drink, version: Version) {
    const { book, catalog, data } = this.app;
    const units = data.settings.units;
    const other = drink.versions.find((one) => one.id === this._other);
    const line = (one?: Line) => (one ? html`${amountText(shown(one, units))} <span class="what">${lineName(one, catalog)}</span>` : "–");
    const rows = (a: Line[], b: Line[]) => align(a, b, catalog).map(({ from, to }) => [line(from), line(to), JSON.stringify(from) === JSON.stringify(to)] as const);
    const fact = (of: (one: Version) => string) => [of(other!), of(version), of(other!) === of(version)] as const;
    return html`<div class="card">
      <label>${t("diff.compare")}
        <select @change=${(ev: Event) => (this._other = (ev.target as HTMLSelectElement).value)}>
          <option value="" ?selected=${!other}>${t("diff.nothing")}</option>
          ${drink.versions.filter((one) => one !== version).map((one) => html`<option value=${one.id} ?selected=${one === other}>${one.name}</option>`)}
        </select>
      </label>
      ${other
        ? html`<table>
            <thead><tr><th scope="col">${other.name}</th><th scope="col">${version.name}</th></tr></thead>
            <tbody>
              ${[
                ...rows(other.lines, version.lines),
                ...rows(other.garnish, version.garnish),
                fact((one) => t(`method.${one.method}` as Key)),
                fact((one) => book.glassName(one.glass, one.glass_text)),
                fact((one) => t(`ice.${one.ice}` as Key)),
                fact((one) => strengthText(one, book)),
              ].map(([a, b, same]) => html`<tr class=${same ? "" : "differs"}><td>${a}</td><td>${b}</td></tr>`)}
            </tbody>
          </table>`
        : nothing}
    </div>`;
  }

  private async toggleWant(drink: Drink) {
    const { hass, run, say, ready } = this.app;
    const want = ready.want(drink.id);
    const done = want ? await run(api.deleteWant(hass, want.id)) : await run(api.addWant(hass, { drink_id: drink.id }));
    if (done !== undefined) say(t(want ? "want.removed" : "want.added", { name: drink.name }));
  }

  private async setHouse(version: Version) {
    const { hass, run, say } = this.app;
    if ((await run(api.setHouse(hass, version.id))) !== undefined) say(t("drinks.houseSet", { name: version.name }));
  }

  private async offMenu(drink: Drink, off: boolean) {
    const { hass, run, say } = this.app;
    if ((await run(api.setOffMenu(hass, drink.id, off))) !== undefined) say(t(off ? "menus.isOff" : "menus.isOnAgain", { name: drink.name }));
  }

  private async hide(drink: Drink, hidden: boolean) {
    const { hass, run, say } = this.app;
    if ((await run(api.hideDrink(hass, drink.id, hidden))) === undefined || !hidden) return;
    say(t("drinks.isHidden", { name: drink.name }), () => run(api.hideDrink(hass, drink.id, false)));
    leavePage("drinks");
  }

  private async deleteVersion(version: Version) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteVersion(hass, version.id))) === undefined) return;
    this._version = "";
    forgetVersion(this.drinkId);
    say(t("drinks.versionDeleted", { name: version.name }));
  }

  private async deleteDrink(drink: Drink) {
    const { hass, run, say } = this.app;
    if ((await run(api.deleteDrink(hass, drink.id))) === undefined) return;
    say(t("drinks.versionDeleted", { name: drink.name }));
    leavePage("drinks");
  }

  static styles = [
    shared,
    recipeStyles,
    howtoStyles,
    toolStyles,
    listStyles,
    stateStyles,
    pourStyles,
    picStyles,
    css`
      .lines .ingredient {
        color: inherit;
        text-decoration: underline;
        text-decoration-color: var(--divider-color);
        text-underline-offset: 3px;
      }
      .occasions,
      .origins:not(:empty) {
        margin-top: 6px;
      }
      .alike h3 {
        margin: 0;
        padding: 16px 16px 8px;
      }
      .name {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .name h3 {
        flex: 1;
        min-width: 0;
      }
      .heart {
        flex: none;
        width: 44px;
        min-height: 44px;
        margin: -8px -8px 0 0;
        padding: 0;
        border: 0;
      }
      .heart ha-icon {
        --mdc-icon-size: 24px;
      }
      swizzle-photos {
        margin-top: 12px;
      }
      swizzle-photos.lead {
        display: block;
        margin: 0 0 12px;
      }
      p {
        margin: 0 0 4px;
      }
      .muted a {
        color: var(--primary-color);
      }
      .versions {
        margin-top: 12px;
      }
      ha-icon {
        --mdc-icon-size: 18px;
      }
      .top .state {
        margin-top: 8px;
      }
      .note p {
        margin-bottom: 12px;
      }
      /* The lines go beside the glass where there is room, else below it, the whole width. */
      .top {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: auto 1fr;
        column-gap: 12px;
      }
      .top .glassblock {
        grid-area: 1 / 2 / span 2;
      }
      @media (max-width: 599px) {
        .top .glassblock {
          grid-area: 1 / 2;
          max-width: 104px;
        }
        .top .glassblock img {
          width: 88px;
          height: 88px;
        }
        .top .recipe {
          grid-column: 1 / -1;
        }
        .lines .amount {
          flex-basis: 72px;
        }
      }
      .main {
        margin-top: 16px;
      }
      .collect {
        margin-top: 12px;
      }
      .collect button {
        overflow-wrap: anywhere;
      }
      .collect .button {
        min-height: 36px;
      }
      .allow {
        margin-top: 12px;
      }
      .allow summary {
        min-height: 32px;
        line-height: 32px;
        font-size: 14px;
        color: var(--primary-color);
        cursor: pointer;
      }
      .allow .muted {
        margin-bottom: 12px;
      }
      .changes {
        margin: 0;
        padding-inline-start: 20px;
      }
      .notes {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .source {
        margin-top: 12px;
      }
      table {
        width: 100%;
        table-layout: fixed;
        border-collapse: collapse;
        font-size: 15px;
      }
      th,
      td {
        text-align: start;
        vertical-align: top;
        padding: 8px 8px 8px 6px;
        border-top: 1px solid var(--divider-color);
        overflow-wrap: anywhere;
      }
      th {
        border-top: 0;
        font-weight: 500;
      }
      td .what {
        display: block;
      }
      .differs td {
        background: color-mix(in srgb, var(--primary-color) 14%, transparent);
      }
    `,
  ];
}
define("swizzle-drink-view", DrinkView);

