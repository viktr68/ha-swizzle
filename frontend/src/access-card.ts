// Who may only look (SPEC §10). Only an admin gets this list, and the server checks that too.

import { LitElement, css, html, nothing } from "lit";
import { api } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { shared } from "./styles";

type Users = Awaited<ReturnType<typeof api.users>>;

class AccessCard extends LitElement {
  static properties = { app: { attribute: false }, _users: { state: true }, _busy: { state: true } };
  app!: App;
  _users?: Users;
  _busy = false;

  protected firstUpdated() {
    void this.load();
  }

  private async load() {
    this._users = (await this.app.run(api.users(this.app.hass))) ?? this._users;
  }

  render() {
    const { people = [], read_only_users: limited = [] } = this._users ?? {};
    const others = people.filter((one) => !one.admin);
    const admins = people.filter((one) => one.admin);
    return html`<section class="card">
      <h2>${t("access.title")}</h2>
      <p class="muted">${t("access.hint")}</p>
      ${this._users
        ? others.length
          ? others.map(
              (one) => html`<label class="check">
                <input type="checkbox" ?disabled=${this._busy} .checked=${limited.includes(one.id)} @change=${(ev: Event) => this.set(one.id, ev.target as HTMLInputElement)} />
                <span>${one.name}</span>
              </label>`,
            )
          : html`<p class="muted">${t("access.nobody")}</p>`
        : html`<p class="muted">${t("common.loading")}</p>`}
      ${admins.length ? html`<p class="hint">${t("access.admins", { names: admins.map((one) => one.name).join(", ") })}</p>` : nothing}
    </section>`;
  }

  private async set(id: string, input: HTMLInputElement) {
    const { hass, run } = this.app;
    const now = this._users!.read_only_users.filter((one) => one !== id);
    this._busy = true;
    const saved = await run(api.saveReadOnly(hass, input.checked ? [...now, id] : now));
    this._busy = false;
    if (saved) this._users = { ...this._users!, read_only_users: saved };
    else {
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
      p.hint {
        margin: 0;
      }
    `,
  ];
}
define("swizzle-access-card", AccessCard);
