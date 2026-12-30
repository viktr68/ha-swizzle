// One photo (SPEC §3). Photos are behind Home Assistant's login, and a picture on a page can't log in, so each is
// shown by an address that is signed for a day. Apart from photos.ts because the dashboard cards need no more.

import { LitElement, css, html, nothing } from "lit";
import type { Hass } from "./api";
import { define } from "./define";
import { showGlass } from "./glass-view";

export const URL_OF = "/api/swizzle/photos";
const SIGNED_FOR = 24 * 3600; // seconds
const REUSED_FOR = 12 * 3600 * 1000; // ms
const signed = new Map<string, { at: number; url: Promise<string> }>();

export function photoUrl(hass: Hass, id: string, small: boolean): Promise<string> {
  const path = `${URL_OF}/${id}${small ? "/thumb" : ""}`;
  const there = signed.get(path);
  if (there && Date.now() - there.at < REUSED_FOR) return there.url;
  const url = hass.callWS<{ path: string }>({ type: "auth/sign_path", path, expires: SIGNED_FOR }).then((answer) => answer.path);
  url.catch(() => signed.delete(path));
  signed.set(path, { at: Date.now(), url });
  return url;
}

/** One photo that isn't tapped by itself: in a list, on a card. */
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

/** The picture beside a name: the photo when there is one, else the glass, `side` CSS pixels wide and high. */
export function picture(hass: Hass, photoId: string | undefined, glass: string | null, side: number) {
  return html`<span class="pic">${photoId ? html`<swizzle-photo .hass=${hass} .photoId=${photoId}></swizzle-photo>` : showGlass(glass, side)}</span>`;
}
