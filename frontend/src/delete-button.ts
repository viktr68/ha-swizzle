// A Delete button that asks once more in its own place, and fires "confirmed" on the second tap.

import { LitElement, html } from "lit";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { shared } from "./styles";

class DeleteButton extends LitElement {
  static properties = { label: {}, text: {}, _asking: { state: true } };
  /** What a screen reader says when "Delete" alone doesn't tell what. */
  label = "";
  /** What the button says, when "Delete" alone doesn't. */
  text = "";
  _asking = false;

  render() {
    if (!this._asking) {
      return html`<button class="danger" aria-label=${this.label || this.text || t("common.delete")} @click=${() => (this._asking = true)}>${this.text || t("common.delete")}</button>`;
    }
    return html`<span class="actions" role="group" aria-label=${t("common.deleteSure")}>
      <span>${t("common.deleteSure")}</span>
      <button class="danger" @click=${this.confirmed}>${t("common.delete")}</button>
      <button @click=${() => (this._asking = false)}>${t("common.keep")}</button>
    </span>`;
  }

  private confirmed() {
    this._asking = false;
    this.dispatchEvent(new CustomEvent("confirmed"));
  }

  static styles = shared;
}
define("swizzle-delete-button", DeleteButton);
