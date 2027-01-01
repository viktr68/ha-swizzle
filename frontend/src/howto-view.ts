// How to shake, stir and so on (SPEC §7.1): the list of them, and one page each. Text only.

import { LitElement, css, html } from "lit";
import { define } from "./define";
import { howtoSteps, HOWTOS, isHowto, type Howto } from "./howto.ts";
import { howtoPath, otherHowtos } from "./howto-parts";
import { colon, t } from "./i18n/index.ts";
import { follow } from "./nav";
import { recipeStyles, shared } from "./styles";

class HowtoView extends LitElement {
  static properties = { howto: { attribute: false } };
  /** Which one; empty: the list. */
  howto = "";

  render() {
    const id = this.howto;
    if (!id) {
      return html`<div class="card list">
        <div class="top"><h2>${t("howto.title")}</h2><p class="muted">${t("howto.about")}</p></div>
        ${HOWTOS.map((one) => {
          const path = howtoPath(one);
          return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><span>${t(`howto.${one}`)}</span><span class="muted">${t(`howto.${one}_why`)}</span></a>`;
        })}
      </div>`;
    }
    if (!isHowto(id)) return html`<div class="card"><p class="muted">${t("howto.gone")}</p></div>`;
    return html`<div class="card">
        <h2>${t(`howto.${id}`)}</h2>
        <p class="muted">${t(`howto.${id}_why`)}</p>
        <ol class="steps">${howtoSteps(id).map((step) => html`<li>${step}</li>`)}</ol>
        <p class="tip"><b>${t("howto.tip")}${colon()}</b> ${t(`howto.${id}_tip`)}</p>
      </div>
      <nav aria-label=${t("howto.title")}>${otherHowtos(id).map((one) => this.pill(one))}</nav>`;
  }

  private pill(id: Howto) {
    const path = howtoPath(id);
    return html`<a class="pill" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${t(`howto.${id}`)}</a>`;
  }

  static styles = [
    shared,
    recipeStyles,
    css`
      p {
        margin: 0;
      }
      .steps {
        margin: 12px 0;
        font-size: 17px;
        line-height: 1.5;
      }
      .steps li {
        margin-bottom: 8px;
      }
      .tip {
        padding: 12px;
        border-radius: 8px;
        background: var(--secondary-background-color);
      }
      nav {
        display: flex;
        flex-wrap: wrap;
        gap: 0 8px;
        margin: 0 4px 12px;
      }
      .list {
        padding: 0;
        overflow: hidden;
      }
      .top {
        padding: 16px;
      }
      .row {
        display: flex;
        flex-direction: column;
        padding: 12px 16px;
        border-top: 1px solid var(--divider-color);
        color: inherit;
        text-decoration: none;
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
    `,
  ];
}
define("swizzle-howto-view", HowtoView);
