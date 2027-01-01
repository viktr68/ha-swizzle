// Adding a drink, saving a tweak as a new version, and changing either (SPEC §3, §4). A built-in
// version is never changed: its form is always for a new version based on it.

import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { api, MEASURES, type DrinkFields, type Line, type Measure, type Pour, type VersionFields } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { openVersion, originField } from "./drink-parts";
import { showGlass } from "./glass-view";
import { t, type Key } from "./i18n/index.ts";
import { chosen, ingredientOptions } from "./ingredient-select";
import { fold, itemName, type Ingredient } from "./model";
import { leavePage, replacePage, toPath } from "./nav";
import { glassOptions } from "./recipe-parts";
import { differences, lineName, OTHER, type Drink, type Version } from "./recipes";
import { recipeStyles, shared } from "./styles";
import { converted, entered, entry, hasAmount, parseAmount, withUnit, type Entry } from "./units";

/** add: a new drink. tweak: a new version from the one given. version: change it. edit: the drink's own fields.
 * change: what was done differently one time, for a pour. keep: that as a new version. */
const MODES = ["add", "tweak", "version", "edit", "change", "keep"] as const;
type Mode = (typeof MODES)[number];
export const isForm = (page: string | undefined): page is Mode => MODES.includes(page as Mode);

type Part = "lines" | "garnish";
/** The unit is the one shown; the one to save can be another (`entered`). */
interface Draft extends Omit<Line, "amount" | "unit">, Entry {
  key: number;
  /** Everything else about the line is shown. */
  open: boolean;
}
let nextKey = 1;

class RecipeForm extends LitElement {
  static properties = {
    app: { attribute: false },
    mode: { attribute: false },
    recordId: { attribute: false },
    _lines: { state: true },
    _garnish: { state: true },
    _fields: { state: true },
    _drink: { state: true },
    _measure: { state: true },
    _pick: { state: true },
    _query: { state: true },
    _own: { state: true },
    _busy: { state: true },
  };
  app!: App;
  mode: Mode = "add";
  recordId = "";
  _lines: Draft[] = [];
  _garnish: Draft[] = [];
  _fields!: Omit<VersionFields, Part>;
  _drink!: DrinkFields;
  /** What the lines are shown in. For the moment: it isn't saved. */
  _measure!: Measure;
  /** Which list the search for an ingredient is open in, and the line it is for when one is swapped. */
  _pick?: { part: Part; key?: number };
  _query = "";
  _own = false;
  _busy = false;

