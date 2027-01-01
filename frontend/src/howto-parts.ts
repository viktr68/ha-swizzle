// Links to the how-to pages (SPEC §7.1), for the screens where a recipe is followed.

import { css, html, nothing } from "lit";
import { HOWTOS, type Howto } from "./howto.ts";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";
import type { Step } from "./recipes";

export const howtoPath = (id?: Howto): string => (id ? toPath("drinks", "howto", id) : toPath("drinks", "howto"));

export function howtoLink(id: Howto) {
  const path = howtoPath(id);
  return html`<a class="howto" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon icon="mdi:help-circle-outline"></ha-icon>${t(`howto.${id}`)}</a>`;
}

/** The steps, each followed by the page about it. */
export const stepList = (steps: Step[]) => html`<ol class="steps">${steps.map(({ text, howto }) => html`<li>${text}${howto ? html` ${howtoLink(howto)}` : nothing}</li>`)}</ol>`;

export const otherHowtos = (id: Howto): Howto[] => HOWTOS.filter((one) => one !== id);

export const howtoStyles = css`
  .howto {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    /* Room for a finger, without making the line taller. */
    padding: 6px 0;
    margin: -6px 0;
    font-size: 14px;
    color: var(--primary-color);
    text-decoration: none;
    white-space: nowrap;
  }
  .howto ha-icon {
    --mdc-icon-size: 16px;
  }
`;
