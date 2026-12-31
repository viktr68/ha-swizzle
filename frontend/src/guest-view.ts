// The guest pages as their host sees them (SPEC §7b), one for each bar: start it, show its code, let a TV in, end it.

import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { rememberedBar } from "./device.ts";
import { showDate } from "./freshness.ts";
import { guestHostApi, type GuestLinks, type GuestPage, type GuestStatus } from "./guest/host-api.ts";
import { errorText, language, t } from "./i18n/index.ts";
import { dayOf } from "./log";
import { menuBar } from "./menu-bar.ts";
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
  /** Shows how cold it is where a beer or a wine stands (SPEC §6c). */
  cold: boolean;
  /** What guests may do besides looking, and whether they are handed the link to Vitola's page. */
  orders: boolean;
  blind: boolean;
  vitola: boolean;
}

type Page = GuestPage<MenuOptions>;
/** Which page it is: another one started at the same bar is another. */
const idOf = (page: Page | undefined): string => (page ? `${page.place} ${page.started_at}` : "");
const NOTHING_CHOSEN: MenuOptions = { bar_id: null, menu_id: null, leave_out: [], drop: false, cold: false, orders: false, blind: false, vitola: false };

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
    _bar: { state: true },
    _links: { state: true },
    _chosen: { state: true },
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
  /** The bar whose page this is about: each has its own. */
  _bar = "";
  /** The links of the page that is on there, and which page they are of. */
  _links?: GuestLinks & { of: string };
  /** What was chosen here for a new page, by bar. */
  _chosen: Record<string, MenuOptions> = {};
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
  /** The bar was picked, so it doesn't follow the menu. */
  private barPicked = false;
  /** The page that was on at this bar when last looked. */
  private seen = "";

  connectedCallback() {
    super.connectedCallback();
    this.wanted = asked;
    asked = undefined;
  }

  protected willUpdate(changed: PropertyValues) {
    // New data in Swizzle: someone may have started or ended one elsewhere.
    if (changed.has("app") && !this._busy) void this.load();
  }

  private async load() {
    try {
      this.take(await guestHostApi.status<MenuOptions>(this.app.hass));
    } catch (err) {
      this._error = errorText(err);
    }
  }

  private take(status: GuestStatus<MenuOptions>) {
    const first = !this._status;
    this._status = status;
    if (!this._hours) this._hours = status.default_hours;
    const { ready } = this.app;
    if (first) {
      const { bar_id, menu_id } = this.wanted ?? {};
      const looked = ready.pick(rememberedBar());
      // Of all bars, one where a page is on.
      const live = ready.used.find((bar) => this.pageAt(bar.id)) ?? ready.used[0];
      this.barPicked = ready.used.some((bar) => bar.id === bar_id);
      this.look(this.barPicked ? bar_id! : looked === ALL ? live.id : looked);
      const options = this.page?.options;
      if (this.wanted && (!options || (menu_id ?? null) !== options.menu_id)) {
        this.pickMenu(menu_id ?? null);
        // It runs with something else than what was asked for: then that is to be chosen, and started.
        this._again = !!options;
      }
      return;
    }
    if (!ready.used.some((bar) => bar.id === this._bar)) this.look(ready.used[0].id);
    else if (this.seen !== idOf(this.page)) this.look(this._bar);
  }

  private pageAt(bar: string): Page | undefined {
    return this._status?.pages.find((page) => page.place === bar);
  }
  private get page(): Page | undefined {
    return this.pageAt(this._bar);
  }

  /** Show a bar's page, or the choices for one. */
  private look(bar: string) {
    this._bar = bar;
    const { page } = this;
    this.seen = idOf(page);
    this._remote = page?.remote ?? false;
    this._again = this._done = this._copied = false;
    this._short = "";
    if (page && this._links?.of !== this.seen) void this.fetchLinks(bar, this.seen);
  }

  private async fetchLinks(bar: string, of: string) {
    this._links = undefined;
    try {
      const links = await guestHostApi.links(this.app.hass, bar);
      // Another bar may have been picked, or another page started, while that was on its way.
      if (links && of === this.seen) this._links = { ...links, of };
    } catch (err) {
      this._error = errorText(err);
    }
  }

  /** What is chosen for a new page here: until something is, what the one that runs has. */
  private get options(): MenuOptions {
    return this._chosen[this._bar] ?? this.page?.options ?? { ...NOTHING_CHOSEN, bar_id: this._bar };
  }
  private choose(change: Partial<MenuOptions>) {
    this._chosen = { ...this._chosen, [this._bar]: { ...this.options, ...change, bar_id: this._bar } };
  }

  private pickMenu(id: string | null) {
    const { data, ready } = this.app;
    const menu = data.menus.find((one) => one.id === id);
    const bar = menuBar(menu, ready.used);
    if (bar && bar !== this._bar && !this.barPicked) {
      // It is for another bar: that is where it is started, with what else was chosen here.
      const chosen = this.options;
      this.look(bar);
      this.choose(chosen);
      this._again = !!this.page;
    }
    // The menu says itself whether guests see only what can be made.
    this.choose({ menu_id: menu?.id ?? null, drop: menu?.only_makeable ?? false });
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
    const { options, _bar: bar_id } = this;
    const menu_id = this.app.data.menus.some((menu) => menu.id === options.menu_id) ? options.menu_id : null;
    void this.run(async () => {
      const status = await guestHostApi.start(this.app.hass, { ...options, bar_id, menu_id, vitola: options.vitola && !!this._status?.other }, this._hours, remote);
      const { [bar_id]: _, ...others } = this._chosen;
      this._chosen = others;
      this.take(status);
    });
  }

  private end() {
    void this.run(async () => this.take(await guestHostApi.end<MenuOptions>(this.app.hass, this._bar)));
  }

  private letIn = (ev: Event) => {
    ev.preventDefault();
    this._done = false;
    void this.run(async () => {
      await guestHostApi.letIn(this.app.hass, this._bar, this._short.replace(/\D/g, ""));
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
    const { _status: status, page } = this;
    return html`
      ${status ? this.bars() : nothing}
      ${this._error ? html`<div class="error-box" role="alert">${this._error}</div>` : nothing}
      ${!status
        ? this._error
          ? nothing
          : html`<p class="muted">${t("common.loading")}</p>`
        : page
          ? [this.running(page), this.tv(), this._again ? this.form(status) : nothing]
          : this.form(status)}
    `;
  }

  /** Every bar in use, and whether its page is on. */
  private bars() {
    const { used } = this.app.ready;
    if (used.length < 2) return nothing;
    return html`<div class="choices pick" role="group" aria-label=${t("guestHost.bar")}>
        ${used.map(
          (bar) => html`<button aria-pressed=${bar.id === this._bar} @click=${() => {
            this.barPicked = true;
            if (bar.id !== this._bar) this.look(bar.id);
          }}><ha-icon .icon=${bar.icon}></ha-icon>${bar.name}${this.pageAt(bar.id) ? html` <span class="on">${t("guestHost.isOn")}</span>` : nothing}</button>`,
        )}
      </div>
      <p class="muted each">${t("guestHost.eachBar")}</p>`;
  }

  /** What it shows, in words. */
  private about({ bar_id, menu_id }: MenuOptions): string {
    const { data } = this.app;
    const menu = data.menus.find((one) => one.id === menu_id);
    return [menu?.name ?? t("guestHost.makeable"), data.bars.length > 1 ? data.bars.find((bar) => bar.id === bar_id)?.name : ""].filter(Boolean).join(" · ");
  }

  private running(page: Page) {
    const links = this._links;
    const { ends_at: ends, options } = page;
    const time = `${showDate(dayOf(ends))} ${new Date(ends).toLocaleTimeString(language(), { hour: "2-digit", minute: "2-digit" })}`;
    return html`<div class="card">
      <h2>${t("guestHost.running")}</h2>
      <p>${this.about(options)}</p>
      ${options.orders || options.blind || options.vitola
        ? html`<p class="muted">${t("guestHost.more")}: ${(["orders", "blind", "vitola"] as const).filter((one) => options[one]).map((one) => t(`guestHost.${one}`)).join(" · ")}</p>`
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
      <p class="muted">${t(page.remote ? "guestHost.anywhereText" : "guestHost.wifi")}</p>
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
    const { data } = this.app;
    const { options, page } = this;
    const { menu_id, leave_out, drop } = options;
    const menus = [...data.menus].sort((a, b) => a.name.localeCompare(b.name));
    const choices = <T,>(all: readonly T[], chosen: T, name: (one: T) => string, set: (one: T) => void, label: string) => html`<div class="choices" role="group" aria-label=${label}>
      ${all.map((one) => html`<button type="button" aria-pressed=${one === chosen} @click=${() => set(one)}>${name(one)}</button>`)}
    </div>`;
    // Water can be left out by itself: with the soft drinks, or without them.
    const groups: [string, string][] = [...GROUPS.map((group: Group): [string, string] => [group, groupName(group)]), ["water", t("guestHost.water")]];
    return html`<div class="card">
      ${page ? nothing : html`<p>${t("guestHost.intro")}</p>`}
      <label>${t("guestHost.menu")}
        <select @change=${(ev: Event) => this.pickMenu((ev.target as HTMLSelectElement).value || null)}>
          <option value="" ?selected=${!menu_id}>${t("guestHost.makeable")}</option>
          ${menus.map((menu) => html`<option value=${menu.id} ?selected=${menu.id === menu_id}>${menu.name}</option>`)}
        </select>
      </label>
      <label class="check"><input type="checkbox" .checked=${drop} @change=${(ev: Event) => this.choose({ drop: (ev.target as HTMLInputElement).checked })} /><span>${t("guestHost.drop")}</span></label>
      ${data.settings.locations.some((one) => one.sensor)
        ? html`<label class="check"><input type="checkbox" .checked=${!!options.cold} @change=${(ev: Event) => this.choose({ cold: (ev.target as HTMLInputElement).checked })} />
            <span>${t("guestHost.cold")}<span class="hint">${t("guestHost.coldHint")}</span></span></label>`
        : nothing}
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
            <input type="checkbox" .checked=${options[one]} @change=${(ev: Event) => this.choose({ [one]: (ev.target as HTMLInputElement).checked })} />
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
      ${page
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
      .choices.pick {
        margin-bottom: 8px;
      }
      .pick ha-icon {
        --mdc-icon-size: 20px;
      }
      .each {
        margin: 0 4px 12px;
      }
      .on::before {
        content: "· ";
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
