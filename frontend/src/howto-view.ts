// How to shake, stir and so on (SPEC §7.1): the list of them, and one page each.

import { LitElement, css, html } from "lit";
import { define } from "./define";
import { howtoSteps, HOWTOS, isHowto, TOOLS_FOR, type Howto } from "./howto.ts";
import { howtoPath, howtoStyles, otherHowtos } from "./howto-parts";
import { colon, t } from "./i18n/index.ts";
import { follow } from "./nav";
import { recipeStyles, shared } from "./styles";
import { howtoPic, toolList, toolStyles } from "./tool-parts";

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
          return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${howtoPic(one, 56, true)}<span class="words"><span>${t(`howto.${one}`)}</span><span class="muted">${t(`howto.${one}_why`)}</span></span></a>`;
        })}
      </div>`;
    }
    if (!isHowto(id)) return html`<div class="card"><p class="muted">${t("howto.gone")}</p></div>`;
    return html`<div class="card">
        <h2>${t(`howto.${id}`)}</h2>
        <p class="muted">${t(`howto.${id}_why`)}</p>
        <div class="how">
          ${howtoPic(id, 720)}
          <div class="words">
            <h4>${t("recipe.tools")}</h4>
            ${toolList(TOOLS_FOR[id], 56, id)}
            <ol class="steps">${howtoSteps(id).map((step) => html`<li>${step}</li>`)}</ol>
          </div>
        </div>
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
    howtoStyles,
    toolStyles,
    css`
      p {
        margin: 0;
      }
      /* The picture beside the words, or above them where there is no room for both. */
      .how {
        display: flex;
        flex-wrap: wrap;
        gap: 12px 20px;
        margin-top: 12px;
      }
      .how > img {
        flex: 1 1 280px;
        min-width: 0;
        max-width: 100%;
        height: auto;
        align-self: flex-start;
        border-radius: 12px;
      }
      .how > .words {
        flex: 1 1 280px;
        min-width: 0;
      }
      h4 {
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
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        border-top: 1px solid var(--divider-color);
        color: inherit;
        text-decoration: none;
      }
      .row img {
        flex: none;
        border-radius: 8px;
      }
      .row .words {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .row:focus-visible {
        outline-offset: -2px;
      }
    `,
  ];
}
define("swizzle-howto-view", HowtoView);
