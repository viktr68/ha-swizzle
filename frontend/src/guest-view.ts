// The guest page as its host sees it (SPEC §7b): start it, show its code, let a TV in, end it.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { rememberedBar } from "./device.ts";
import { showDate } from "./freshness.ts";
import { guestHostApi, type GuestLinks, type GuestStatus } from "./guest/host-api.ts";
import { errorText, language, t } from "./i18n/index.ts";
import { dayOf } from "./log";
import { GROUPS, groupName, type Group } from "./menus";
import { ALL } from "./model";
import { openPage, toPath } from "./nav";
import { encodeQr, qrSvg } from "./qr";
import { shared } from "./styles";

/** What Swizzle lets the host choose (guest_menu.py). No menu: whatever can be made. */
interface MenuOptions {
  bar_id: string | null;
  menu_id: string | null;
  leave_out: string[];
  /** What can no longer be made drops off instead of being marked. */
  drop: boolean;
  /** What guests may do besides looking, and whether they are handed the link to Vitola's page. */
  orders: boolean;
  blind: boolean;
  vitola: boolean;
}

/** What a menu or an evening asked for, taken once. */
let asked: { bar_id?: string; menu_id?: string } | undefined;
export function openGuestPage(options?: { bar_id?: string; menu_id?: string }) {
  asked = options;
  openPage(toPath("menus", "guest"));
}

class GuestView extends LitElement {
  static properties = {
    app: { attribute: false },
    _status: { state: true },
    _links: { state: true },
    _options: { state: true },
    _hours: { state: true },
    _remote: { state: true },
    _again: { state: true },
    _short: { state: true },
    _done: { state: true },
    _copied: { state: true },
    _busy: { state: true },
    _error: { state: true },
  };
  app!: App;
  _status?: GuestStatus<MenuOptions>;
  _links: GuestLinks | null = null;
  _options: MenuOptions = { bar_id: null, menu_id: null, leave_out: [], drop: false, orders: false, blind: false, vitola: false };
  _hours = 0;
  _remote = false;
  /** Choosing for a new page while one runs. */
  _again = false;
  _short = "";
  _done = false;
  _copied = false;
  _busy = false;
  _error = "";

  /** Opened from a menu or an evening, to show that. */
  private wanted?: { bar_id?: string; menu_id?: string };

  connectedCallback() {
    super.connectedCallback();
    this.wanted = asked;
    asked = undefined;
  }

  protected willUpdate(changed: PropertyValues) {
    // New data in Swizzle: someone may have started or ended it elsewhere.
    if (changed.has("app") && !this._busy) void this.load();
  }

  private async load() {
    try {
      await this.take(await guestHostApi.status<MenuOptions>(this.app.hass));
    } catch (err) {
      this._error = errorText(err);
    }
  }

  private async take(status: GuestStatus<MenuOptions>) {
    const before = this._status;
    if (!this._hours) this._hours = status.default_hours;
    if (!before) {
      const { data, ready } = this.app;
      const looked = ready.pick(rememberedBar());
      this.choose({ bar_id: looked === ALL ? ready.used[0].id : looked, menu_id: null });
      // The menu says itself whether guests see only what can be made.
      if (this.wanted) this.choose({ ...this.wanted, drop: data.menus.find((menu) => menu.id === this.wanted!.menu_id)?.only_makeable ?? false });
    }
    if (status.running && status.started_at !== before?.started_at) {
      this._links = await guestHostApi.links(this.app.hass);
      const { menu_id, bar_id } = this.wanted ?? {};
      const other = !before && this.wanted && status.options && ((menu_id ?? null) !== status.options.menu_id || bar_id !== status.options.bar_id);
      // It runs with something else than what was asked for: then that is to be chosen, and started.
      if (status.options && !other) this._options = status.options;
      this._remote = status.remote;
      this._again = !!other;
      this._done = false;
    } else if (!status.running) {
      this._links = null;
      this._again = false;
    }
    this._status = status;
  }

  private choose(change: Partial<MenuOptions>) {
    this._options = { ...this._options, ...change };
  }

  private async run(action: () => Promise<unknown>) {
    this._busy = true;
    this._error = "";
    try {
      await action();
    } catch (err) {
      this._error = errorText(err);
    } finally {
      this._busy = false;
    }
  }

  private start() {
    const remote = this._remote && this.canRemote;
    // What was deleted meanwhile can't be asked for.
    const { data, ready } = this.app;
    const menu_id = data.menus.some((menu) => menu.id === this._options.menu_id) ? this._options.menu_id : null;
    const bar_id = ready.used.find((bar) => bar.id === this._options.bar_id)?.id ?? null;
    void this.run(async () => this.take(await guestHostApi.start(this.app.hass, { ...this._options, bar_id, menu_id, vitola: this._options.vitola && !!this._status?.other }, this._hours, remote)));
  }

