// The phones that are told what guests ask for (SPEC §8d). Only for those who can edit, and the server checks that too.

import { LitElement, css, html, nothing } from "lit";
import { api, type OrderPhone } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { pickPhone } from "./phones";
import { shared } from "./styles";

class PhonesCard extends LitElement {
  static properties = { app: { attribute: false }, _phones: { state: true }, _busy: { state: true } };
  app!: App;
  _phones?: OrderPhone[];
  _busy = false;

  protected firstUpdated() {
    void this.load();
  }

  private async load() {
    this._phones = (await this.app.run(api.phones(this.app.hass))) ?? this._phones;
  }

  render() {
    const picked = this.app.data.settings.order_phones;
    return html`<section class="card">
      <h2>${t("settings.phones")}</h2>
      <p class="muted">${t("settings.phonesHint")}</p>
      ${!this._phones
        ? html`<p class="muted">${t("common.loading")}</p>`
        : this._phones.length
          ? this._phones.map(
              (one) => html`<label class="check">
                  <input type="checkbox" ?disabled=${this._busy} .checked=${picked.includes(one.id)} @change=${(ev: Event) => this.set(one.id, ev.target as HTMLInputElement)} />
                  <span>${one.name}</span>
                </label>
                ${one.reachable ? nothing : html`<p class="hint">${t("settings.phoneSilent", { name: one.name })}</p>`}`,
            )
          : html`<p class="muted">${t("settings.phonesNone")}</p>`}
    </section>`;
  }

  private async set(id: string, input: HTMLInputElement) {
    const { hass, run, data } = this.app;
    const order_phones = pickPhone(data.settings.order_phones, this._phones!.map((one) => one.id), id, input.checked);
    this._busy = true;
    const saved = await run(api.saveSettings(hass, { order_phones }));
    this._busy = false;
    if (saved === undefined) {
      input.checked = !input.checked;
      void this.load();
    }
  }

  static styles = [
    shared,
    css`
      p {
        margin: 0 0 12px;
      }
    `,
  ];
}
define("swizzle-phones-card", PhonesCard);
