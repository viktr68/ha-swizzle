// The guest pages in Settings (SPEC §7b): the way to them, where one is on, and whether a link may work from the internet.

import { LitElement, css, html, nothing } from "lit";
import { api } from "./api";
import type { App } from "./app";
import { define } from "./define";
import type { GuestStatus } from "./guest/host-api.ts";
import { openGuestPage } from "./guest-view";
import { t } from "./i18n/index.ts";
import { listOf } from "./recipes.ts";
import { shared } from "./styles";

class GuestCard extends LitElement {
  static properties = { app: { attribute: false }, status: { attribute: false }, _busy: { state: true } };
  app!: App;
  /** Asked for by the settings, which need it too. */
  status?: GuestStatus<unknown>;
  _busy = false;

  render() {
    const { status } = this;
    const { access, bars } = this.app.data;
    const on = bars.filter((bar) => status?.pages.some((page) => page.place === bar.id)).map((bar) => bar.name);
    return html`<section class="card">
      <h2>${t("guestHost.title")}</h2>
      <p class="muted">${t("guestHost.settingsHint")}</p>
      ${on.length ? html`<p class="on"><ha-icon icon="mdi:access-point"></ha-icon><span>${bars.length > 1 ? t("guestHost.onAt", { bars: listOf(on) }) : t("guestHost.running")}</span></p>` : nothing}
      <button @click=${() => openGuestPage()}><ha-icon icon="mdi:qrcode"></ha-icon>${t("guestHost.open")}</button>
      ${status && access.admin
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
    this._busy = false;
  }

  static styles = [
    shared,
    css`
      p {
        margin: 0 0 12px;
      }
      .on {
        display: flex;
        gap: 8px;
        font-weight: 500;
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
