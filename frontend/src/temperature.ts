// How cold it is where something stands (SPEC §6c). Small elements of their own: they follow the sensors, and the
// screen around them is left as it is. Without a figure they show nothing.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import type { Item } from "./api";
import type { App } from "./app";
import { freezerText } from "./batch.ts";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { canFreeze, degrees, degreesOf, rangeText, suits } from "./serving.ts";
import { shared } from "./styles";
import { followTemperatures, type Places } from "./temperatures.ts";

abstract class AtPlace extends LitElement {
  static properties = { app: { attribute: false }, place: { attribute: false }, _at: { state: true }, _asked: { state: true } };
  app!: App;
  /** By id; none: nowhere in particular. */
  place: string | null = null;
  /** In °C. */
  _at?: number;
  /** Whether the server has said what there is. */
  _asked = false;
  private _places: Places;
  private _stop?: () => void;

  connectedCallback() {
    super.connectedCallback();
    const connection = this.app?.hass.connection;
    if (connection) this._stop = followTemperatures(connection, (places) => ((this._places = places), this.look()));
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this._stop?.();
    this._stop = undefined;
  }
  protected willUpdate(changed: PropertyValues) {
    if (changed.has("place")) this.look();
  }
  private look() {
    this._at = this.place ? this._places?.[this.place] : undefined;
    this._asked = !!this._places;
  }
  protected get unit() {
    return degreesOf(this.app.hass);
  }
}

/** The figure at a place: "4 °C". `checking`: also says when there is none, for Settings. */
class PlaceTemperature extends AtPlace {
  static properties = { ...AtPlace.properties, checking: { type: Boolean } };
  checking = false;

  render() {
    if (this._at !== undefined) return html`<span class="figure"><ha-icon icon="mdi:thermometer"></ha-icon>${degrees(this._at, this.unit)}</span>`;
    return this.checking && this._asked ? html`<span class="muted">${t("temperature.silent")}</span>` : nothing;
  }
  static styles = [
    shared,
    css`
      :host {
        display: inline;
        color: inherit;
      }
      .figure {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        vertical-align: bottom;
        white-space: nowrap;
      }
      ha-icon {
        display: flex;
        --mdc-icon-size: 1.1em;
      }
    `,
  ];
}
define("swizzle-temperature", PlaceTemperature);

/** What to say of one thing: a short line in a list, or, as a `card`, all there is to say on its own page. */
class ItemTemperature extends AtPlace {
  static properties = { ...AtPlace.properties, item: { attribute: false }, card: { type: Boolean } };
  item!: Item;
  card = false;

  render() {
    const at = this._at;
    if (at === undefined) return nothing;
    const { catalog, data } = this.app;
    const range = this.item.serve ? catalog.serves(this.item.ingredient_id) : null;
    const how = range && suits(range, at);
    const figure = degrees(at, this.unit);
    if (!this.card) return html`<span class="muted">${how && how !== "right" ? `${figure} · ${t(`temperature.${how}`)}` : figure}</span>`;
    const place = data.settings.locations.find((one) => one.id === this.place)?.name;
    const cold = how === "cold" || how === "bit_cold";
    return html`<div class="card">
      <p><ha-icon icon="mdi:thermometer"></ha-icon><span><strong>${figure}</strong>${how ? ` · ${t(`temperature.${how}`)}` : ""}${place ? html` <span class="muted">${place}</span>` : nothing}</span></p>
      ${range && how ? html`<p>${t("temperature.best", { range: rangeText(range, this.unit) })} ${how === "right" ? nothing : t(cold ? "temperature.takeOut" : "temperature.chill")}</p>` : nothing}
      ${this.item.serve && canFreeze(this.item, at, catalog) ? html`<p>${t("temperature.freezes")}</p>` : nothing}
      <p class="muted">${t("temperature.air")}</p>
    </div>`;
  }
  static styles = [
    shared,
    css`
      p {
        margin: 0 0 6px;
      }
      p:last-child {
        margin: 0;
      }
      p:first-child {
        display: flex;
        gap: 8px;
        font-size: 17px;
      }
      ha-icon {
        flex: none;
        --mdc-icon-size: 22px;
        color: var(--secondary-text-color);
      }
      :host(:not([card])) .muted {
        font-size: 13px;
      }
    `,
  ];
}
define("swizzle-item-temperature", ItemTemperature);

/** How strong a batch is and what the freezer does to it (SPEC §7d), for the real temperature when there is one. */
class FreezerAdvice extends AtPlace {
  static properties = { ...AtPlace.properties, abv: { attribute: false } };
  abv?: number;

  render() {
    const { strength, advice } = freezerText(this.abv, this._at === undefined ? undefined : { at: this._at, unit: this.unit });
    return html`<p><ha-icon icon="mdi:snowflake"></ha-icon><span>${[strength, advice].filter(Boolean).join(" · ")}</span></p>`;
  }
  static styles = [
    shared,
    css`
      p {
        display: flex;
        gap: 8px;
        margin: 12px 0 0;
      }
      ha-icon {
        flex: none;
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-freezer-advice", FreezerAdvice);