  private end() {
    void this.run(async () => this.take(await guestHostApi.end<MenuOptions>(this.app.hass)));
  }

  private letIn = (ev: Event) => {
    ev.preventDefault();
    this._done = false;
    void this.run(async () => {
      await guestHostApi.letIn(this.app.hass, this._short.replace(/\D/g, ""));
      this._short = "";
      this._done = true;
    });
  };

  private async copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      this._copied = true;
      window.setTimeout(() => (this._copied = false), 2000);
    } catch {
      this._error = t("guestHost.copyFailed");
    }
  }

  private get canRemote(): boolean {
    return !!this._status?.remote_allowed && this._status.remote_address;
  }

  render() {
    const status = this._status;
    return html`
      ${this._error ? html`<div class="error-box" role="alert">${this._error}</div>` : nothing}
      ${!status
        ? this._error
          ? nothing
          : html`<p class="muted">${t("common.loading")}</p>`
        : status.running
          ? [this.running(status), this.tv(), this._again ? this.form(status) : nothing]
          : this.form(status)}
    `;
  }

  /** What it shows, in words. */
  private about({ bar_id, menu_id }: MenuOptions): string {
    const { data } = this.app;
    const menu = data.menus.find((one) => one.id === menu_id);
    return [menu?.name ?? t("guestHost.makeable"), data.bars.length > 1 ? data.bars.find((bar) => bar.id === bar_id)?.name : ""].filter(Boolean).join(" · ");
  }

  private running(status: GuestStatus<MenuOptions>) {
    const links = this._links;
    const ends = status.ends_at ?? "";
    const time = `${showDate(dayOf(ends))} ${new Date(ends).toLocaleTimeString(language(), { hour: "2-digit", minute: "2-digit" })}`;
    return html`<div class="card">
      <h2>${t("guestHost.running")}</h2>
      ${status.options
        ? html`<p>${this.about(status.options)}</p>
            ${status.options.orders || status.options.blind || status.options.vitola
              ? html`<p class="muted">${t("guestHost.more")}: ${(["orders", "blind", "vitola"] as const).filter((one) => status.options![one]).map((one) => t(`guestHost.${one}`)).join(" · ")}</p>`
              : nothing}`
        : nothing}
      <p class="muted">${t("guestHost.endsAt", { time })}</p>
      ${links
        ? html`<div class="code">
            <div class="qr">${unsafeHTML(qrSvg(encodeQr(links.link), { title: t("guestHost.scan") }))}</div>
            <div class="grow">
              <p>${t("guestHost.scan")}</p>
              <code>${links.link}</code>
              <div class="actions">
                <button @click=${() => this.copy(links.link)}>${t(this._copied ? "guestHost.copied" : "guestHost.copyLink")}</button>
                <a class="button" href=${links.large} target="_blank" rel="noreferrer">${t("guestHost.openLarge")}</a>
              </div>
            </div>
          </div>`
        : nothing}
      <p class="muted">${t(status.remote ? "guestHost.anywhereText" : "guestHost.wifi")}</p>
      <div class="actions">
        ${this._again ? nothing : html`<button @click=${() => (this._again = true)}>${t("guestHost.startAgain")}</button>`}
        <swizzle-delete-button .disabled=${this._busy} text=${t("guestHost.end")} sure=${t("guestHost.confirmEnd")} yes=${t("guestHost.end")} @confirmed=${() => this.end()}></swizzle-delete-button>
      </div>
    </div>`;
  }

  private tv() {
    if (!this._links) return nothing;
    return html`<div class="card">
      <h3>${t("guestHost.tvTitle")}</h3>
      <p>${t("guestHost.tvText")}</p>
      <code>${this._links.tv}</code>
      <form class="tv" @submit=${this.letIn}>
        <input inputmode="numeric" autocomplete="off" maxlength="9" aria-label=${t("guestHost.tvCode")} placeholder=${t("guestHost.tvCode")} .value=${this._short}
          @input=${(ev: Event) => {
            this._short = (ev.target as HTMLInputElement).value;
            this._done = false;
          }} />
        <button class="primary" ?disabled=${this._busy || !/\d/.test(this._short)}>${t("guestHost.letIn")}</button>
      </form>
      <p role="status">${this._done ? t("guestHost.letInDone") : ""}</p>
    </div>`;
  }

  private form(status: GuestStatus<MenuOptions>) {
    const { data, ready } = this.app;
    const { bar_id, menu_id, leave_out, drop } = this._options;
    const menus = [...data.menus].sort((a, b) => a.name.localeCompare(b.name));
    const choices = <T,>(all: readonly T[], chosen: T, name: (one: T) => string, set: (one: T) => void, label: string) => html`<div class="choices" role="group" aria-label=${label}>
      ${all.map((one) => html`<button type="button" aria-pressed=${one === chosen} @click=${() => set(one)}>${name(one)}</button>`)}
    </div>`;
    // Water can be left out by itself: with the soft drinks, or without them.
    const groups: [string, string][] = [...GROUPS.map((group: Group): [string, string] => [group, groupName(group)]), ["water", t("guestHost.water")]];
    return html`<div class="card">
      ${status.running ? nothing : html`<p>${t("guestHost.intro")}</p>`}
      <label>${t("guestHost.menu")}
        <select
          @change=${(ev: Event) => {
            const id = (ev.target as HTMLSelectElement).value || null;
            this.choose({ menu_id: id, drop: menus.find((menu) => menu.id === id)?.only_makeable ?? false });
          }}
        >
          <option value="" ?selected=${!menu_id}>${t("guestHost.makeable")}</option>
          ${menus.map((menu) => html`<option value=${menu.id} ?selected=${menu.id === menu_id}>${menu.name}</option>`)}
        </select>
      </label>
      ${ready.used.length > 1
        ? html`<label>${t("guestHost.bar")}
            <select @change=${(ev: Event) => this.choose({ bar_id: (ev.target as HTMLSelectElement).value })}>
              ${ready.used.map((bar) => html`<option value=${bar.id} ?selected=${bar.id === bar_id}>${bar.name}</option>`)}
            </select>
          </label>`
        : nothing}
      <label class="check"><input type="checkbox" .checked=${drop} @change=${(ev: Event) => this.choose({ drop: (ev.target as HTMLInputElement).checked })} /><span>${t("guestHost.drop")}</span></label>
      <h3>${t("guestHost.leaveOut")}</h3>
      <div class="checks">
        ${groups.map(
          ([group, name]) => html`<label class="check">
            <input type="checkbox" .checked=${leave_out.includes(group)}
              @change=${(ev: Event) => this.choose({ leave_out: (ev.target as HTMLInputElement).checked ? [...leave_out, group] : leave_out.filter((one) => one !== group) })} />
            <span>${name}</span>
          </label>`,
        )}
      </div>
      <h3>${t("guestHost.more")}</h3>
      ${(["orders", "blind", "vitola"] as const)
        .filter((one) => one !== "vitola" || status.other)
        .map(
          (one) => html`<label class="check">
            <input type="checkbox" .checked=${this._options[one]} @change=${(ev: Event) => this.choose({ [one]: (ev.target as HTMLInputElement).checked })} />
            <span>${t(`guestHost.${one}`)}<span class="hint">${t(`guestHost.${one}Hint`)}</span></span>
          </label>`,
        )}
      <h3>${t("guestHost.hours")}</h3>
      ${choices(status.hours, this._hours, (hours) => t("guestHost.hoursN", { hours }), (hours) => (this._hours = hours), t("guestHost.hours"))}
      ${this.canRemote
        ? html`<h3>${t("guestHost.address")}</h3>
            ${choices([false, true], this._remote, (remote) => t(remote ? "guestHost.anywhere" : "guestHost.atHome"), (remote) => (this._remote = remote), t("guestHost.address"))}`
        : nothing}
      <p class="muted">${t(this.canRemote && this._remote ? "guestHost.anywhereText" : "guestHost.wifi")}</p>
      <p class="muted">${t("guestHost.offMenuHint")}</p>
      ${status.running
        ? html`<swizzle-delete-button .disabled=${this._busy} text=${t("guestHost.startAgain")} sure=${t("guestHost.confirmAgain")} yes=${t("guestHost.start")} @confirmed=${() => this.start()}></swizzle-delete-button>`
        : html`<button class="primary" ?disabled=${this._busy} @click=${() => this.start()}>${t("guestHost.start")}</button>`}
    </div>`;
  }

  static styles = [
    shared,
    css`
      p {
        margin: 0 0 12px;
      }
      h3 {
        margin: 16px 0 8px;
        font-size: 17px;
        font-weight: 500;
      }
      .card > h3:first-child {
        margin-top: 0;
      }
      .choices {
        margin-bottom: 16px;
      }
      .code {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        margin: 12px 0;
      }
      .grow {
        flex: 1 1 220px;
        min-width: 0;
      }
      .qr {
        width: 200px;
        flex: none;
        border-radius: 8px;
        overflow: hidden;
        background: #fff;
      }
      .qr svg {
        display: block;
        width: 100%;
        height: auto;
      }
      code {
        display: block;
        margin: 0 0 12px;
        font-size: 13px;
        overflow-wrap: anywhere;
        user-select: all;
        -webkit-user-select: all;
      }
      .tv {
        display: flex;
        gap: 8px;
        margin-bottom: 12px;
      }
      .tv input:not([type="checkbox"]) {
        flex: 1;
        min-width: 0;
        margin: 0;
      }
      .tv button {
        flex: none;
      }
      .checks {
        display: flex;
        flex-wrap: wrap;
        gap: 0 20px;
      }
    `,
  ];
}
define("swizzle-guest-view", GuestView);
