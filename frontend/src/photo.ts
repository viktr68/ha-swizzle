// One photo (SPEC §3). Photos are behind Home Assistant's login, and a picture on a page can't log in, so each is
// shown by an address that is signed for a day. Apart from photos.ts because the dashboard cards need no more.

import { LitElement, css, html, nothing } from "lit";
import type { Hass } from "./api";
import { define } from "./define";
import { showGlass, SMALL } from "./glass-view";
import { isStudio, studioUrl } from "./studio.ts";

export const URL_OF = "/api/swizzle/photos";
const SIGNED_FOR = 24 * 3600; // seconds
const REUSED_FOR = 12 * 3600 * 1000; // ms
const signed = new Map<string, { at: number; url: Promise<string> }>();

export function photoUrl(hass: Hass, id: string, small: boolean): Promise<string> {
  if (isStudio(id)) return Promise.resolve(studioUrl(id, small)); // ships with Swizzle, and is no secret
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
  static properties = { hass: { attribute: false }, photoId: { attribute: false }, small: { attribute: false }, sides: { attribute: false }, _src: { state: true } };
  hass!: Hass;
  photoId = "";
  small = true;
  /** Where it is wider than high: show a studio picture whole, and carry its plain backdrop on to the sides. A photo
   *  keeps as much of its height as `--swizzle-photo-least` allows, and lies blurred behind itself. */
  sides = false;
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
    if (!this._src) return nothing;
    if (this.sides && !isStudio(this.photoId))
      return html`<span class="behind" style=${`background-image: url("${this._src}")`}></span><img class="most" src=${this._src} alt="" />`;
    const side = (which: string) => html`<span class="side ${which}" style=${`background-image: url("${this._src}")`}></span>`;
    return html`${this.sides ? html`${side("left")}${side("right")}` : nothing}<img class=${this.sides ? "whole" : ""} src=${this._src} alt="" />`;
  }
  static styles = css`
    :host {
      display: block;
      position: relative;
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
    img.whole {
      position: relative;
      width: auto;
      aspect-ratio: 1;
      margin: 0 auto;
      /* Into the backdrop beside it, so that its edge can't be seen. */
      -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
      mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
    }
    img.most {
      position: relative;
      width: auto;
      min-width: min(100%, var(--swizzle-photo-least, 100%));
      max-width: 100%;
      margin: 0 auto;
    }
    .behind {
      position: absolute;
      inset: -32px;
      background: center / cover;
      filter: blur(24px);
    }
    /* The picture's outermost strip, drawn out from its middle to beyond the edge. */
    .side {
      position: absolute;
      inset: -12px;
      background-size: 4000% 100%;
      filter: blur(8px);
    }
    .side.left {
      right: 50%;
    }
    .side.right {
      left: 50%;
      background-position: 100% 0;
    }
  `;
}
define("swizzle-photo", Photo);

/** The picture beside a name: the photo when there is one, else the glass, `side` CSS pixels wide and high. */
export function picture(hass: Hass, photoId: string | undefined, glass: string | null, side: number) {
  if (photoId && isStudio(photoId)) return html`<span class="pic">${showStudio(photoId, side)}</span>`;
  return html`<span class="pic">${photoId ? html`<swizzle-photo .hass=${hass} .photoId=${photoId}></swizzle-photo>` : showGlass(glass, side)}</span>`;
}

/** A studio picture where a glass would stand, and shown as that is. */
const showStudio = (id: string, side: number) =>
  html`<img class="glass" alt="" loading="lazy" src=${studioUrl(id, side <= SMALL)} width=${side} height=${side} style=${`flex: none; border-radius: ${side <= SMALL ? 8 : 12}px`} />`;
