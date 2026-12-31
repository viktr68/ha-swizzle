// The Settings tab: bars, places, the user's own ingredients, swaps, who may only look, and files.

import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { api, GLASSES, MEASURES, WEIGHTS, type Bar, type Place } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./access-card";
import "./phones-card";
import "./delete-button";
import "./files-card";
import { guestHostApi, type GuestStatus } from "./guest/host-api.ts";
import "./guest-card";
import { t } from "./i18n/index.ts";
import { inUse, type Ingredient } from "./model";
import { follow, toPath } from "./nav";
import { shared } from "./styles";
import "./temperature";
import { setSwaps } from "./swap-form";
import { parseAmount, showNumber, toMl, toStep } from "./units";

/** Icons for a bar. A short list: what a home bar looks like, inside and out. */
const ICONS = ["glass-cocktail", "cart", "glass-wine", "beer", "bottle-wine", "cupboard", "fridge", "sofa", "grill", "umbrella-beach", "pool", "home"].map((name) => `mdi:${name}`);

const NEW = "new";
/** What a scale can say, as scale.py reads it. */
const SCALE_UNITS = ["g", "kg", "oz", "lb"];

/** What a to-do list says when things can be added to it, as shopping.py reads it. */
const CAN_ADD = 1;

class SettingsView extends LitElement {
  static properties = { app: { attribute: false }, _open: { state: true }, _icon: { state: true }, _guest: { state: true } };
  app!: App;
  /** The bar whose form is open: its id, or "new". */
  _open = "";
  _icon = ICONS[0];
  /** The guest pages that are on. */
  _guest?: GuestStatus<unknown>;

  protected willUpdate(changed: PropertyValues) {
    if (changed.has("app") && this.app.canEdit) void this.loadGuest();
  }
  private async loadGuest() {
    // Not through `run`, which gets the data again and so ends up here once more.
    this._guest = await guestHostApi.status(this.app.hass).catch(() => this._guest);
  }

  render() {
    const { data, catalog, canEdit } = this.app;
    const own = toPath("bar", "ingredients", "own");
    const count = catalog.own().length;
    const { locations } = data.settings;
    const labels = toPath("settings", "labels");
    return html`
      <section class="card">
        <h2>${t("settings.bars")}</h2>
        <p class="muted">${t("settings.barsHint")}</p>
        ${data.bars.map((bar) => (this._open === bar.id ? this.barForm(bar) : this.bar(bar)))}
        ${canEdit ? (this._open === NEW ? this.barForm() : html`<button @click=${() => this.edit()}><ha-icon icon="mdi:plus"></ha-icon>${t("settings.addBar")}</button>`) : nothing}
      </section>
      <section class="card">
        <h2>${t("settings.units")}</h2>
        <p class="muted">${t("settings.unitsHint")}</p>
        <div class="choices" role="group" aria-label=${t("settings.units")}>
          ${MEASURES.map(
            (unit) => html`<button aria-pressed=${data.settings.units === unit} ?disabled=${!canEdit} @click=${() => this.app.run(api.saveSettings(this.app.hass, { units: unit }))}>${unit}</button>`,
          )}
        </div>
      </section>
      ${this.shopping()}
      ${this.measuring()}
      <section class="card">
        <h2>${t("settings.places")}</h2>
        <p class="muted">${t("settings.placesHint")} ${t(this.thermometers().length ? "temperature.sensorHint" : "temperature.sensorNone")}</p>
        ${locations.map(
          (place) => html`<div class="line place">
            <input aria-label=${t("settings.placeName")} maxlength="80" ?disabled=${!canEdit} .value=${place.name} @change=${(ev: Event) => this.renamePlace(place, ev.target as HTMLInputElement)} />
            ${canEdit
              ? this.removePlace(place)
              : nothing}
            ${this.thermometer(place)}
          </div>`,
        )}
        ${canEdit
          ? html`<form class="line" @submit=${this.addPlace}>
              <input name="name" required maxlength="80" aria-label=${t("settings.addPlace")} placeholder=${t("settings.addPlace")} />
              <button class="icon" aria-label=${t("settings.addPlace")}><ha-icon icon="mdi:plus"></ha-icon></button>
            </form>`
          : nothing}
      </section>
      <section class="card">
        <h2>${t("settings.own")}</h2>
        <p class="muted">${t("settings.ownHint")}</p>
        <a class="button" href=${own} @click=${(ev: MouseEvent) => follow(ev, own)}><ha-icon icon="mdi:fruit-citrus"></ha-icon>${t("ingredients.title")}${count ? ` (${count})` : ""}</a>
      </section>
      ${this.swaps()}
      <section class="card">
        <h2>${t("labels.title")}</h2>
        <p class="muted">${t("labels.hint")}</p>
        <a class="button" href=${labels} @click=${(ev: MouseEvent) => follow(ev, labels)}><ha-icon icon="mdi:qrcode"></ha-icon>${t("labels.open")}</a>
      </section>
      ${canEdit ? html`<swizzle-guest-card .app=${this.app} .status=${this._guest}></swizzle-guest-card>` : nothing}
      ${canEdit ? html`<swizzle-phones-card .app=${this.app}></swizzle-phones-card>` : nothing}
      ${data.access.admin ? html`<swizzle-access-card .app=${this.app}></swizzle-access-card>` : nothing}
      ${canEdit ? html`<swizzle-files-card .app=${this.app}></swizzle-files-card>` : nothing}
    `;
  }

