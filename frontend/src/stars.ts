// Five stars with halves (SPEC §4, Pour): to look at, and to set.

import { LitElement, css, html, nothing, svg } from "lit";
import { define } from "./define";
import { language, t } from "./i18n/index.ts";
import { shared } from "./styles";

const STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z";
const five = [0, 1, 2, 3, 4].map((i) => svg`<path d=${STAR} transform=${`translate(${i * 24} 0)`} />`);

const inWords = (stars: number): string => t("log.stars", { n: stars.toLocaleString(language(), { maximumFractionDigits: 1 }) });

/** `height` in CSS pixels. */
function draw(value: number, height: number) {
  return svg`<svg height=${height} width=${height * 5} viewBox="0 0 120 24" aria-hidden="true">
    <g fill="var(--divider-color)">${five}</g>
    <svg width=${value * 24} height="24"><g fill="var(--swizzle-star-color, #f5a623)">${five}</g></svg>
  </svg>`;
}

/** Stars to look at. */
export const starsOf = (value: number, height = 16) => html`<span role="img" aria-label=${inWords(value)} style="display:inline-flex">${draw(value, height)}</span>`;

/** Stars to set: tap or drag over them, or use the arrow keys. Fires "rated" with the number, or null when taken away. */
class Stars extends LitElement {
  static properties = { value: { attribute: false }, disabled: { type: Boolean }, _held: { state: true } };
  value: number | null = null;
  disabled = false;
  /** While the finger is down. */
  _held: number | null = null;

  render() {
    const value = this._held ?? this.value ?? 0;
    return html`<div class="line">
      <span class="stars" @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${() => (this._held = null)}>
        <input type="range" min="0" max="5" step="0.5" ?disabled=${this.disabled} aria-label=${t("log.yourRating")} aria-valuetext=${value ? inWords(value) : t("log.notRated")}
          .value=${String(value)} @change=${(ev: Event) => this.rated(Number((ev.target as HTMLInputElement).value))} />
        ${draw(value, 36)}
      </span>
      ${this.value !== null && !this.disabled ? html`<button aria-label=${t("log.unrate")} @click=${() => this.rated(0)}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
    </div>`;
  }

  /** The left part of a star is a half. */
  private at(ev: PointerEvent): number {
    const box = (ev.currentTarget as HTMLElement).getBoundingClientRect();
    const place = Math.min(Math.max((ev.clientX - box.left) / box.width, 0), 0.999) * 5;
    return Math.floor(place) + (place % 1 < 0.45 ? 0.5 : 1);
  }
  private down(ev: PointerEvent) {
    if (this.disabled || ev.button) return;
    (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    this._held = this.at(ev);
  }
  private move(ev: PointerEvent) {
    if (this._held !== null) this._held = this.at(ev);
  }
  private up(ev: PointerEvent) {
    if (this._held === null) return;
    const stars = this.at(ev);
    this._held = null;
    this.rated(stars);
  }
  private rated(stars: number) {
    const value = stars || null;
    if (value === this.value) return;
    this.value = value; // shown at once; the data follows
    this.dispatchEvent(new CustomEvent("rated", { detail: value }));
  }

  static styles = [
    shared,
    css`
      .line {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
      }
      .stars {
        position: relative;
        line-height: 0;
        cursor: pointer;
        touch-action: pan-y;
        border-radius: 8px;
      }
      .stars:has(input:disabled) {
        cursor: default;
      }
      .stars:has(input:focus-visible) {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
      }
      /* For the keyboard and screen readers; the stars are what is seen and tapped. */
      input[type="range"] {
        position: absolute;
        inset: 0;
        min-height: 0;
        height: 100%;
        margin: 0;
        padding: 0;
        opacity: 0;
        pointer-events: none;
      }
      button {
        width: 40px;
        padding: 0;
        border: 0;
        color: var(--secondary-text-color);
      }
      ha-icon {
        --mdc-icon-size: 20px;
      }
    `,
  ];
}
define("swizzle-stars", Stars);
