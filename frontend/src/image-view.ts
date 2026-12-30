// What the printed menu and the recipe card have in common (SPEC §7c): an image drawn on this device, drawn again
// when a choice changes, to share or to save. What is seen is the very file that is handed on.

import { LitElement, css, html, nothing, type PropertyDeclarations } from "lit";
import type { App } from "./app";
import { imageFile } from "./canvas.ts";
import { errorText, t } from "./i18n/index.ts";

/**
 * "ios" or "android" inside the Home Assistant app, else undefined. Neither can print: a page's own print() does
 * nothing there.
 */
export function companionApp(): "ios" | "android" | undefined {
  const inside = window as { externalApp?: unknown; webkit?: { messageHandlers?: { getExternalAuth?: unknown } } };
  if (inside.externalApp) return "android";
  return inside.webkit?.messageHandlers?.getExternalAuth ? "ios" : undefined;
}

export abstract class ImageView extends LitElement {
  static properties: PropertyDeclarations = { app: { attribute: false }, _file: { state: true }, _error: { state: true }, _url: { state: true } };
  app!: App;
  _file?: File;
  _url = "";
  _error = "";
  private drawn = "";
  private turn = 0;

  /** What the image depends on, as text. Empty: there is nothing to draw. */
  protected abstract get what(): string;
  /** Draw it, and say what to call the file. */
  protected abstract draw(canvas: HTMLCanvasElement): Promise<string>;

  protected updated() {
    const { what } = this;
    if (what === this.drawn) return;
    this.drawn = what;
    // The picture stays until the next is there, but the one before isn't to be saved or shared as this.
    this._file = undefined;
    if (what) void this.redraw();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.turn++;
    this.show(undefined);
    this.drawn = "";
  }

  private show(file: File | undefined) {
    if (this._url) URL.revokeObjectURL(this._url);
    this._file = file;
    this._url = file ? URL.createObjectURL(file) : "";
  }

  private async redraw() {
    const turn = ++this.turn;
    try {
      // Its own each time, so a later choice isn't drawn over by this one.
      const canvas = document.createElement("canvas");
      const name = await this.draw(canvas);
      if (turn !== this.turn) return;
      const file = await imageFile(canvas, name);
      if (turn !== this.turn) return;
      this._error = file ? "" : t("print.failed");
      this.show(file);
    } catch (err) {
      if (turn === this.turn) this._error = errorText(err);
    }
  }

  private get canShare(): boolean {
    try {
      return !!this._file && !!navigator.canShare?.({ files: [this._file] });
    } catch {
      return false;
    }
  }

  private share = async () => {
    try {
      await navigator.share({ files: [this._file!] });
    } catch (err) {
      // Closed without choosing anybody.
      if ((err as DOMException | undefined)?.name !== "AbortError") this._error = errorText(err);
    }
  };

  /** `first`: what comes before sharing and saving. */
  protected actions(first: unknown = nothing) {
    const { canShare } = this;
    const main = first === nothing;
    return html`${this._error ? html`<div class="error-box" role="alert">${this._error}</div>` : nothing}
      <div class="actions">
        ${first}
        ${canShare ? html`<button class=${main ? "primary" : ""} @click=${this.share}><ha-icon icon="mdi:share-variant"></ha-icon>${t("print.share")}</button>` : nothing}
        ${this._file
          ? html`<a class="button ${main && !canShare ? "primary" : ""}" href=${this._url} download=${this._file.name}><ha-icon icon="mdi:download"></ha-icon>${t("print.save")}</a>`
          : html`<span class="muted">${t("print.making")}</span>`}
      </div>
      <p class="muted">${t("print.madeHere")}${companionApp() ? ` ${t("print.hold")}` : ""}</p>`;
  }

  protected image(text: string) {
    return this._url ? html`<img class="made" src=${this._url} alt=${text} />` : nothing;
  }
}

export const imageStyles = css`
  .made {
    display: block;
    width: 100%;
    margin: 0 auto 12px;
    border-radius: 6px;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
    /* Held on a phone, it can be saved or shared from there. */
    -webkit-touch-callout: default;
  }
  .actions + .muted {
    margin: 12px 0 0;
  }
  ha-icon {
    --mdc-icon-size: 20px;
  }
`;