  private get version(): Version | undefined {
    if (this.pour) return this.app.book.version(this.pour.version_id);
    return this.mode === "tweak" || this.mode === "version" ? this.app.book.version(this.recordId) : undefined;
  }
  private get pour(): Pour | undefined {
    return this.mode === "change" || this.mode === "keep" ? this.app.log.pour(this.recordId) : undefined;
  }
  private get drink(): Drink | undefined {
    if (this.pour) return this.app.book.drink(this.pour.drink_id);
    return this.app.book.drink(this.mode === "edit" ? this.recordId : (this.version?.drink_id ?? null));
  }

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("mode") && !changed.has("recordId")) return;
    const { version, drink, pour } = this;
    const made = pour?.changes ?? version;
    this._measure = this.app.data.settings.units;
    const draft = ({ amount, unit, ...rest }: Line): Draft => ({ ...rest, ...entry({ amount, unit }, this._measure), key: nextKey++, open: false });
    this._lines = (made?.lines ?? []).map(draft);
    this._garnish = (made?.garnish ?? []).map(draft);
    this._fields = {
      name: this.mode === "version" ? (version?.name ?? "") : this.mode === "add" ? t("edit.firstVersion") : "",
      source: this.mode === "version" ? (version?.source ?? null) : null,
      method: version?.method ?? "shake",
      glass: version?.glass ?? "coupe",
      glass_text: version?.glass_text ?? null,
      ice: version?.ice ?? "none",
      serves: version?.serves ?? 1,
      notes: version?.notes ?? null,
    };
    this._drink = { name: drink?.name ?? "", aliases: drink?.aliases ?? [], families: drink?.families ?? [], occasions: drink?.occasions ?? [], origins: drink?.origins ?? [], riff_of: drink?.riff_of ?? null };
    this._pick = undefined;
  }

  render() {
    const { mode, drink, version, pour } = this;
    const gone = (mode === "change" && !(pour && (pour.changes || version) && this.app.log.canChange(pour))) || (mode === "keep" && !(pour && drink)) || (mode === "edit" && (!drink || drink.builtin)) || (mode === "tweak" && !version) || (mode === "version" && (!version || version.builtin));
    if (gone) return html`<div class="card"><p class="muted">${t("drinks.gone")}</p></div>`;
    const title = mode === "change" ? t("edit.howMade", { name: this.app.log.name(pour!) }) : mode === "keep" ? t("edit.newVersion", { name: drink!.name }) : mode === "add" ? t("edit.newDrink") : mode === "tweak" ? t("edit.newVersion", { name: drink!.name }) : t("edit.editDrink", { name: mode === "edit" ? drink!.name : version!.name });
    return html`<form @submit=${this.save} @keydown=${this.enter}>
      <div class="card">
        <h2>${title}</h2>
        ${mode === "tweak" ? html`<p class="muted">${t("edit.basedOn", { name: version!.name })}</p>` : nothing}
        ${mode === "add" || mode === "edit" ? this.drinkFields() : nothing}
        ${mode === "change" ? html`<p class="muted">${t("edit.howMadeHint")}</p>` : nothing}
        ${mode === "edit" || mode === "change" ? nothing : html`<label>${t("edit.versionName")}
          <input required maxlength="80" placeholder=${t("edit.versionHint")} .value=${this._fields.name} @input=${(ev: Event) => this.put({ name: (ev.target as HTMLInputElement).value })} />
        </label>`}
      </div>
      ${mode === "edit" ? nothing : this.versionFields()}
      <div class="actions end">
        <button class="primary" ?disabled=${this._busy || (mode !== "edit" && !this._lines.length)}>${t(mode === "add" || mode === "edit" ? "edit.saveDrink" : mode === "change" ? "common.save" : "edit.save")}</button>
        <button type="button" @click=${() => leavePage(mode === "change" ? "log" : "drinks")}>${t("common.cancel")}</button>
      </div>
    </form>`;
  }

  /** Enter in a field on the way through a long form doesn't send it off half done. */
  private enter = (ev: KeyboardEvent) => {
    if (ev.key === "Enter" && ev.composedPath()[0] instanceof HTMLInputElement) ev.preventDefault();
  };

  private put(change: Partial<RecipeForm["_fields"]>) {
    this._fields = { ...this._fields, ...change };
  }

  private drinkFields() {
    const drink = this._drink;
    const put = (change: Partial<DrinkFields>) => (this._drink = { ...this._drink, ...change });
    const { book } = this.app;
    return html`
      <label>${t("edit.name")}<input required maxlength="80" .value=${drink.name} @input=${(ev: Event) => put({ name: (ev.target as HTMLInputElement).value })} /></label>
      <label>${t("edit.aliases")}<input maxlength="400" .value=${drink.aliases.join(", ")} @change=${(ev: Event) =>
        put({ aliases: [...new Set((ev.target as HTMLInputElement).value.split(",").map((one) => one.trim().slice(0, 80)).filter(Boolean))].slice(0, 20) })} /></label>
      <div class="field">${t("edit.families")}
        <div class="choices families" role="group" aria-label=${t("edit.families")}>
          ${book.lists.families.map((one) => {
            const on = drink.families.includes(one);
            return html`<button type="button" aria-pressed=${on} @click=${() => put({ families: on ? drink.families.filter((other) => other !== one) : [...drink.families, one] })}>${t(`family.${one}` as Key)}</button>`;
          })}
        </div>
      </div>
      <div class="field">${t("edit.occasions")}
        <div class="choices families" role="group" aria-label=${t("edit.occasions")}>
          ${book.lists.occasions.map((one) => {
            const on = drink.occasions.includes(one);
            return html`<button type="button" aria-pressed=${on} @click=${() => put({ occasions: on ? drink.occasions.filter((other) => other !== one) : [...drink.occasions, one] })}>${t(`occasion.${one}` as Key)}</button>`;
          })}
        </div>
      </div>
      ${originField(this.app, drink.origins, (origins) => put({ origins }))}
      <label>${t("edit.riffOf")}
        <select @change=${(ev: Event) => put({ riff_of: (ev.target as HTMLSelectElement).value || null })}>
          <option value="">${t("common.none")}</option>
          ${book.drinks.filter((one) => this.mode === "add" || one.id !== this.recordId).map((one) => html`<option value=${one.id} ?selected=${one.id === drink.riff_of}>${one.name}</option>`)}
        </select>
      </label>`;
  }

  private versionFields() {
    const { book } = this.app;
    const { _fields: fields } = this;
    const select = (key: "method" | "ice", options: string[], label: string) => html`<label>${label}
      <select @change=${(ev: Event) => this.put({ [key]: (ev.target as HTMLSelectElement).value })}>
        ${options.map((one) => html`<option value=${one} ?selected=${one === fields[key]}>${t(`${key}.${one}` as Key)}</option>`)}
      </select>
    </label>`;
    const changes = this.changes();
    return html`
      <div class="card">
        <div class="top">
          <h3>${t("recipe.ingredients")}</h3>
          <div class="choices" role="group" aria-label=${t("recipe.measure")}>
            ${MEASURES.map((unit) => html`<button type="button" aria-pressed=${unit === this._measure} @click=${() => this.measureIn(unit)}>${unit}</button>`)}
          </div>
        </div>
        ${this.rows("lines", this._lines)}
        <h3 class="next">${t("recipe.garnish")}</h3>
        ${this.rows("garnish", this._garnish)}
      </div>
      ${this.mode === "change" ? nothing : html`<div class="card">
        <div class="pair">${select("method", book.lists.methods, t("recipe.method"))}${select("ice", book.lists.ice, t("recipe.ice"))}</div>
        <div class="glassfield">
          ${showGlass(fields.glass, 96)}
          <label>${t("recipe.glass")}
            <select @change=${(ev: Event) => this.put({ glass: (ev.target as HTMLSelectElement).value })}>${glassOptions(book, fields.glass)}</select>
          </label>
        </div>
        ${fields.glass === OTHER
          ? html`<label>${t("edit.glassText")}<input required maxlength="80" .value=${fields.glass_text ?? ""} @input=${(ev: Event) => this.put({ glass_text: (ev.target as HTMLInputElement).value })} /></label>`
          : nothing}
        <div class="pair">
          <label>${t("recipe.serves")}<input type="number" inputmode="numeric" required min="1" max="100" .value=${String(fields.serves)} @change=${(ev: Event) => this.put({ serves: Number((ev.target as HTMLInputElement).value) })} /></label>
          <label>${t("edit.source")}<input maxlength="200" placeholder=${t("edit.sourceHint")} .value=${fields.source ?? ""} @input=${(ev: Event) => this.put({ source: (ev.target as HTMLInputElement).value || null })} /></label>
        </div>
        <label>${t("recipe.notes")}<textarea rows="3" maxlength="5000" .value=${fields.notes ?? ""} @input=${(ev: Event) => this.put({ notes: (ev.target as HTMLTextAreaElement).value || null })}></textarea></label>
      </div>`}
      ${changes?.length
        ? html`<div class="card"><h3>${t("edit.changes")}</h3><ul class="changes">${changes.map((change) => html`<li>${change}</li>`)}</ul></div>`
        : nothing}`;
  }

  /** What differs so far from the version it starts from. */
  private changes(): string[] | undefined {
    const { book } = this.app;
    const base = this.mode === "tweak" || this.pour ? this.version : book.version(this.version?.based_on ?? null);
    return base && differences(base, { ...base, ...this.values() }, book, this._measure);
  }

  /** The version as it stands. */
  private values(): VersionFields {
    const line = ({ key: _key, open: _open, text, unit, written, ...rest }: Draft): Line => ({ ...rest, ...entered({ text, unit, written }), note: rest.note?.trim() || null });
    return { ...this._fields, glass_text: this._fields.glass === OTHER ? this._fields.glass_text : null, lines: this._lines.map(line), garnish: this._garnish.map(line) };
  }

  // --- The lines ---

  private set(part: Part, lines: Draft[]) {
    if (part === "lines") this._lines = lines;
    else this._garnish = lines;
  }
  private list(part: Part): Draft[] {
    return part === "lines" ? this._lines : this._garnish;
  }
  private change(part: Part, key: number, change: Partial<Draft>) {
    this.set(part, this.list(part).map((line) => (line.key === key ? { ...line, ...change } : line)));
  }

  /** All the lines in another measure. */
  private measureIn(measure: Measure) {
    // `written` is named, since an entry without one has to clear it.
    const line = (one: Draft): Draft => ({ ...one, written: undefined, ...converted(one, measure) });
    this._measure = measure;
    this._lines = this._lines.map(line);
    this._garnish = this._garnish.map(line);
  }

  private rows(part: Part, lines: Draft[]) {
    return html`${repeat(lines, (line) => line.key, (line, i) => this.row(part, line, i))}
      ${this._pick?.part === part && this._pick.key === undefined
        ? this.picker()
        : html`<button type="button" class="add" @click=${() => this.openPicker({ part })}><ha-icon icon="mdi:plus"></ha-icon>${t(part === "lines" ? "edit.addLine" : "edit.addGarnish")}</button>`}`;
  }

  private row(part: Part, line: Draft, index: number) {
    const { catalog, book, data } = this.app;
    const name = lineName({ ...line, amount: parseAmount(line.text) ?? 1 }, catalog);
    const change = (values: Partial<Draft>) => this.change(part, line.key, values);
    // Bottles that this line could name: what it is, or anything below that in the tree.
    const bottles = data.items.filter((item) => item.id === line.item_id || (!item.unmixed && catalog.line(item.ingredient_id).some((one) => one.id === line.ingredient_id)));
    // The unit is set with .selected: the attribute no longer counts once one was picked by hand, and the switch changes it too.
    return html`<div class="line">
      <div class="first">
        <button type="button" class="swap" aria-label=${t("edit.swap", { name })} @click=${() => this.openPicker({ part, key: line.key })}>${name}<ha-icon icon="mdi:swap-horizontal"></ha-icon></button>
        <button type="button" class="icon" aria-expanded=${line.open} aria-label=${t("edit.more", { name })} @click=${() => change({ open: !line.open })}><ha-icon icon="mdi:dots-horizontal"></ha-icon></button>
        <button type="button" class="icon" aria-label=${t("edit.remove", { name })} @click=${() => this.set(part, this.list(part).filter((one) => one !== line))}><ha-icon icon="mdi:close"></ha-icon></button>
      </div>
      ${this._pick?.part === part && this._pick.key === line.key ? this.picker() : nothing}
      <div class="measure">
        ${hasAmount(line.unit)
          ? html`<input class="amount" inputmode="decimal" required autocomplete="off" aria-label=${`${t("edit.amount")}: ${name}`} .value=${line.text}
              @input=${(ev: Event) => {
                const input = ev.target as HTMLInputElement;
                input.setCustomValidity(!input.value.trim() || parseAmount(input.value) !== undefined ? "" : t("edit.badAmount"));
                change({ text: input.value, written: undefined });
              }} />`
          : nothing}
        <select aria-label=${`${t("edit.unit")}: ${name}`} @change=${(ev: Event) => change({ written: undefined, ...withUnit(line, (ev.target as HTMLSelectElement).value) })}>
          ${book.lists.units.map((unit) => html`<option value=${unit} .selected=${unit === line.unit}>${t(`unitName.${unit}` as Key)}</option>`)}
        </select>
      </div>
      ${line.open
        ? html`<div class="rest">
            <label>${t("edit.how")}
              <select @change=${(ev: Event) => change({ how: (ev.target as HTMLSelectElement).value || null })}>
                <option value="">${t("how.none")}</option>
                ${book.lists.hows.map((how) => html`<option value=${how} ?selected=${how === line.how}>${t(`how.${how}` as Key)}</option>`)}
              </select>
            </label>
            ${bottles.length
              ? html`<label>${t("edit.bottle")}
                  <select @change=${(ev: Event) => change({ item_id: (ev.target as HTMLSelectElement).value || null })}>
                    <option value="">${t("edit.anyBottle")}</option>
                    ${bottles.map((item) => html`<option value=${item.id} ?selected=${item.id === line.item_id}>${itemName(item, catalog)}</option>`)}
                  </select>
                </label>`
              : nothing}
            <label>${t("edit.note")}<input maxlength="80" .value=${line.note ?? ""} @input=${(ev: Event) => change({ note: (ev.target as HTMLInputElement).value })} /></label>
            <label class="check"><input type="checkbox" .checked=${line.optional} @change=${(ev: Event) => change({ optional: (ev.target as HTMLInputElement).checked })} />${t("edit.optional")}</label>
            ${index ? html`<button type="button" @click=${() => this.moveUp(part, index)}>${t("edit.up")}</button>` : nothing}
          </div>`
        : nothing}
    </div>`;
  }

  private moveUp(part: Part, index: number) {
    const lines = [...this.list(part)];
    [lines[index - 1], lines[index]] = [lines[index], lines[index - 1]];
    this.set(part, lines);
  }

  // --- Finding an ingredient ---

  private openPicker(pick: RecipeForm["_pick"]) {
    this._pick = pick;
    this._query = "";
    this._own = false;
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLInputElement>(".picker input")?.focus());
  }

  private picker() {
    const { catalog } = this.app;
    const typed = this._query.trim();
    const found = catalog.search(typed).slice(0, 30);
    return html`<div class="picker">
      <input type="search" autocomplete="off" aria-label=${t("edit.pick")} placeholder=${t("edit.pick")} .value=${this._query}
        @input=${(ev: Event) => {
          this._query = (ev.target as HTMLInputElement).value;
          this._own = false;
        }}
        @keydown=${(ev: KeyboardEvent) => {
          if (ev.key === "Enter" && found.length) this.picked(found[0].one);
          if (ev.key === "Escape") this._pick = undefined;
        }} />
      ${found.length
        ? html`<div class="found">${found.map(
            ({ one, alias }) => html`<button type="button" @click=${() => this.picked(one)}>
              <span>${one.name}</span><span class="about">${[...catalog.above(one.id), ...(alias ? [alias] : [])].join(" › ")}</span>
            </button>`,
          )}</div>`
        : nothing}
      ${typed && !found.some(({ one }) => fold(one.name) === fold(typed))
        ? this._own
          ? html`<label>${t("add.ownUnder")}
              <select @change=${(ev: Event) => this.addOwn(typed, (ev.target as HTMLSelectElement).value)}>${ingredientOptions(catalog, "", true)}</select>
              <span class="hint">${t("add.ownHint")}</span>
            </label>`
          : html`<button type="button" @click=${() => (this._own = true)}><ha-icon icon="mdi:plus"></ha-icon>${t("add.own", { name: typed })}</button>`
        : nothing}
      <button type="button" @click=${() => (this._pick = undefined)}>${t("common.cancel")}</button>
    </div>`;
  }

  /** `under` is what the user's own ingredient is closest to. */
  private async addOwn(name: string, under: string) {
    const made = await this.app.run(api.saveIngredient(this.app.hass, { name, ...chosen(under) }));
    if (made) this.picked({ id: made.id, kind: made.kind });
  }

  private picked(one: Pick<Ingredient, "id" | "kind">) {
    const { part, key } = this._pick!;
    this._pick = undefined;
    if (key !== undefined) {
      this.change(part, key, { ingredient_id: one.id, item_id: null });
      return;
    }
    const garnish = part === "garnish";
    const unit = one.kind === "bitters" ? "dash" : one.kind === "fresh" ? (garnish ? "slice" : "piece") : one.kind === "pantry" ? "piece" : this._measure;
    const line: Draft = { ingredient_id: one.id, unit, how: null, optional: garnish, item_id: null, note: null, key: nextKey++, text: garnish ? "1" : "", open: false };
    this.set(part, [...this.list(part), line]);
    void this.updateComplete.then(() => {
      const inputs = this.renderRoot.querySelectorAll<HTMLInputElement>("input.amount");
      inputs[garnish ? inputs.length - 1 : this._lines.filter((other) => hasAmount(other.unit)).length - 1]?.focus();
    });
  }

  // --- Saving ---

  private async save(ev: SubmitEvent) {
    ev.preventDefault();
    if (this._busy) return;
    const { hass, run, say } = this.app;
    const { mode, drink, version } = this;
    this._busy = true;
    const values = this.values();
    if (mode === "add") {
      const made = await run(api.addDrink(hass, this._drink, values));
      if (made) {
        say(t("edit.saved", { name: made.name }));
        replacePage(toPath("drinks", "drink", made.id));
      }
    } else if (mode === "edit") {
      if (await run(api.saveDrink(hass, drink!.id, this._drink))) {
        say(t("edit.saved", { name: this._drink.name }));
        leavePage("drinks");
      }
    } else if (mode === "change") {
      const { lines, garnish } = values;
      if (await run(api.savePour(hass, this.recordId, { changes: { lines, garnish } }))) {
        say(t("item.saved"));
        leavePage("log");
      }
    } else if (mode === "keep") {
      const saved = await run(api.addVersion(hass, drink!.id, version?.id ?? null, values, this.recordId));
      if (saved) {
        openVersion(saved);
        say(t("edit.saved", { name: saved.name }));
        replacePage(toPath("drinks", "drink", saved.drink_id));
      }
    } else {
      const saved = await run(mode === "tweak" ? api.addVersion(hass, drink!.id, version!.id, values) : api.saveVersion(hass, version!.id, values));
      if (saved) {
        openVersion(saved); // the drink's page then shows it
        say(t("edit.saved", { name: saved.name }));
        leavePage("drinks");
      }
    }
    this._busy = false;
  }

  static styles = [
    shared,
    recipeStyles,
    css`
      h2 {
        margin-bottom: 8px;
      }
      p {
        margin: 0 0 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      .families {
        margin-top: 6px;
      }
      .top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .top h3 {
        margin: 0;
      }
      .next {
        margin-top: 20px;
      }
      .line {
        padding: 10px 0;
        border-bottom: 1px solid var(--divider-color);
      }
      .first {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .swap {
        flex: 1;
        min-width: 0;
        justify-content: flex-start;
        padding: 0 4px;
        border: 0;
        border-radius: 8px;
        font-size: 16px;
        text-align: start;
        color: var(--primary-text-color);
        overflow-wrap: anywhere;
      }
      .swap ha-icon {
        color: var(--secondary-text-color);
      }
      .icon {
        flex: none;
        width: 44px;
        min-height: 44px;
        padding: 0;
        border: 0;
        color: var(--secondary-text-color);
      }
      .measure {
        display: flex;
        gap: 8px;
      }
      .measure input {
        flex: 0 0 96px;
        width: 96px;
      }
      .measure select {
        flex: 1;
        max-width: 220px;
      }
      .rest {
        padding-top: 12px;
      }
      .add {
        margin-top: 12px;
      }
      .picker {
        margin: 8px 0;
        padding: 12px;
        border-radius: 8px;
        background: var(--secondary-background-color);
      }
      .picker input {
        margin: 0 0 8px;
        background: var(--card-background-color);
      }
      .picker label {
        margin-top: 8px;
      }
      .found {
        max-height: 300px;
        overflow-y: auto;
        margin-bottom: 8px;
      }
      .found button {
        display: flex;
        width: 100%;
        min-height: 44px;
        justify-content: space-between;
        border: 0;
        border-radius: 0;
        text-align: start;
        color: var(--primary-text-color);
      }
      .glassfield {
        display: flex;
        align-items: flex-end;
        gap: 12px;
      }
      .glassfield img {
        margin-bottom: 14px;
      }
      .glassfield label {
        flex: 1;
        min-width: 0;
      }
      .changes {
        margin: 0;
        padding-inline-start: 20px;
      }
      .end {
        margin: 0 4px;
      }
    `,
  ];
}
define("swizzle-recipe-form", RecipeForm);
