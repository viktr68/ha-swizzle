// Export and import (SPEC §11a): a backup of everything for admins, and adding what is in a file. What a
// file would do is shown before anything is written.

import { LitElement, css, html, nothing } from "lit";
import { api, SORTS, type BackupLook, type Look, type RecipeLook } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { openVersion } from "./drink-parts";
import { download, lookAt } from "./files";
import { showDate } from "./freshness.ts";
import { colon, type Key, t } from "./i18n/index.ts";
import { openPage, toPath } from "./nav";
import { listOf } from "./recipes";
import { shared } from "./styles";
import { showNumber } from "./units";

/** How many are named before "and 9 more". */
const NAMED = 8;

class FilesCard extends LitElement {
  static properties = { app: { attribute: false }, _look: { state: true }, _busy: { state: true }, _photos: { state: true }, _theirs: { state: true }, _again: { state: true } };
  app!: App;
  _look?: Look;
  _busy = false;
  /** The backup is saved with the photos. */
  _photos = true;
  /** What differs is taken from the file. */
  _theirs = false;
  /** Something changed here meanwhile, so it was looked at anew. */
  _again = false;
  /** Who somebody in the file is here, by their ids. */
  private people: Record<string, string> = {};

  render() {
    const { admin } = this.app.data.access;
    const look = this._look;
    return html`<section class="card">
      <h2>${t("files.title")}</h2>
      ${admin
        ? html`<p class="muted">${t("files.backupHint")}</p>
            <label class="check">
              <input type="checkbox" .checked=${this._photos} @change=${(ev: Event) => (this._photos = (ev.target as HTMLInputElement).checked)} />
              <span>${t("files.withPhotos")}</span>
            </label>
            <button ?disabled=${this._busy} @click=${this.backup}><ha-icon icon="mdi:download"></ha-icon>${t("files.backup")}</button>`
        : nothing}
      <h3>${t("files.import")}</h3>
      <p class="muted">${t(admin ? "files.importHint" : "files.importRecipe")}</p>
      ${look
        ? html`<div class="look" role="group" aria-label=${t("files.look")}>
            ${this._again ? html`<p class="again" role="alert">${t("files.again")}</p>` : nothing}
            ${this.from(look)}
            ${look.kind === "backup" ? this.backupLook(look) : this.recipeLook(look)}
            <div class="actions">
              ${this.anything(look) ? html`<button class="primary" ?disabled=${this._busy} @click=${this.apply}>${t(this._busy ? "files.importing" : "files.doImport")}</button>` : nothing}
              <button ?disabled=${this._busy} @click=${this.forget}>${t("common.cancel")}</button>
            </div>
          </div>`
        : html`<label class="button ${this._busy ? "busy" : ""}">
            <ha-icon icon="mdi:upload"></ha-icon>${t(this._busy ? "files.reading" : "files.pick")}
            <input type="file" accept=".zip,.json,application/zip,application/json" ?disabled=${this._busy} @change=${this.pick} />
          </label>`}
    </section>`;
  }

  private from({ kind, exported_at, app_version }: Look) {
    const day = exported_at?.slice(0, 10);
    const dated = day && /^\d{4}-\d\d-\d\d$/.test(day) ? showDate(day) : "";
    return html`<p><strong>${t(kind === "backup" ? "files.isBackup" : "files.isRecipe")}</strong>
      <span class="muted">${[dated, app_version ? `Swizzle ${app_version}` : ""].filter(Boolean).join(" · ")}</span></p>`;
  }

  /** Whether importing it would do anything at all. */
  private anything(look: Look): boolean {
    if (look.kind === "recipe") return look.new_drink || look.versions.some((one) => one.new);
    const some = (told: BackupLook["new"]) => SORTS.some((sort) => told[sort].count);
    return look.empty || some(look.new) || !!look.places.length || !!look.favourites || !!look.read_only.length || (this._theirs && (some(look.differs) || !!look.settings.length));
  }

  private told(told: BackupLook["new"]) {
    return html`<ul>
      ${SORTS.filter((sort) => told[sort].count).map((sort) => {
        const { count, names } = told[sort];
        const shown = names.slice(0, NAMED);
        const more = count - shown.length;
        return html`<li>${t(`files.${sort}` as Key, { count })}${shown.length ? html`: <span class="muted">${shown.join(", ")}${more ? ` ${t("card.more", { count: more })}` : ""}</span>` : nothing}</li>`;
      })}
    </ul>`;
  }

