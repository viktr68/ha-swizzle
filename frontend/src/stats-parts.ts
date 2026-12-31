// What Stats and Your year have in common: a drink in a list, stars with what they are from, and bars.

import { css, html, nothing } from "lit";
import type { DrinkRef, Rated } from "./api";
import type { App } from "./app";
import { openVersion } from "./drink-parts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";
import { picture } from "./photo";
import type { Version } from "./recipes";
import { drinkName, starsText } from "./stats";
import { starsOf } from "./stars";

/** The stars as a number too, and how many pours they are from. */
export const ratedText = ({ stars, pours }: Rated) =>
  html`<span class="muted rated">${starsOf(stars)}<span>${starsText(stars)} · ${t("stats.from", { count: pours })}</span></span>`;

/** A drink in a list, with a line under its name. One that was deleted leads nowhere. `version`: the one it is about, which it opens. */
export function drinkLine(app: App, one: DrinkRef, about: unknown = nothing, end: unknown = nothing, version?: Version) {
  const { book, hass } = app;
  const drink = book.drink(one.drink_id);
  const inside = html`${picture(hass, drink && book.cover(drink, version), (version ?? drink?.house)?.glass ?? null, IN_LIST)}
    <span class="what"><span>${drinkName(one, book)}</span>${about}</span>${end}`;
  if (!drink) return html`<div class="row">${inside}</div>`;
  const path = toPath("drinks", "drink", drink.id);
  const go = (ev: MouseEvent) => {
    if (version) openVersion(version);
    follow(ev, path);
  };
  return html`<a class="row" href=${path} @click=${go}>${inside}</a>`;
}

/** Bars from one line, the longest as wide as there is room for. The figure is written after each. */
export function barList(rows: { name: string; count: number }[]) {
  const most = Math.max(...rows.map((one) => one.count));
  return html`<ul class="bars">
    ${rows.map(
      ({ name, count }) => html`<li>
        <span class="name">${name}</span>
        <span class="figure">${t("stats.times", { count })}</span>
        <span class="track" aria-hidden="true"><span class="fill" style=${`width:${(100 * count) / most}%`}></span></span>
      </li>`,
    )}
  </ul>`;
}

export const statStyles = css`
  .head {
    padding: 16px 16px 8px;
  }
  .head p,
  .head h2 {
    margin: 0;
  }
  .head h2 {
    font-size: 17px;
  }
  .card > h2 {
    font-size: 17px;
  }
  .card > p {
    margin: 0;
  }
  .head + .row {
    border-top: 0;
  }
  .rated {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 8px;
  }
  .end {
    flex: none;
    font-size: 14px;
    color: var(--secondary-text-color);
  }
  .bars {
    list-style: none;
    margin: 12px 0 0;
    padding: 0;
  }
  .bars li {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 2px 12px;
    margin-top: 10px;
    font-size: 14px;
  }
  .bars .name {
    overflow-wrap: anywhere;
  }
  .bars .figure {
    color: var(--secondary-text-color);
  }
  .bars .track {
    grid-column: 1 / -1;
    display: block;
  }
  .fill {
    display: block;
    box-sizing: border-box;
    height: 10px;
    min-width: 4px;
    border-radius: 0 4px 4px 0;
    background: var(--primary-color);
  }
  .fill.rest {
    background: var(--secondary-text-color);
  }
  @media (forced-colors: active) {
    .fill {
      background: CanvasText;
    }
    .fill.rest {
      background: GrayText;
    }
  }
  ha-icon {
    --mdc-icon-size: 20px;
  }
`;
