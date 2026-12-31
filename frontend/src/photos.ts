// The photos of a drink, a version, a bottle or a pour (SPEC §3), shown large, added and deleted.

import { LitElement, css, html, nothing } from "lit";
import { api, type Hass, type PhotosOf } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { t } from "./i18n/index.ts";
import { URL_OF } from "./photo";
import { shared } from "./styles";

/** What the server reads. Without HEIC here, an iPhone hands over a JPEG. */
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const LARGEST = 15 * 1024 * 1024;

/** A picture that is too big, or of another sort, made into a JPEG where the browser can read it. */
async function prepared(file: File): Promise<Blob> {
  if (TYPES.includes(file.type) && file.size <= LARGEST) return file;
  try {
    const picture = await createImageBitmap(file);
    const scale = Math.min(1, 3000 / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [Math.round(picture.width * scale), Math.round(picture.height * scale)];
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return await new Promise((done) => canvas.toBlob((blob) => done(blob ?? file), "image/jpeg", 0.9));
  } catch {
    return file; // the server says what is wrong with it
  }
}

async function upload(hass: Hass, file: File): Promise<string> {
  const body = new FormData();
  body.append("file", await prepared(file), "photo");
  const answer = await hass.fetchWithAuth(URL_OF, { method: "POST", body });
  if (answer.ok) return (await answer.json()).id;
  const said = await answer.json().catch(() => ({}));
  throw { message: answer.statusText, ...said, translation_domain: "swizzle", translation_key: said.translation_key ?? (answer.status === 413 ? "photo_too_big" : undefined) };
}

/** The photos of something, with a button to add one. */
class Photos extends LitElement {
  static properties = {
    app: { attribute: false },
    of: { attribute: false },
    idOf: { attribute: false },
    ids: { attribute: false },
    can: { attribute: false },
    text: { attribute: false },
    borrowed: { attribute: false },
    large: { attribute: false },
    above: { attribute: false },
    _busy: { state: true },
    _open: { state: true },
  };
  app!: App;
  of: PhotosOf = "pour";
  idOf = "";
  ids: string[] = [];
  /** Whether the viewer may add and delete. */
  can = false;
  /** What the button says, where "Add a photo" alone doesn't tell of what. */
  text = "";
  /** A photo of something else, for `large` while there is none here, and what to say of it. It isn't deleted from here. */
  borrowed?: { id: string; text: string };
  /** Show just the first one, as wide as there is room for. */
  large = false;
  /** The one that is shown large somewhere else, and is left out here. */
  above = "";
  _busy = false;
  /** The photo that is shown large. */
  _open = "";

  render() {
    const { hass } = this.app;
    return html`
      ${this.large ? this.lead() : this.strip()}
      <dialog aria-label=${t("photos.photo")} @close=${() => (this._open = "")} @click=${(ev: Event) => ev.target === ev.currentTarget && this.close()}>
        ${this._open
          ? html`<swizzle-photo class="large" .hass=${hass} .photoId=${this._open} .small=${false} @click=${this.close}></swizzle-photo>
              <div class="actions">
                <button autofocus @click=${this.close}>${t("photos.close")}</button>
                ${this.can && this.ids.includes(this._open) ? html`<swizzle-delete-button text=${t("photos.delete")} @confirmed=${this.discard}></swizzle-delete-button>` : nothing}
              </div>`
          : nothing}
      </dialog>
    `;
  }

  private lead() {
    const id = this.ids[0] ?? this.borrowed?.id;
    return id
      ? html`<button class="lead" aria-label=${t("photos.open", { n: 1, all: this.ids.length || 1 })} @click=${() => this.open(id)}>
            <swizzle-photo .hass=${this.app.hass} .photoId=${id} .small=${false} .sides=${true}></swizzle-photo>
          </button>
          ${this.ids.length ? nothing : html`<p class="muted">${this.borrowed!.text}</p>`}`
      : nothing;
  }

  private strip() {
    return html`<div class="strip">
      ${this.ids.map((id, i) =>
        id === this.above
          ? nothing
          : html`<button class="photo" aria-label=${t("photos.open", { n: i + 1, all: this.ids.length })} @click=${() => this.open(id)}>
              <swizzle-photo .hass=${this.app.hass} .photoId=${id}></swizzle-photo>
            </button>`,
      )}
      ${this.can
        ? html`<label class="button ${this._busy ? "busy" : ""}">
            <ha-icon icon="mdi:camera-plus-outline"></ha-icon>${this._busy ? t("photos.adding") : this.text || t("photos.add")}
            <input type="file" accept=${TYPES.join(",")} multiple ?disabled=${this._busy} @change=${this.add} />
          </label>`
        : nothing}
    </div>`;
  }

  private get dialog(): HTMLDialogElement {
    return this.renderRoot.querySelector("dialog")!;
  }
  private open(id: string) {
    this._open = id;
    void this.updateComplete.then(() => this.dialog.showModal());
  }
  private close = () => this.dialog.close();

  private async add(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = "";
    const { hass, run } = this.app;
    this._busy = true;
    // One at a time: each is safe before the next, and a phone isn't asked to hold them all.
    let ids = this.ids;
    for (const file of files) {
      const id = await run(upload(hass, file));
      if (!id || (await run(api.setPhotos(hass, this.of, this.idOf, [...ids, id]))) === undefined) break;
      ids = [...ids, id];
    }
    this._busy = false;
  }

  private discard = async () => {
    const id = this._open;
    this.close();
    await this.app.run(api.setPhotos(this.app.hass, this.of, this.idOf, this.ids.filter((one) => one !== id)));
  };

  static styles = [
    shared,
    css`
      .strip {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      button.photo {
        width: 96px;
        height: 96px;
        padding: 0;
        border: 0;
        border-radius: 8px;
      }
      button.lead {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        border-radius: 8px;
      }
      /* As on the drink card: wide enough for a photo taken upright to keep its glass. */
      .lead swizzle-photo {
        height: auto;
        aspect-ratio: 4 / 3;
        max-height: 340px;
        --swizzle-photo-least: 453px; /* so that where it is wider, no more of its height is cut off than here */
      }
      p {
        margin: 6px 0 0;
      }
      swizzle-photo {
        width: 100%;
        height: 100%;
      }
      label.button {
        position: relative;
        margin: 0;
        color: var(--primary-color);
      }
      label.busy {
        opacity: 0.5;
      }
      label input:not([type="checkbox"]) {
        position: absolute;
        inset: 0;
        min-height: 0;
        margin: 0;
        opacity: 0;
        cursor: pointer;
      }
      label:focus-within {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
      dialog {
        box-sizing: border-box;
        max-width: min(96vw, 1100px);
        max-height: 96vh;
        max-height: 96dvh; /* what a phone's own bars leave: the buttons are at the bottom */
        padding: 12px;
        border: 0;
        border-radius: 12px;
        color: inherit;
        background: var(--card-background-color);
      }
      dialog::backdrop {
        background: rgba(0, 0, 0, 0.8);
      }
      .large {
        --swizzle-photo-fit: contain;
        width: min(90vw, 1070px);
        height: calc(92vh - 90px);
        height: calc(92dvh - 90px);
        margin-bottom: 10px;
        background: none;
      }
    `,
  ];
}
define("swizzle-photos", Photos);
