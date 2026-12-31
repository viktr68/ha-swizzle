// The A drink card (SPEC §7a): one recipe, such as the house drink of the week.

import { css, html, nothing } from "lit";
import { offer, SwizzleCard, SwizzleCardEditor, type Home } from "./card-base";
import { on, type DrinkConfig } from "./card-options.ts";
import { define } from "./define";
import { pastLine, stateLine, stateStyles } from "./drink-parts";
import { t } from "./i18n/index.ts";
import { byName } from "./model";
import { follow, toPath } from "./nav";
import "./photo";
import { glassBlock, lineRows } from "./recipe-parts";
import { steps, strengthText, type Drink } from "./recipes";
import { isStudio } from "./studio.ts";
import { recipeStyles } from "./styles";

class DrinkCard extends SwizzleCard<DrinkConfig> {
  static getConfigElement = () => document.createElement("swizzle-drink-card-editor");
  static getStubConfig = (): Partial<DrinkConfig> => ({ drink: "negroni" });

  getCardSize() {
    return 5;
  }

  /** A recipe needs the width: beside another card its lines break in the middle of words. */
  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  private drink(home: Home): Drink | undefined {
    return this._config!.drink ? home.book.drink(this._config!.drink) : undefined;
  }

  protected heading(home: Home) {
    const drink = this.drink(home);
    return { title: drink?.name ?? t("card.drinkName"), path: drink ? toPath("drinks", "drink", drink.id) : toPath("drinks") };
  }

  protected body(home: Home, choice: string) {
    const { book, data, ready } = home;
    const drink = this.drink(home);
    if (!drink) return html`<p class="muted">${t(this._config!.drink ? "card.drinkGone" : "card.drinkPick")}</p>`;
    // A version that was deleted since leaves the house version.
    const version = drink.versions.find((one) => one.id === this._config!.version) ?? drink.house;
    const found = ready.version(version.id, choice);
    const measure = data.settings.units;
    const make = toPath("drinks", "make", version.id);
    const strength = strengthText(version, book);
    const photo = book.photo(version);
    return html`
      ${photo ? html`<swizzle-photo .hass=${this.hass} .photoId=${photo} .small=${false} .sides=${isStudio(photo)}></swizzle-photo>` : nothing}
      <div class="top">
        <div class="about-it">
          ${drink.versions.length > 1 ? html`<div class="muted">${version.name}</div>` : nothing}
          ${strength ? html`<div class="muted">${strength}</div>` : nothing}
          ${stateLine(home, found, choice)}
          ${pastLine(home, found)}
        </div>
        ${glassBlock(version, book, 88)}
      </div>
      ${on(this._config!.show_ingredients)
        ? html`<ul class="lines">${lineRows(version.lines, book, measure)}</ul>
            ${version.garnish.length ? html`<h3>${t("recipe.garnish")}</h3><ul class="lines">${lineRows(version.garnish, book, measure)}</ul>` : nothing}`
        : nothing}
      ${this._config!.show_steps
        ? html`<h3>${t("recipe.steps")}</h3><ol class="steps">${steps(version, book, measure).map((step) => html`<li>${step}</li>`)}</ol>`
        : nothing}
      <a class="make" href=${make} @click=${(ev: MouseEvent) => follow(ev, make)}>${t("drinks.make")}</a>
    `;
  }

  static styles = [
    recipeStyles,
    stateStyles,
    SwizzleCard.styles,
    css`
      swizzle-photo {
        /* Wide enough for a photo taken upright to keep its glass. */
        aspect-ratio: 4 / 3;
        max-height: 340px;
        width: 100%;
        margin-bottom: 12px;
      }
      .top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 8px 12px;
      }
      .about-it {
        flex: 1 1 130px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .lines .amount {
        flex-basis: 64px;
      }
      .make {
        display: inline-flex;
        align-items: center;
        min-height: 40px;
        margin-top: 12px;
        padding: 0 18px;
        border-radius: 20px;
        font-size: 14px;
        font-weight: 500;
        text-decoration: none;
        background: var(--primary-color);
        color: var(--text-primary-color);
      }
    `,
  ];
}

class DrinkCardEditor extends SwizzleCardEditor<DrinkConfig> {
  protected fields({ book }: Home) {
    const drinks = book.drinks.filter((drink) => !drink.hidden || drink.id === this._config!.drink).sort(byName);
    const versions = book.drink(this._config!.drink ?? "")?.versions ?? [];
    return html`
      ${this.select("drink", "card.drink", [["", t("card.drinkNone")], ...drinks.map((one): [string, string] => [one.id, one.name])])}
      ${versions.length > 1 ? this.select("version", "card.version", [["", t("card.versionHouse")], ...versions.map((one): [string, string] => [one.id, one.name])]) : nothing}
      ${this.check("show_ingredients", "card.showIngredients")}
      ${this.check("show_steps", "card.showSteps", false)}
    `;
  }

  /** Another drink has other versions. */
  protected change(key: keyof DrinkConfig & string, value: unknown) {
    if (key === "drink" && this._config!.version) {
      const { version: _gone, ...rest } = this._config!;
      this._config = rest;
    }
    super.change(key, value);
  }
}

define("swizzle-drink-card", DrinkCard);
define("swizzle-drink-card-editor", DrinkCardEditor);
offer("swizzle-drink-card", "card.drinkName", "card.drinkAbout");
