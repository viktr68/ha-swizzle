// The guest page in Settings (SPEC §7b): the way to it, and whether its link may work from the internet.

import { LitElement, css, html, nothing } from "lit";
import { api } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { guestHostApi, type GuestStatus } from "./guest/host-api.ts";
import { openGuestPage } from "./guest-view";
import { t } from "./i18n/index.ts";
import { shared } from "./styles";

class GuestCard extends LitElement {
  static properties = { app: { attribute: false }, _status: { state: true }, _busy: { state: true } };
  app!: App;
  _status?: GuestStatus<unknown>;
  _busy = false;

  protected firstUpdated() {
    if (this.app.data.access.admin) void this.load();
  }

  private async load() {
    this._status = (await this.app.run(guestHostApi.status(this.app.hass))) ?? this._status;
  }

  render() {
    const status = this._status;
    return html`<section class="card">
      <h2>${t("guestHost.title")}</h2>
      <p class="muted">${t("guestHost.settingsHint")}</p>
      <button @click=${() => openGuestPage()}><ha-icon icon="mdi:qrcode"></ha-icon>${t("guestHost.open")}</button>
      ${status
        ? html`<label class="check">
              <input type="checkbox" ?disabled=${this._busy} .checked=${status.remote_allowed} @change=${(ev: Event) => this.allow(ev.target as HTMLInputElement)} />
              <span>${t("guestHost.remoteCheck")}<span class="hint">${t("guestHost.remoteText")}</span></span>
            </label>
            <p class="hint">${t("guestHost.proxyText")}</p>
            ${status.remote_address ? nothing : html`<p class="hint">${t("guestHost.noRemote")}</p>`}`
        : nothing}
    </section>`;
  }

  /** Only an admin sees it, and the server checks that too. */
  private async allow(input: HTMLInputElement) {
    this._busy = true;
    if ((await this.app.run(api.saveSettings(this.app.hass, { guest_remote: input.checked }))) === undefined) input.checked = !input.checked;
    await this.load();
    this._busy = false;
  }

  static styles = [
    shared,
    css`
      p {
        margin: 0 0 12px;
      }
      .check {
        margin: 16px 0 8px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-guest-card", GuestCard);
