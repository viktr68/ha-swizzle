// Labels with a QR code, and what Home Assistant's own NFC tags are on (SPEC §7c). From Settings, and from the page of
// an item or a place.

import { css, html, nothing, type PropertyValues } from "lit";
import { api, type TagLink } from "./api";
import { define } from "./define";
import { rememberedLabels, rememberLabels, type LabelChoices } from "./device.ts";
import { errorText, t, type Key } from "./i18n/index.ts";
import { companionApp, imageStyles, ImageView } from "./image-view";
import { drawLabels, labelFor, layout, OPENS, sheetDocument, sheetWidth, SIZE, SIZES, targetFrom, targetKey, webAddresses, written, type Label, type Target } from "./labels";
import { itemName } from "./model";
import { shared } from "./styles";

/** One of Home Assistant's tags, as `tag/list` gives it. */
interface Tag {
  id: string;
  name?: string | null;
}
interface Group {
  key: string;
  title: string;
  targets: Target[];
}

/** A millimetre on the screen, as CSS has it. */
const MM = 96 / 25.4;
/** Kept while the panel is open. */
let picked: ReadonlySet<string> = new Set();

class LabelsView extends ImageView {
  static properties = {
    target: { attribute: false },
    _choices: { state: true },
    _picked: { state: true },
    _tags: { state: true },
    _tagError: { state: true },
    _scale: { state: true },
    _height: { state: true },
  };
  /** What to begin with, as targetKey has it: opened from its page. */
  target = "";
  _choices: LabelChoices = rememberedLabels();
  _picked = picked;
  _tags?: Tag[];
  _tagError = "";
  _scale = 1;
  _height = 300;
  private sizes = new ResizeObserver(() => this.fit());

  connectedCallback() {
    super.connectedCallback();
    if (this.tagsThere) void this.loadTags();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.sizes.disconnect();
  }
  protected willUpdate(changed: PropertyValues) {
    if (changed.has("target") && this.target) this.pick([this.target], true, true);
  }
  protected updated() {
    super.updated();
    const box = this.renderRoot.querySelector(".paper");
    if (box) this.sizes.observe(box);
  }

  // --- What to label ---------------------------------------------------------

  private get groups(): Group[] {
    const { data, catalog } = this.app;
    const items = (bar: string | null): Target[] =>
      data.items
        .filter((one) => one.bar_id === bar)
        .sort((a, b) => itemName(a, catalog).localeCompare(itemName(b, catalog)))
        .map(({ id }) => ({ kind: "item", id }));
    return [
      { key: "bars", title: t("settings.bars"), targets: data.bars.map(({ id }): Target => ({ kind: "bar", id })) },
      { key: "places", title: t("settings.places"), targets: data.settings.locations.map(({ id }): Target => ({ kind: "place", id })) },
      ...data.bars.map((bar) => ({ key: bar.id, title: bar.name, targets: items(bar.id) })),
      { key: "shared", title: t("common.shared"), targets: items(null) },
    ].filter((group) => group.targets.length);
  }

  private pick(keys: string[], on: boolean, only = false) {
    const now = new Set(only ? [] : this._picked);
    for (const key of keys) if (on) now.add(key);
    else now.delete(key);
    this._picked = picked = now;
  }

  private get base(): string {
    const all = webAddresses(this.app.hass);
    return all.find(({ url }) => url === this._choices.base)?.url ?? all[0]?.url ?? "";
  }

  private get labels(): Label[] {
    const { opens } = this._choices;
    return this.groups
      .flatMap((group) => group.targets)
      .filter((one) => this._picked.has(targetKey(one)))
      .map((one) => labelFor(this.app, one, opens, this.base))
      .filter((one) => one !== undefined);
  }

  private set(change: Partial<LabelChoices>) {
    this._choices = { ...this._choices, ...change };
    rememberLabels(this._choices);
  }

  // --- The image, and printing -------------------------------------------------

  protected get what(): string {
    const { labels } = this;
    const { size } = this._choices;
    return layout(labels.length, size) ? JSON.stringify([size, labels.map(({ name, detail, link }) => [name, detail, link])]) : "";
  }
  protected async draw(canvas: HTMLCanvasElement) {
    const { labels } = this;
    drawLabels(canvas, labels, this._choices.size);
    return labels.length === 1 ? labels[0].name : t("labels.title");
  }

