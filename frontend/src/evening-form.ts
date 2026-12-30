// Starting an evening, putting one in afterwards, and correcting one (SPEC §7c).

import { LitElement, css, html, nothing } from "lit";
import { api, type Evening, type EveningFields } from "./api";
import type { App } from "./app";
import { define } from "./define";
import { rememberedBar } from "./device.ts";
import { eveningPath } from "./evening-parts";
import { t } from "./i18n/index.ts";
import { fromField, toField } from "./log";
import { menuBar } from "./menu-bar.ts";
import { ALL } from "./model";
import { leavePage, openPage, replacePage, toPath } from "./nav";
import { shared } from "./styles";

/** What a menu's page asked for, taken once. */
let asked: { bar_id?: string; menu_id?: string } = {};
export function startEvening(options: typeof asked = {}) {
  asked = options;
  openPage(toPath("menus", "evening-edit", "start"));
}

class EveningForm extends LitElement {
  static properties = { app: { attribute: false }, eveningId: { attribute: false }, _busy: { state: true } };
  app!: App;
  /** "start" for one that begins now, "new" for one that has been. */
  eveningId = "";
  _busy = false;
  private preset = asked;
  /** The bar was picked, so it doesn't follow the menu. */
  private barPicked = false;

  connectedCallback() {
    super.connectedCallback();
    this.preset = asked;
    asked = {};
  }

  /** Starting one with a menu that belongs to a bar starts it there, unless a bar was picked. */
  private follow(ev: Event) {
    if (this.evening || this.barPicked || this.preset.bar_id) return;
    const { data, ready } = this.app;
    const { value, form } = ev.target as HTMLSelectElement;
    const bar = menuBar(data.menus.find((menu) => menu.id === value), ready.used);
    const field = form!.elements.namedItem("bar_id") as HTMLSelectElement | null;
    if (bar && field) field.value = bar;
  }

  private get evening(): Evening | undefined {
    return this.app.data.evenings.find((one) => one.id === this.eveningId);
  }

  render() {
    const { evening, preset } = this;
    const starting = this.eveningId === "start";
    if (!evening && !starting && this.eveningId !== "new") return html`<div class="card"><p class="muted">${t("evening.gone")}</p></div>`;
    const { data, ready } = this.app;
    const looked = ready.pick(rememberedBar());
    const bar = evening ? evening.bar_id : (preset.bar_id ?? (looked === ALL ? ready.used[0].id : looked));
    const menu = evening ? evening.menu_id : (preset.menu_id ?? null);
    const bars = data.bars.filter((one) => !one.away || one.id === bar);
    const menus = [...data.menus].sort((a, b) => a.name.localeCompare(b.name));
    return html`<form class="card" @submit=${this.save}>
      <h2>${t(evening ? "evening.edit" : starting ? "evening.start" : "evening.past")}</h2>
      ${starting ? html`<p class="muted">${t("evening.startHint")}</p>` : nothing}
      <label>${t("evening.name")}<input name="name" maxlength="80" placeholder=${t("evening.nameHint")} .defaultValue=${evening?.name ?? ""} /></label>
      <div class="pair">
        ${bars.length > 1 || (evening && !bar)
          ? html`<label>${t("evening.bar")}
              <select name="bar_id" @change=${() => (this.barPicked = true)}>
                ${evening && !bar ? html`<option value="" selected>${evening.gone?.bar ?? ""}</option>` : nothing}
                ${bars.map((one) => html`<option value=${one.id} ?selected=${one.id === bar}>${one.name}</option>`)}
              </select>
            </label>`
          : nothing}
        ${menus.length || evening?.gone?.menu
          ? html`<label>${t("evening.menu")}
              <select name="menu_id" @change=${this.follow}>
                <option value="">${evening?.gone?.menu ?? t("evening.noMenu")}</option>
                ${menus.map((one) => html`<option value=${one.id} ?selected=${one.id === menu}>${one.name}</option>`)}
              </select>
            </label>`
          : nothing}
      </div>
      ${starting
        ? nothing
        : html`<div class="pair">
            <label>${t("evening.from")}<input name="started_at" type="datetime-local" required .defaultValue=${evening ? toField(evening.started_at) : ""} /></label>
            <label>${t("evening.to")}<input name="ended_at" type="datetime-local" ?required=${!evening || !!evening.ended_at} .defaultValue=${evening?.ended_at ? toField(evening.ended_at) : ""} />
              ${evening && !evening.ended_at ? html`<span class="hint">${t("evening.toHint")}</span>` : nothing}
            </label>
          </div>`}
      <label>${t("evening.notes")}<textarea name="notes" rows="3" maxlength="5000" .defaultValue=${evening?.notes ?? ""}></textarea></label>
      <div class="actions">
        <button class="primary" ?disabled=${this._busy}>${t(evening ? "common.save" : starting ? "evening.start" : "evening.add")}</button>
        <button type="button" @click=${() => leavePage("menus")}>${t("common.cancel")}</button>
      </div>
    </form>`;
  }

  private save = async (ev: SubmitEvent) => {
    ev.preventDefault();
    if (this._busy) return;
    const { evening } = this;
    const { hass, ready, run, say } = this.app;
    const form = new FormData(ev.target as HTMLFormElement);
    // Only what was changed, so a time keeps its seconds.
    const values: Partial<EveningFields> = {};
    const put = <K extends keyof EveningFields>(key: K, value: EveningFields[K]) => {
      if (value !== (evening ? evening[key] : null)) values[key] = value;
    };
    for (const key of ["name", "notes"] as const) put(key, String(form.get(key)).trim() || null);
    if (form.has("menu_id")) put("menu_id", String(form.get("menu_id")) || null);
    const bar = String(form.get("bar_id") ?? "");
    if (bar) put("bar_id", bar);
    else if (!evening) values.bar_id = ready.used[0].id;
    for (const key of ["started_at", "ended_at"] as const) {
      if (!form.has(key)) continue;
      const at = String(form.get(key));
      if (!evening?.[key] || at !== toField(evening[key]!)) put(key, (at ? fromField(at) : null) as string);
    }
    this._busy = true;
    const saved = evening && !Object.keys(values).length ? evening : await run(api.saveEvening(hass, values, evening?.id));
    this._busy = false;
    if (!saved) return;
    say(t(evening ? "menus.saved" : this.eveningId === "start" ? "evening.started" : "menus.saved"));
    if (evening) leavePage("menus");
    else replacePage(eveningPath(saved.id));
  };

  static styles = [
    shared,
    css`
      h2 {
        margin-bottom: 12px;
      }
      p {
        margin: -8px 0 12px;
      }
    `,
  ];
}
define("swizzle-evening-form", EveningForm);
