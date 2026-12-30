// A recipe as a file, to give to somebody else (SPEC §11a). What could say something about people is only
// in it when it is ticked, each time.

import { LitElement, css, html } from "lit";
import type { App } from "./app";
import { define } from "./define";
import { download } from "./files";
import { language, t, type Key } from "./i18n/index.ts";
import type { Drink, Version } from "./recipes";
import { follow, toPath } from "./nav";
import { shared } from "./styles";

class ShareCard extends LitElement {
  static properties = { app: { attribute: false }, drink: { attribute: false }, version: { attribute: false }, _all: { state: true }, _busy: { state: true } };
  app!: App;
  drink!: Drink;
  version!: Version;
  _all = false;
  _busy = false;

  render() {
    const { drink, version } = this;
    const lines = (one: Version) => [...one.lines, ...one.garnish];
    const chosen = this._all && drink.versions.length > 1 ? drink.versions : [version];
    const some = (has: (one: Version) => unknown) => chosen.some(has);
    const { log, data } = this.app;
    const ticks: [string, Key, boolean][] = [
      ["all", "files.shareAll", drink.versions.length > 1],
      ["notes", "files.shareNotes", some((one) => one.notes || lines(one).some((line) => line.note))],
      ["source", "files.shareSource", some((one) => one.source)],
      ["rating", "files.shareRating", !!log.rated(data.pours.filter((pour) => some((one) => one.id === pour.version_id)))],
    ];
    const card = toPath("drinks", "card", version.id);
    return html`<div class="card">
      <p class="muted">${t("print.cardHint")}</p>
      <a class="button" href=${card} @click=${(ev: MouseEvent) => follow(ev, card)}><ha-icon icon="mdi:card-text-outline"></ha-icon>${t("print.card")}</a>
      <details>
      <summary>${t("files.share")}</summary>
      <form @submit=${this.save}>
        <p class="muted">${t("files.shareHint", { version: version.name })}</p>
        ${ticks.filter(([, , there]) => there).map(([name, text]) => html`<label class="check"><input type="checkbox" name=${name} @change=${(ev: Event) => name === "all" && (this._all = (ev.target as HTMLInputElement).checked)} /><span>${t(text)}</span></label>`)}
        <button ?disabled=${this._busy}><ha-icon icon="mdi:download"></ha-icon>${t("files.shareSave")}</button>
      </form>
      </details>
    </div>`;
  }

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    const form = new FormData(ev.target as HTMLFormElement);
    const ticked = Object.fromEntries([...form.keys()].map((key) => [key, "1"]));
    this._busy = true;
    await this.app.run(download(this.app.hass, `recipe/${encodeURIComponent(this.version.id)}`, { language: language(), ...ticked }));
    this._busy = false;
  };

  static styles = [
    shared,
    css`
      summary {
        min-height: 32px;
        line-height: 32px;
        font-weight: 500;
        cursor: pointer;
      }
      p {
        margin: 0 0 12px;
      }
      details {
        margin-top: 16px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-share-card", ShareCard);