  private backupLook(look: BackupLook) {
    const count = (told: BackupLook["new"]) => SORTS.reduce((sum, sort) => sum + told[sort].count, 0);
    const [fresh, here, differs] = [count(look.new), count(look.here), count(look.differs)];
    const also = [
      look.places.length ? t("files.places", { names: listOf(look.places) }) : "",
      look.favourites ? t("files.favourites", { count: look.favourites }) : "",
      look.photos.new ? t("files.photos", { count: look.photos.new }) : "",
      look.read_only.length ? t("files.readOnly", { names: listOf(look.read_only) }) : "",
    ].filter(Boolean);
    return html`
      ${look.empty ? html`<p>${t("files.empty")}</p>` : nothing}
      ${fresh || also.length ? html`<h4>${t("files.new")}</h4>${this.told(look.new)}${also.length ? html`<ul>${also.map((one) => html`<li>${one}</li>`)}</ul>` : nothing}` : nothing}
      ${here ? html`<p class="muted">${t("files.here", { count: here })}</p>` : nothing}
      ${differs || look.settings.length
        ? html`<h4>${t("files.differs")}</h4>
            ${this.told(look.differs)}
            ${look.settings.length ? html`<ul><li>${t("files.settings")}${colon()} <span class="muted">${look.settings.map((key) => t(`files.set_${key}` as Key)).join(", ")}</span></li></ul>` : nothing}
            <label class="check">
              <input type="checkbox" .checked=${this._theirs} @change=${(ev: Event) => (this._theirs = (ev.target as HTMLInputElement).checked)} />
              <span>${t("files.theirs")}<span class="hint">${t("files.theirsHint")}</span></span>
            </label>`
        : nothing}
      ${look.photos.missing ? html`<p class="muted">${t("files.missing", { count: look.photos.missing })}</p>` : nothing}
      ${look.people.length
        ? html`<h4>${t("files.people")}</h4>
            <p class="muted">${t("files.peopleHint")}</p>
            ${look.people.map(
              (one) => html`<label>${t("files.who", { name: one.name })}
                <select @change=${(ev: Event) => this.is(one.id, (ev.target as HTMLSelectElement).value)}>
                  <option value="" ?selected=${!this.people[one.id]}>${t("files.nobody")}</option>
                  ${look.users.map((user) => html`<option value=${user.id} ?selected=${this.people[one.id] === user.id}>${user.name}</option>`)}
                </select>
              </label>`,
            )}`
        : nothing}
      ${this.anything(look) ? nothing : html`<p>${t(differs || look.settings.length ? "files.onlyDiffers" : "files.nothing")}</p>`}
    `;
  }

  private is(there: string, here: string) {
    const { [there]: _was, ...rest } = this.people;
    this.people = here ? { ...rest, [there]: here } : rest;
  }

  private recipeLook(look: RecipeLook) {
    const added = look.versions.filter((one) => one.new).map((one) => one.name);
    return html`
      <p>${look.new_drink ? t("files.newDrink", { name: look.drink, versions: listOf(added) }) : added.length ? t("files.newVersions", { name: look.drink, versions: listOf(added) }) : t("files.nothing")}</p>
      ${look.same_name ? html`<p class="muted">${t("files.sameName", { name: look.drink })}</p>` : nothing}
      ${look.ingredients.length ? html`<p class="muted">${t("files.newIngredients", { names: listOf(look.ingredients) })}</p>` : nothing}
      ${look.source ? html`<p class="muted">${t("files.source", { source: look.source })}</p>` : nothing}
      ${look.notes ? html`<p class="muted notes">${look.notes}</p>` : nothing}
      ${look.rating ? html`<p class="muted">${t("files.rating", { stars: showNumber(look.rating.average, "ml"), count: look.rating.count })}</p>` : nothing}
    `;
  }

  private backup = async () => {
    const { hass, run } = this.app;
    this._busy = true;
    await run(download(hass, "backup", this._photos ? {} : { photos: "0" }));
    this._busy = false;
  };

  private pick = async (ev: Event) => {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    this._busy = true;
    const look = await this.app.run(lookAt(this.app.hass, file));
    this._busy = false;
    if (!look) return;
    this.forget();
    this._look = look;
  };

  private forget = () => {
    this._look = undefined;
    this._theirs = this._again = false;
    this.people = {};
  };

  private apply = async () => {
    const { hass, run, say } = this.app;
    const look = this._look!;
    this._busy = true;
    const answer = await run(api.applyImport(hass, look.token, this._theirs, this.people), (key) => {
      if (key === "import_gone") this.forget();
      return false;
    });
    this._busy = false;
    if (!answer) return;
    if ("again" in answer) {
      this._look = answer.again;
      this._again = true;
      return;
    }
    this.forget();
    const { drink_id, version_id, photos_missing } = answer.done;
    say([t("files.done"), photos_missing ? t("files.missing", { count: photos_missing }) : ""].filter(Boolean).join(" "));
    if (!drink_id) return;
    if (version_id) openVersion({ id: version_id, drink_id });
    openPage(toPath("drinks", "drink", drink_id));
  };

  static styles = [
    shared,
    css`
      p {
        margin: 0 0 12px;
        overflow-wrap: anywhere;
      }
      h3 {
        margin: 24px 0 4px;
        font-size: 17px;
        font-weight: 500;
      }
      h4 {
        margin: 12px 0 4px;
        font-size: 14px;
        font-weight: 500;
      }
      ul {
        margin: 0 0 4px;
        padding-inline-start: 20px;
        overflow-wrap: anywhere;
      }
      ul + .check,
      .look .actions {
        margin-top: 12px;
      }
      .look {
        padding-top: 4px;
        border-top: 1px solid var(--divider-color);
      }
      .look > p:first-of-type {
        margin-top: 8px;
      }
      .again {
        font-weight: 500;
      }
      .notes {
        white-space: pre-wrap;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      label.button {
        position: relative;
        display: inline-flex;
        margin: 0;
        color: var(--primary-color);
      }
      label.busy {
        opacity: 0.5;
      }
      label input[type="file"] {
        position: absolute;
        inset: 0;
        min-height: 0;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }
      label:focus-within {
        outline-offset: 2px;
      }
    `,
  ];
}
define("swizzle-files-card", FilesCard);