  /** What the household lets stand in for what (SPEC §5, rule 5). */
  private swaps() {
    const { catalog, canEdit } = this.app;
    const swapped = catalog.swapped();
    if (!canEdit && !swapped.length) return nothing;
    const remove = (one: Ingredient, use: Ingredient) =>
      setSwaps(this.app, one.id, catalog.swaps(one.id).filter((other) => other.id !== use.id).map((other) => other.id), t("swap.removed", { use: use.name, for: catalog.inline(one.id) }));
    return html`<section class="card">
      <h2>${t("swap.settings")}</h2>
      <p class="muted">${t("swap.hint")}</p>
      ${swapped.flatMap((one) =>
        catalog.swaps(one.id).map((use) => {
          const text = t("swap.one", { use: use.name, for: catalog.inline(one.id) });
          return html`<div class="bar">
            <span class="name">${text}</span>
            ${canEdit ? html`<button class="icon" aria-label=${t("settings.removePlace", { name: text })} @click=${() => remove(one, use)}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
          </div>`;
        }),
      )}
      ${canEdit ? html`<swizzle-swap-form .app=${this.app}></swizzle-swap-form>` : nothing}
    </section>`;
  }

  /** Which to-do list things are put on (SPEC §8a), and what is wrong with it when something is. */
  private shopping() {
    const { data, hass, canEdit, run } = this.app;
    const { shopping_list: picked, shopping_low } = data.settings;
    const states = hass.states ?? {};
    const name = (id: string) => String(states[id]?.attributes.friendly_name ?? id);
    const lists = Object.keys(states)
      .filter((id) => id.startsWith("todo.") && Number(states[id].attributes.supported_features) & CAN_ADD)
      .sort((a, b) => name(a).localeCompare(name(b)));
    if (picked && !lists.includes(picked)) lists.unshift(picked);
    const wrong = !picked ? "" : !states[picked] ? "listGone" : states[picked].state === "unavailable" ? "listSilent" : "";
    return html`<section class="card">
      <h2>${t("settings.shopping")}</h2>
      <p class="muted">${t("settings.shoppingHint")}</p>
      <label>${t("settings.list")}
        <select ?disabled=${!canEdit} @change=${(ev: Event) => run(api.saveSettings(hass, { shopping_list: (ev.target as HTMLSelectElement).value || null }))}>
          <option value="" ?selected=${!picked}>${t("common.none")}</option>
          ${lists.map((id) => html`<option value=${id} ?selected=${id === picked}>${name(id)}</option>`)}
        </select>
        ${wrong ? html`<span class="hint bad" role="alert">${t(`settings.${wrong}`)}</span>` : lists.length ? nothing : html`<span class="hint">${t("settings.listNone")}</span>`}
      </label>
      ${picked
        ? html`<label class="check">
            <input type="checkbox" ?disabled=${!canEdit} .checked=${shopping_low} @change=${(ev: Event) => run(api.saveSettings(hass, { shopping_low: (ev.target as HTMLInputElement).checked }))} />
            <span>${t("settings.listLow")}</span>
          </label>`
        : nothing}
    </section>`;
  }

  /** Only for those who keep track of how much is left (SPEC §6a), so folded away until then. */
  private measuring() {
    const { data, hass, canEdit, run } = this.app;
    const { weights, scale, glass_ml, units } = data.settings;
    const states = Object.entries(hass.states ?? {});
    const name = (id: string) => String(states.find(([one]) => one === id)?.[1].attributes.friendly_name ?? id);
    const scales = states
      .filter(([id, { attributes }]) => id.startsWith("sensor.") && (attributes.device_class === "weight" || (!attributes.device_class && SCALE_UNITS.includes(String(attributes.unit_of_measurement)))))
      .map(([id]) => id);
    if (scale && !scales.includes(scale)) scales.unshift(scale);
    return html`<details class="card" ?open=${!!scale || Object.keys(data.weighing).length > 0}>
      <summary>${t("settings.amounts")}</summary>
      <p class="muted">${t("settings.amountsHint")}</p>
      <div class="field">${t("settings.weights")}
        <div class="choices" role="group" aria-label=${t("settings.weights")}>
          ${WEIGHTS.map((unit) => html`<button aria-pressed=${weights === unit} ?disabled=${!canEdit} @click=${() => run(api.saveSettings(hass, { weights: unit }))}>${t(`settings.weight_${unit}`)}</button>`)}
        </div>
      </div>
      <label>${t("settings.scale")}
        <select ?disabled=${!canEdit} @change=${(ev: Event) => run(api.saveSettings(hass, { scale: (ev.target as HTMLSelectElement).value || null }))}>
          <option value="" ?selected=${!scale}>${t("common.none")}</option>
          ${scales.map((id) => html`<option value=${id} ?selected=${id === scale}>${name(id)}</option>`)}
        </select>
        <span class="hint">${t(scales.length ? "settings.scaleHint" : "settings.scaleNone")}</span>
      </label>
      <div class="field">${t("settings.glasses", { unit: units })}
        <div class="pair glasses">
          ${GLASSES.map(
            (glass) => html`<label>${t(`settings.glass_${glass}`)}
              <input inputmode="decimal" autocomplete="off" ?disabled=${!canEdit} .value=${showNumber(toStep(glass_ml[glass], units), "ml")} @change=${(ev: Event) => this.saveGlass(glass, ev.target as HTMLInputElement)} />
            </label>`,
          )}
        </div>
      </div>
    </details>`;
  }

  private async saveGlass(glass: (typeof GLASSES)[number], input: HTMLInputElement) {
    const { data, hass, run } = this.app;
    const { units, glass_ml } = data.settings;
    const typed = parseAmount(input.value);
    const saved = typed !== undefined && (await run(api.saveSettings(hass, { glass_ml: { [glass]: toMl(typed, units) } }))) !== undefined;
    if (!saved) input.value = showNumber(toStep(glass_ml[glass], units), "ml");
  }

  private bar(bar: Bar) {
    const { data, hass, run, canEdit } = this.app;
    const last = !bar.away && inUse(data).length === 1;
    const used = data.items.some((item) => item.bar_id === bar.id);
    // Its guest page goes with it, so then it says so first.
    const sure = this._guest?.pages.some((page) => page.place === bar.id) ? t("settings.pageEnds", { name: bar.name }) : "";
    const putAway = () => run(api.putAway(hass, bar.id, !bar.away));
    return html`<div class="bar">
      <ha-icon .icon=${bar.icon}></ha-icon>
      <span class="name">${bar.name}${bar.away ? html` <span class="muted">· ${t("settings.away")}</span>` : nothing}</span>
      ${canEdit
        ? html`<span class="actions">
            <button aria-label=${t("settings.editBar", { name: bar.name })} class="icon" @click=${() => this.edit(bar)}><ha-icon icon="mdi:pencil"></ha-icon></button>
            ${last
              ? nothing
              : sure
                ? html`<swizzle-delete-button text=${t("settings.putAway")} .sure=${sure} yes=${t("settings.putAway")} @confirmed=${putAway}></swizzle-delete-button>`
                : html`<button @click=${putAway}>${t(bar.away ? "settings.bringBack" : "settings.putAway")}</button>`}
            ${last || used
              ? nothing
              : html`<swizzle-delete-button label=${t("settings.deleteBar", { name: bar.name })} .sure=${sure} @confirmed=${() => run(api.deleteBar(hass, bar.id))}></swizzle-delete-button>`}
          </span>`
        : nothing}
    </div>`;
  }

  private edit(bar?: Bar) {
    this._open = bar?.id ?? NEW;
    this._icon = bar?.icon ?? ICONS[1];
  }

  private barForm(bar?: Bar) {
    const icons = bar && !ICONS.includes(bar.icon) ? [bar.icon, ...ICONS] : ICONS;
    return html`<form class="barform" @submit=${(ev: SubmitEvent) => this.saveBar(ev, bar)}>
      <label>${t("settings.barName")}<input name="name" required maxlength="80" .value=${bar?.name ?? ""} /></label>
      <div class="field">${t("settings.barIcon")}
        <div class="choices icons" role="group" aria-label=${t("settings.barIcon")}>
          ${icons.map(
            (icon) => html`<button type="button" aria-label=${icon.slice(4).replaceAll("-", " ")} aria-pressed=${icon === this._icon} @click=${() => (this._icon = icon)}>
              <ha-icon .icon=${icon}></ha-icon>
            </button>`,
          )}
        </div>
      </div>
      <div class="actions">
        <button class="primary">${t("common.save")}</button>
        <button type="button" @click=${() => (this._open = "")}>${t("common.cancel")}</button>
      </div>
    </form>`;
  }

  private async saveBar(ev: SubmitEvent, bar?: Bar) {
    ev.preventDefault();
    const name = String(new FormData(ev.target as HTMLFormElement).get("name"));
    if (await this.app.run(api.saveBar(this.app.hass, { name, icon: this._icon }, bar?.id))) this._open = "";
  }

  private thermometers(): string[] {
    const states = this.app.hass.states ?? {};
    return Object.keys(states).filter((id) => id.startsWith("sensor.") && states[id].attributes.device_class === "temperature");
  }

  /** Which sensor says how cold it is there, and what it shows (SPEC §6c). */
  private thermometer(place: Place) {
    const { data, canEdit } = this.app;
    const states = this.app.hass.states ?? {};
    const name = (id: string) => String(states[id]?.attributes.friendly_name ?? id);
    const sensors = this.thermometers().sort((a, b) => name(a).localeCompare(name(b)));
    const picked = place.sensor;
    if (picked && !sensors.includes(picked)) sensors.unshift(picked);
    if (!sensors.length) return nothing;
    const bars = new Set(data.items.filter((item) => item.location === place.id && item.bar_id).map((item) => item.bar_id));
    return html`<div class="sensor">
      <select aria-label=${t("temperature.sensor", { place: place.name })} ?disabled=${!canEdit} @change=${(ev: Event) => this.pickSensor(place, ev.target as HTMLSelectElement)}>
        <option value="" ?selected=${!picked}>${t("temperature.noSensor")}</option>
        ${sensors.map((id) => html`<option value=${id} ?selected=${id === picked}>${name(id)}</option>`)}
      </select>
      ${!picked
        ? nothing
        : states[picked]
          ? html`<swizzle-temperature checking .app=${this.app} .place=${place.id}></swizzle-temperature>`
          : html`<span class="hint bad" role="alert">${t("temperature.sensorGone")}</span>`}
      ${picked && bars.size > 1 ? html`<p class="hint">${t("temperature.manyBars")}</p>` : nothing}
    </div>`;
  }

  private async pickSensor(place: Place, select: HTMLSelectElement) {
    const sensor = select.value || null;
    const saved = await this.savePlaces(this.app.data.settings.locations.map((one) => (one.id === place.id ? { ...one, sensor } : one)));
    if (!saved) select.value = place.sensor ?? "";
  }

  private savePlaces(places: Partial<Place>[]) {
    return this.app.run(api.savePlaces(this.app.hass, places));
  }

  /** Things standing there lose their place, so then it asks first. */
  private removePlace(place: Place) {
    const { items, settings } = this.app.data;
    const label = t("settings.removePlace", { name: place.name });
    const remove = () => this.savePlaces(settings.locations.filter((one) => one.id !== place.id));
    return items.some((item) => item.location === place.id)
      ? html`<swizzle-delete-button label=${label} @confirmed=${remove}></swizzle-delete-button>`
      : html`<button class="icon" aria-label=${label} @click=${remove}><ha-icon icon="mdi:close"></ha-icon></button>`;
  }

  private async addPlace(ev: SubmitEvent) {
    ev.preventDefault();
    const form = ev.target as HTMLFormElement;
    const name = String(new FormData(form).get("name"));
    if (await this.savePlaces([...this.app.data.settings.locations, { name }])) form.reset();
  }

  private async renamePlace(place: Place, input: HTMLInputElement) {
    const name = input.value.trim();
    const saved = name && (await this.savePlaces(this.app.data.settings.locations.map((one) => (one.id === place.id ? { ...one, name } : one))));
    if (!saved) input.value = place.name;
  }

  static styles = [
    shared,
    css`
      .hint.bad {
        color: var(--error-color);
      }
      .muted {
        margin: 0 0 12px;
      }
      summary {
        font-size: 20px;
        font-weight: 500;
        min-height: 32px;
        cursor: pointer;
      }
      details .muted {
        margin-top: 4px;
      }
      .glasses {
        margin-top: 8px;
      }
      ha-icon {
        --mdc-icon-size: 22px;
      }
      .bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        padding: 8px 0;
        border-bottom: 1px solid var(--divider-color);
        margin-bottom: 8px;
      }
      .bar .name {
        flex: 1 1 100px;
        overflow-wrap: anywhere;
      }
      .bar .muted {
        margin: 0;
      }
      .icon {
        flex: none;
        width: 44px;
        min-height: 44px;
        padding: 0;
        border-radius: 50%;
      }
      .barform {
        padding: 8px 0 16px;
      }
      .icons {
        margin-top: 6px;
      }
      .icons button {
        width: 44px;
        min-height: 44px;
        padding: 0;
      }
      .line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      .place + .place {
        border-top: 1px solid var(--divider-color);
        padding-top: 8px;
      }
      .sensor {
        flex: 1 1 100%;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
      }
      .sensor select {
        flex: 1 1 200px;
        width: auto;
        min-width: 0;
      }
      .sensor .hint {
        margin: 0;
      }
      .sensor p {
        flex: 1 1 100%;
      }
      .line input {
        flex: 1 1 140px;
        width: auto;
        margin: 0;
      }
    `,
  ];
}
define("swizzle-settings-view", SettingsView);
