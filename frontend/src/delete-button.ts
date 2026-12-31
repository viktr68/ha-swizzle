// A Delete button that asks once more in its own place, and fires "confirmed" on the second tap. With other words
// it asks before anything else that can't be taken back.

import { LitElement, html } from "lit";
import { define } from "./define";
import { t } from "./i18n/index.ts";
import { shared } from "./styles";

class DeleteButton extends LitElement {
  static properties = { label: {}, text: {}, sure: {}, yes: {}, main: { type: Boolean }, plain: { type: Boolean }, disabled: { type: Boolean }, _asking: { state: true } };
  /** What a screen reader says when "Delete" alone doesn't tell what. */
  label = "";
  /** What the button says, when "Delete" alone doesn't. */
  text = "";
  /** What it asks, and what the button that does it then says. */
  sure = "";
  yes = "";
  /** Not something to be wary of, but what the page is for. */
  main = false;
  /** Not something to be wary of either, but not what the page is for right now. */
  plain = false;
  disabled = false;
  _asking = false;

  render() {
    const look = this.main ? "primary" : this.plain ? "" : "danger";
    if (!this._asking) {
      return html`<button class=${look} ?disabled=${this.disabled} aria-label=${this.label || this.text || t("common.delete")} @click=${() => (this._asking = true)}>${this.text || t("common.delete")}</button>`;
    }
    return html`<span class="actions" role="group" aria-label=${this.sure || t("common.deleteSure")}>
      <span>${this.sure || t("common.deleteSure")}</span>
      <button class=${look} @click=${this.confirmed}>${this.yes || t("common.delete")}</button>
      <button @click=${() => (this._asking = false)}>${t(this.sure ? "common.cancel" : "common.keep")}</button>
    </span>`;
  }

  private confirmed() {
    this._asking = false;
    this.dispatchEvent(new CustomEvent("confirmed"));
  }

  static styles = shared;
}
define("swizzle-delete-button", DeleteButton);