  private get frame(): HTMLIFrameElement | null {
    return this.renderRoot.querySelector("iframe");
  }
  /** How wide the sheet is on the screen at full size. A hair more, so that rounding never moves a label down. */
  private get page(): number {
    return Math.ceil(sheetWidth(this.labels.length, this._choices.size) * MM) + 1;
  }
  private fit = () => {
    const box = this.renderRoot.querySelector<HTMLElement>(".paper");
    const page = this.frame?.contentDocument;
    if (!box || !page?.body) return;
    this._scale = Math.min(1, box.clientWidth / this.page);
    this._height = page.body.scrollHeight;
  };
  private print = () => {
    const page = this.frame?.contentWindow;
    page?.focus();
    page?.print();
  };

  private async copy(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      this.app.say(t("labels.copied"));
    } catch {
      this.app.say(t("labels.copyFailed"));
    }
  }

  // --- Home Assistant's tags -----------------------------------------------------

  private get tagsThere(): boolean {
    return !!this.app?.hass.config?.components?.includes("tag") && this.app.canEdit;
  }
  private loadTags = async () => {
    try {
      this._tags = await this.app.hass.callWS<Tag[]>({ type: "tag/list" });
      this._tagError = "";
    } catch (err) {
      this._tagError = errorText(err);
    }
  };

  private async link(tag: Tag, link: TagLink | undefined) {
    const { hass, run, say } = this.app;
    const saved = link ? await run(api.linkTag(hass, tag.id, link)) : await run(api.unlinkTag(hass, tag.id));
    if (saved !== undefined) say(t("labels.tagSaved", { name: tag.name || tag.id }));
  }

  render() {
    const { hass, canEdit } = this.app;
    const { opens, size } = this._choices;
    const { labels } = this;
    const app = companionApp();
    const addresses = webAddresses(hass);
    const choice = <T extends string>(title: string, all: readonly T[], chosen: T, name: (one: T) => string, set: (one: T) => void) => html`<div class="field">${title}
      <div class="choices" role="group" aria-label=${title}>${all.map((one) => html`<button aria-pressed=${one === chosen} @click=${() => set(one)}>${name(one)}</button>`)}</div>
    </div>`;
    return html`
      <div class="card">
        <h2>${t("labels.title")}</h2>
        <p>${t("labels.hint")}</p>
        <p class="muted">${t("labels.safe")}</p>
      </div>
      <div class="card list">
        <h2>${t("labels.what")}</h2>
        ${this.groups.map((group) => this.group(group))}
      </div>
      <div class="card">
        ${choice(t("labels.opens"), OPENS, opens, (one) => t(`labels.${one}`), (one) => this.set({ opens: one }))}
        <p class="muted hintline">${t(opens === "app" ? "labels.appHint" : "labels.webHint")}</p>
        ${opens === "web"
          ? html`<label>${t("labels.address")}
              <select @change=${(ev: Event) => this.set({ base: (ev.target as HTMLSelectElement).value })}>
                ${addresses.map(({ name, url }) => html`<option value=${url} ?selected=${url === this.base}>${t(`labels.${name}` as Key)}: ${url}</option>`)}
              </select>
            </label>`
          : nothing}
        ${choice(t("labels.size"), SIZES, size, (one) => `${t(`labels.${one}`)} (${SIZE[one].width} × ${SIZE[one].height} mm)`, (one) => this.set({ size: one }))}
      </div>
      ${labels.length
        ? html`<div class="card">
              <h2 role="status">${t("labels.count", { count: labels.length })}</h2>
              ${this.what
                ? this.actions(app ? nothing : this.printButton())
                : html`<div class="actions">${app ? nothing : this.printButton()}</div><p class="muted">${t("labels.tooMany")}</p>`}
              <p class="muted">${t(app ? "print.inApp" : "labels.cut")}</p>
              ${labels.length === 1
                ? html`<p class="linkline"><span class="muted">${t("labels.link")}</span><code>${labels[0].link}</code></p>
                    <button @click=${() => this.copy(labels[0].link)}><ha-icon icon="mdi:content-copy"></ha-icon>${t("labels.copy")}</button>`
                : nothing}
            </div>
            ${app
              ? this.image(t("labels.title"))
              : html`<div class="paper" style=${`max-width:${this.page}px;height:${Math.ceil(this._height * this._scale)}px`}>
                  <iframe title=${t("labels.title")} sandbox="allow-same-origin allow-modals" .srcdoc=${sheetDocument(labels, size)} style=${`width:${this.page}px;height:${this._height}px;transform:scale(${this._scale})`} @load=${this.fit}></iframe>
                </div>`}`
        : html`<div class="card"><p class="muted">${t("labels.nothing")}</p></div>`}
      ${canEdit ? this.tags() : nothing}
    `;
  }

  private printButton() {
    return html`<button class="primary" @click=${this.print}><ha-icon icon="mdi:printer"></ha-icon>${t("print.print")}</button>`;
  }

  private group({ title, targets }: Group) {
    const keys = targets.map(targetKey);
    const chosen = keys.filter((key) => this._picked.has(key)).length;
    const all = chosen === keys.length;
    return html`<details>
      <summary>${title}${chosen ? html` <span class="muted">${t("labels.chosen", { count: chosen })}</span>` : nothing}</summary>
      <div class="inside">
        ${keys.length > 1 ? html`<button aria-label=${`${t(all ? "labels.none" : "labels.all")}: ${title}`} @click=${() => this.pick(keys, !all)}>${t(all ? "labels.none" : "labels.all")}</button>` : nothing}
        ${targets.map((one, at) => {
          const { name, detail } = written(this.app, one)!;
          return html`<label class="check"><input type="checkbox" .checked=${this._picked.has(keys[at])} @change=${(ev: Event) => this.pick([keys[at]], (ev.target as HTMLInputElement).checked)} />
            <span>${name}${detail && one.kind === "item" ? html`<span class="hint">${detail}</span>` : nothing}</span></label>`;
        })}
      </div>
    </details>`;
  }

  private tags() {
    const { data } = this.app;
    const card = (inside: unknown) => html`<div class="card"><h2>${t("labels.tags")}</h2>${inside}</div>`;
    if (!this.tagsThere) return card(html`<p class="muted">${t("labels.tagsOff")}</p>`);
    return card(html`
      <p>${t("labels.tagsHint")}</p>
      <p class="muted">${t("labels.tagsHow")} ${t("labels.tagsWrite")}</p>
      ${this._tagError ? html`<div class="error-box" role="alert">${this._tagError}</div>` : nothing}
      ${this._tags?.length === 0 ? html`<p>${t("labels.tagsNone")}</p>` : nothing}
      ${(this._tags ?? []).map((tag) => {
        const link = data.tag_links[tag.id];
        const current = link ? targetKey(link) : "";
        return html`<div class="tag">
          <h3>${tag.name || tag.id}</h3>
          <label>${t("labels.tagOn")}
            <select @change=${(ev: Event) => {
              const key = (ev.target as HTMLSelectElement).value;
              void this.link(tag, key ? { ...targetFrom(key), notify: link?.notify ?? true } : undefined);
            }}>
              <option value="" ?selected=${!link}>${t("labels.tagNothing")}</option>
              ${this.groups.map(({ title, targets }) => html`<optgroup label=${title}>${targets.map((one) => html`<option value=${targetKey(one)} ?selected=${targetKey(one) === current}>${written(this.app, one)!.name}</option>`)}</optgroup>`)}
            </select>
          </label>
          ${link
            ? html`<label class="check"><input type="checkbox" .checked=${link.notify} @change=${(ev: Event) => this.link(tag, { ...link, notify: (ev.target as HTMLInputElement).checked })} /><span>${t("labels.tagNotify")}</span></label>`
            : nothing}
        </div>`;
      })}
      <button @click=${this.loadTags}><ha-icon icon="mdi:refresh"></ha-icon>${t("labels.tagsAgain")}</button>
    `);
  }

  static styles = [
    shared,
    imageStyles,
    css`
      p {
        margin: 0 0 8px;
      }
      .choices {
        margin-top: 6px;
      }
      .hintline {
        margin: -6px 0 14px;
      }
      .list {
        padding: 16px 0 0;
        overflow: hidden;
      }
      .list h2 {
        padding: 0 16px 8px;
        margin: 0;
      }
      details {
        border-top: 1px solid var(--divider-color);
      }
      summary {
        padding: 0 16px;
        line-height: 48px;
        cursor: pointer;
      }
      .inside {
        padding: 0 16px 8px;
      }
      .inside button {
        margin-bottom: 12px;
      }
      .check {
        margin: 0;
        padding: 8px 0;
        overflow-wrap: anywhere;
      }
      .linkline {
        display: flex;
        flex-direction: column;
        margin-top: 12px;
      }
      code {
        overflow-wrap: anywhere;
        user-select: all;
        font-size: 13px;
      }
      .paper {
        position: relative;
        overflow: hidden;
        margin: 0 auto 12px;
        background: #fff;
        border-radius: 6px;
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
      }
      iframe {
        display: block;
        border: 0;
        background: #fff;
        transform-origin: 0 0;
      }
      .tag {
        margin: 16px 0;
        padding-top: 12px;
        border-top: 1px solid var(--divider-color);
      }
      h3 {
        font-size: 16px;
        font-weight: 500;
        margin: 0 0 8px;
        overflow-wrap: anywhere;
      }
    `,
  ];
}
define("swizzle-labels-view", LabelsView);
