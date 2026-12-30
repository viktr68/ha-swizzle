// How much is left in a bottle (SPEC §6a), for those who want to know: typed, by eye, or weighed.

import { LitElement, css, html, nothing, svg, type PropertyValues } from "lit";
import { api, type Item, type Weighed } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { language, t } from "./i18n/index.ts";
import { itemName, stock } from "./model";
import { amountText } from "./recipes";
import { shared } from "./styles";
import { fromGrams, fromMl, parseAmount, showNumber, toGrams, toMl } from "./units";

/** A bottle's outline, and where what is in it begins and ends. */
const BOTTLE = "M24 4h12v26c0 8 14 12 14 26v78q0 6-6 6H16q-6 0-6-6V56c0-14 14-18 14-26z";
const [FULL, EMPTY] = [34, 140];

class AmountCard extends LitElement {
  static properties = {
    app: { attribute: false },
    item: { attribute: false },
    _left: { state: true },
    _typed: { state: true },
    _weight: { state: true },
    _what: { state: true },
    _askOut: { state: true },
    _busy: { state: true },
  };
  app!: App;
  item!: Item;
  /** In ml, while it is being set. Undefined: as it is stored. */
  _left?: number;
  _typed?: string;
  _weight = "";
  _what?: Weighed;
  /** It weighs what the empty bottle does. */
  _askOut = false;
  _busy = false;
  private _of = "";

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("item") || this._of === this.item.id + this.item.amount_at) return;
    this._of = this.item.id + this.item.amount_at;
    this._left = this._typed = undefined;
  }

  render() {
    const { item } = this;
    const { canEdit, data } = this.app;
    const size = item.size_ml;
    if (!canEdit && !size) return nothing;
    const counted = item.count !== null;
    // Never in the way of anyone who doesn't want it.
    return html`<details class="card" ?open=${!!size && !counted}>
      <summary>${t(counted ? "amount.sizeTitle" : "amount.title")}</summary>
      ${size ? nothing : html`<p class="muted">${t(counted ? "amount.sizeHintCounted" : "amount.hint")}</p>`}
      ${canEdit ? this.sizeForm(size) : nothing}
      ${size && !counted ? html`${this.level(size)}${canEdit ? this.scale(size, data.settings.weights) : nothing}` : nothing}
    </details>`;
  }

  /** Bottles say ml or cl on them, whatever the household measures drinks in. */
  private get sizeUnit(): "ml" | "cl" {
    return this.app.data.settings.units === "cl" ? "cl" : "ml";
  }

  private sizeForm(size: number | null) {
    const unit = this.sizeUnit;
    return html`<form class="line" @submit=${this.saveSize}>
      <label>${t(this.item.count !== null ? "amount.sizeEach" : "amount.size", { unit })}
        <input name="size" inputmode="decimal" autocomplete="off" placeholder=${unit === "cl" ? "70" : "700"} .value=${size ? showNumber(toMl(size, "ml") / (unit === "cl" ? 10 : 1), unit) : ""} />
      </label>
      <button ?disabled=${this._busy}>${t("common.save")}</button>
    </form>`;
  }

  private level(size: number) {
    const { canEdit, data } = this.app;
    const unit = data.settings.units;
    const left = this._left ?? this.item.remaining_ml;
    const share = left === null ? 0 : Math.min(left / size, 1);
    const text = left === null ? t("amount.unknown") : t("amount.of", { left: this.much(left), size: this.much(size) });
    const top = EMPTY - (EMPTY - FULL) * share;
    return html`<div class="level">
      <svg viewBox="0 0 60 144" width="75" height="180" aria-hidden="true">
        ${svg`<clipPath id="in"><path d=${BOTTLE} /></clipPath>
          <rect x="0" y=${top} width="60" height=${144 - top} fill="var(--primary-color)" fill-opacity="0.4" clip-path="url(#in)" />
          <path d=${BOTTLE} fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" />`}
      </svg>
      <div>
        <p class="left" role="status">${text}</p>
        ${canEdit
          ? html`<label>${t("amount.byEye")}
                <input type="range" min="0" max="10" step="1" .value=${String(Math.round(share * 10))} aria-valuetext=${text}
                  @input=${(ev: Event) => this.set((Number((ev.target as HTMLInputElement).value) / 10) * size)} />
              </label>
              <form class="line" @submit=${this.saveLeft}>
                <label>${t("amount.typed", { unit })}
                  <input inputmode="decimal" autocomplete="off" .value=${this._typed ?? (left === null ? "" : showNumber(fromMl(left, unit), "ml"))} @input=${this.type} />
                </label>
                <button class="primary" ?disabled=${this._busy || this._left === undefined}>${t("common.save")}</button>
              </form>
              ${this.item.remaining_ml === null ? nothing : html`<button @click=${this.stop}>${t("amount.stop")}</button>`}`
          : nothing}
      </div>
    </div>`;
  }

  private much(ml: number): string {
    const unit = this.app.data.settings.units;
    return amountText({ amount: fromMl(ml, unit), unit });
  }
  private set(ml: number) {
    this._left = ml;
    this._typed = undefined;
  }
  private type = (ev: Event) => {
    const input = ev.target as HTMLInputElement;
    const typed = input.value.trim();
    // Nothing left is an answer too.
    const amount = Number(typed.replace(",", ".")) === 0 && typed ? 0 : parseAmount(typed);
    this._typed = input.value;
    this._left = amount === undefined ? undefined : toMl(amount, this.app.data.settings.units);
  };

  private scale(size: number, weights: "g" | "oz") {
    const { data, catalog } = this.app;
    const known = data.weighing[this.item.id];
    const what = this._what ?? (known?.empty_g != null ? "now" : "new");
    const weight = (grams: number) => t(weights === "g" ? "amount.grams" : "amount.ounces", { n: showNumber(fromGrams(grams, weights), "ml") });
    const ways: Weighed[] = ["now", "new", "empty"];
    return html`<h3>${t("amount.weigh")}</h3>
      <p class="muted">
        ${known?.empty_g != null
          ? t(this.item.empty_g !== null ? "amount.emptyKnown" : "amount.emptyWorkedOut", { weight: weight(known.empty_g) })
          : t("amount.emptyUnknown")}
      </p>
      <div class="choices" role="group" aria-label=${t("amount.which")}>
        ${ways.map((one) => html`<button aria-pressed=${one === what} @click=${() => this.choose(one)}>${t(`amount.${one}`)}</button>`)}
      </div>
      <form class="line" @submit=${(ev: Event) => this.weigh(ev, what)}>
        <label>${t(weights === "g" ? "amount.shownGrams" : "amount.shownOunces")}
          <input name="weight" inputmode="decimal" autocomplete="off" required .value=${this._weight} @input=${(ev: Event) => this.weightTyped((ev.target as HTMLInputElement).value)} />
        </label>
        ${data.settings.scale ? html`<button type="button" ?disabled=${this._busy} @click=${this.read}><ha-icon icon="mdi:scale"></ha-icon>${t("amount.read")}</button>` : nothing}
        <button class="primary" ?disabled=${this._busy}>${t("common.save")}</button>
      </form>
      ${this._askOut
        ? html`<div class="ask" role="alert">
            <p>${t("amount.looksEmpty")}</p>
            <div class="actions">
              <button class="primary" @click=${this.markOut}>${t("amount.markOut")}</button>
              <button @click=${() => (this._askOut = false)}>${t("common.cancel")}</button>
            </div>
          </div>`
        : nothing}
      <p class="muted">${t("amount.alike")}</p>
      ${known
        ? html`<details class="more">
            <summary>${t("amount.density")}</summary>
            <p class="muted">${t("amount.densityHint", { name: catalog.name(this.item.ingredient_id) })}</p>
            <form class="line" @submit=${this.saveDensity}>
              <label>${t("amount.perMl")}<input name="density" inputmode="decimal" autocomplete="off" .value=${known.density.toLocaleString(language(), { maximumFractionDigits: 3 })} /></label>
              <button ?disabled=${this._busy}>${t("common.save")}</button>
              ${this.ownDensity === undefined ? nothing : html`<button type="button" ?disabled=${this._busy} @click=${() => this.density(null)}>${t("amount.densityUsual")}</button>`}
            </form>
          </details>`
        : nothing}`;
  }

  private get ownDensity(): number | undefined {
    const id = this.item.ingredient_id;
    return this.app.data.ingredient_overrides.find((one) => one.id === id)?.density;
  }

  private choose(what: Weighed) {
    this._what = what;
    this._askOut = false;
  }
  private weightTyped(text: string) {
    this._weight = text;
    this._askOut = false;
  }

  /** Does it, and says what it came to, with an undo that puts everything back as it was. */
  private async change(change: Promise<Item>, refused?: (key: string) => boolean): Promise<boolean> {
    const { hass, run, say, catalog } = this.app;
    const { empty_g, full_g } = this.item;
    const before = { ...stock(this.item), empty_g, full_g };
    this._busy = true;
    const now = await run(change, refused);
    this._busy = false;
    if (!now) return false;
    this._left = this._typed = undefined;
    const name = itemName(now, catalog);
    const text = now.status === "out" ? t("bar.statusSet", { name, status: t("bar.out") }) : now.remaining_ml !== null ? t("amount.nowLeft", { name, amount: this.much(now.remaining_ml) }) : t("item.saved");
    say(text, () => void run(api.saveItem(hass, now.id, before)));
    return true;
  }

  private saveSize = async (ev: SubmitEvent) => {
    ev.preventDefault();
    const input = (ev.target as HTMLFormElement).elements.namedItem("size") as HTMLInputElement;
    const typed = input.value.trim();
    const size = parseAmount(typed);
    if (typed && size === undefined) return this.bad(input);
    await this.change(api.saveItem(this.app.hass, this.item.id, { size_ml: size === undefined ? null : toMl(size, this.sizeUnit) }));
  };

  private saveLeft = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._left !== undefined) await this.change(api.setAmount(this.app.hass, this.item.id, this._left));
  };
  private stop = () => this.change(api.saveItem(this.app.hass, this.item.id, { remaining_ml: null }));
  private markOut = async () => {
    if (await this.change(api.setStatus(this.app.hass, this.item.id, "out"))) this.weightTyped("");
  };

  private async weigh(ev: Event, what: Weighed) {
    ev.preventDefault();
    const n = parseAmount(this._weight);
    if (n === undefined) return this.bad((ev.target as HTMLFormElement).elements.namedItem("weight") as HTMLInputElement);
    const empty = (key: string) => key === "looks_empty" && (this._askOut = true);
    if (await this.change(api.weigh(this.app.hass, this.item.id, toGrams(n, this.app.data.settings.weights), what), empty)) {
      this._weight = "";
      this._what = undefined;
    }
  }

  /** Only when asked to (SPEC §6a). */
  private read = async () => {
    const { hass, data, run } = this.app;
    const read = await run(api.readScale(hass));
    if (read) this.weightTyped(showNumber(fromGrams(read.grams, data.settings.weights), "ml"));
  };

  private saveDensity = async (ev: SubmitEvent) => {
    ev.preventDefault();
    const input = (ev.target as HTMLFormElement).elements.namedItem("density") as HTMLInputElement;
    const n = parseAmount(input.value);
    if (n === undefined) return this.bad(input);
    await this.density(n);
  };
  private async density(n: number | null) {
    const { hass, run, say } = this.app;
    this._busy = true;
    const done = await run(api.setDensity(hass, this.item.ingredient_id, n));
    this._busy = false;
    if (done !== undefined) say(t("item.saved"));
  }

  private bad(input: HTMLInputElement) {
    input.setCustomValidity(t("edit.badAmount"));
    input.reportValidity();
    input.addEventListener("input", () => input.setCustomValidity(""), { once: true });
  }

  static styles = [
    shared,
    css`
      summary {
        font-size: 17px;
        font-weight: 500;
        min-height: 28px;
        cursor: pointer;
      }
      .more summary {
        font-size: 14px;
        color: var(--secondary-text-color);
        line-height: 40px;
      }
      p {
        margin: 8px 0;
      }
      h3 {
        margin: 20px 0 0;
        font-size: 16px;
        font-weight: 500;
      }
      .line {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 8px;
        margin: 12px 0;
      }
      .line label {
        flex: 1 1 130px;
        max-width: 260px;
        margin: 0;
      }
      .line button {
        min-height: 44px;
      }
      .level {
        display: flex;
        gap: 16px;
        align-items: flex-start;
        margin-top: 8px;
      }
      .level svg {
        flex: none;
      }
      .level > div {
        flex: 1;
        min-width: 0;
      }
      .left {
        font-size: 18px;
        margin: 0 0 8px;
      }
      input[type="range"] {
        padding: 0;
        border: 0;
        background: none;
        accent-color: var(--primary-color);
      }
      .ask {
        border: 1px solid var(--primary-color);
        border-radius: 8px;
        padding: 4px 12px 12px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-amount-card", AmountCard);
