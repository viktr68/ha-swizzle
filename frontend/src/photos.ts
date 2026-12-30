// Photos of a drink, a version, a bottle or a pour (SPEC §3). They are behind Home Assistant's login, and a picture
// on a page can't log in, so each is shown by an address that is signed for a day.

import { LitElement, css, html, nothing } from "lit";
import { api, type Hass, type PhotosOf } from "./api";
import type { App } from "./app";
import { define } from "./define";
import "./delete-button";
import { t } from "./i18n/index.ts";
import { shared } from "./styles";

const URL_OF = "/api/swizzle/photos";
const SIGNED_FOR = 24 * 3600; // seconds
const REUSED_FOR = 12 * 3600 * 1000; // ms
const signed = new Map<string, { at: number; url: Promise<string> }>();

function photoUrl(hass: Hass, id: string, small: boolean): Promise<string> {
  const path = `${URL_OF}/${id}${small ? "/thumb" : ""}`;
  const there = signed.get(path);
  if (there && Date.now() - there.at < REUSED_FOR) return there.url;
  const url = hass.callWS<{ path: string }>({ type: "auth/sign_path", path, expires: SIGNED_FOR }).then((answer) => answer.path);
  url.catch(() => signed.delete(path));
  signed.set(path, { at: Date.now(), url });
  return url;
}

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
  const answer = await hass.fetchWithAuth!(URL_OF, { method: "POST", body });
  if (answer.ok) return (await answer.json()).id;
  const said = await answer.json().catch(() => ({}));
  throw { message: answer.statusText, ...said, translation_domain: "swizzle", translation_key: said.translation_key ?? (answer.status === 413 ? "photo_too_big" : undefined) };
}

/** One small photo that isn't tapped by itself: in a list. */
class Photo extends LitElement {
  static properties = { hass: { attribute: false }, photoId: { attribute: false }, small: { attribute: false }, _src: { state: true } };
  hass!: Hass;
  photoId = "";
  small = true;
  _src = "";
  private _of = "";

  protected willUpdate() {
    const of = `${this.photoId}/${this.small}`;
    if (of === this._of) return;
    this._of = of;
    this._src = "";
    photoUrl(this.hass, this.photoId, this.small).then(
      (url) => {
        if (of === this._of) this._src = url;
      },
      () => undefined,
    );
  }
  render() {
    return this._src ? html`<img src=${this._src} alt="" />` : nothing;
  }
  static styles = css`
    :host {
      display: block;
      overflow: hidden;
      border-radius: 8px;
      background: var(--secondary-background-color);
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: var(--swizzle-photo-fit, cover);
    }
  `;
}
define("swizzle-photo", Photo);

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
  /** A photo of something else, shown while there is none here, and what to say of it. It isn't deleted from here. */
  borrowed?: { id: string; text: string };
  _busy = false;
  /** The photo that is shown large. */
  _open = "";

  render() {
    const { hass } = this.app;
    return html`
      <div class="strip">
        ${this.ids.map(
          (id, i) => html`<button class="photo" aria-label=${t("photos.open", { n: i + 1, all: this.ids.length })} @click=${() => this.open(id)}>
            <swizzle-photo .hass=${hass} .photoId=${id}></swizzle-photo>
          </button>`,
        )}
        ${!this.ids.length && this.borrowed
          ? html`<div class="borrowed">
              <button class="photo" aria-label=${t("photos.open", { n: 1, all: 1 })} @click=${() => this.open(this.borrowed!.id)}>
                <swizzle-photo .hass=${hass} .photoId=${this.borrowed.id}></swizzle-photo>
              </button>
              <span class="muted">${this.borrowed.text}</span>
            </div>`
          : nothing}
        ${this.can
          ? html`<label class="button ${this._busy ? "busy" : ""}">
              <ha-icon icon="mdi:camera-plus-outline"></ha-icon>${this._busy ? t("photos.adding") : this.text || t("photos.add")}
              <input type="file" accept=${TYPES.join(",")} multiple ?disabled=${this._busy} @change=${this.add} />
            </label>`
          : nothing}
      </div>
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
      .borrowed {
        display: flex;
        flex: 1 1 100%;
        align-items: center;
        gap: 12px;
      }
      .borrowed button {
        flex: none;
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
