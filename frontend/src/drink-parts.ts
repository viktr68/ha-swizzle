// A drink in a list, and the filters above it: the same in Tonight, Drinks and the Want to make list.

import { css, html, nothing } from "lit";
import type { App } from "./app";
import { collectionsOf } from "./collections.ts";
import { IN_LIST } from "./glass-view";
import { colon, language, t, type Key } from "./i18n/index.ts";
import { ALL, byName } from "./model";
import { follow, toPath } from "./nav";
import { picture } from "./photo";
import type { Found } from "./readiness";
import { placeName, STRONG, type Drink, type Version } from "./recipes";

export interface Filters {
  family: string;
  occasion: string;
  origin: string;
  spirit: string;
  strong: string;
  favourite: boolean;
  unmade: boolean;
  /** One of the household's collections, by id. */
  collection: string;
  /** Another drink's id: those that are like it. Only in Tonight. */
  like: string;
}
export const NO_FILTERS: Filters = { family: "", occasion: "", origin: "", spirit: "", strong: "", favourite: false, unmade: false, collection: "", like: "" };

/** Countries under their part of the world, by name. `whole`: a part can be picked too. */
function places(book: App["book"], among: Set<string> | undefined, whole: boolean): [string, string][] {
  return Object.entries(book.lists.countries)
    .map(([part, codes]) => ({ part, name: placeName(part), codes: codes.filter((one) => !among || among.has(one)).map((id) => ({ id, name: placeName(id) })).sort(byName) }))
    .filter(({ codes }) => codes.length)
    .sort(byName)
    .flatMap(({ part, name, codes }): [string, string][] => [...(whole ? [[part, name] as [string, string]] : []), ...codes.map(({ id, name: of }): [string, string] => [id, whole ? `\u2003${of}` : of])]);
}

/** Where a drink is from: a tap on a country takes it away, and the list adds one. */
export function originField({ book }: App, origins: string[], put: (origins: string[]) => void, busy = false) {
  const countries = places(book, undefined, false).map(([id, name]) => ({ id, name })).sort(byName);
  return html`<div class="field">${t("edit.origins")}
    <div class="choices origins" role="group" aria-label=${t("edit.origins")}>
      ${origins.map((one) => html`<button type="button" aria-pressed="true" ?disabled=${busy} @click=${() => put(origins.filter((other) => other !== one))}>${placeName(one)}<ha-icon icon="mdi:close"></ha-icon></button>`)}
    </div>
    ${origins.length < MOST_ORIGINS
      ? html`<select aria-label=${t("edit.addOrigin")} ?disabled=${busy} @change=${(ev: Event) => {
          const select = ev.target as HTMLSelectElement;
          const code = select.value;
          select.value = "";
          if (code) put([...origins, code]);
        }}>
          <option value="">${t("edit.addOrigin")}</option>
          ${countries.filter((one) => !origins.includes(one.id)).map((one) => html`<option value=${one.id}>${one.name}</option>`)}
        </select>`
      : nothing}
  </div>`;
}
/** As fields.py has it. */
const MOST_ORIGINS = 5;

export function filterFields({ book, data }: App, { family, occasion, origin, spirit, strong, favourite, unmade, collection, like }: Filters, set: (change: Partial<Filters>) => void, { alike = false } = {}) {
  const shown = book.drinks.filter((drink) => !drink.hidden);
  const spirits = [...new Set(shown.flatMap((drink) => book.spirits(drink)))].sort(byName);
  const families = book.lists.families.filter((one) => shown.some((drink) => drink.families.includes(one)));
  const occasions = book.lists.occasions.filter((one) => shown.some((drink) => drink.occasions.includes(one)));
  const field = (key: "family" | "occasion" | "origin" | "spirit" | "strong" | "collection" | "like", label: string, any: string, chosen: string, options: [string, string][]) =>
    html`<select aria-label=${label} @change=${(ev: Event) => set({ [key]: (ev.target as HTMLSelectElement).value })}>
      <option value="" ?selected=${!chosen}>${any}</option>
      ${options.map(([value, name]) => html`<option value=${value} ?selected=${value === chosen}>${name}</option>`)}
    </select>`;
  return html`<div class="filters">
    ${field("family", t("drinks.family"), t("drinks.allFamilies"), family, families.map((one) => [one, t(`family.${one}` as Key)]))}
    ${field("occasion", t("drinks.occasion"), t("drinks.allOccasions"), occasion, occasions.map((one) => [one, t(`occasion.${one}` as Key)]))}
    ${field("origin", t("drinks.origin"), t("drinks.allOrigins"), origin, places(book, new Set(shown.flatMap((drink) => drink.origins)), true))}
    ${field("spirit", t("drinks.spirit"), t("drinks.allSpirits"), spirit, spirits.map((one) => [one.id, one.name]))}
    ${field("strong", t("ready.strength"), t("ready.anyStrength"), strong, [["light", t("ready.light", { percent: STRONG })], ["strong", t("ready.strong", { percent: STRONG })]])}
    ${data.collections.length ? field("collection", t("collections.one"), t("collections.any"), collection, collectionsOf(data).map((one) => [one.id, one.name])) : nothing}
    ${alike ? field("like", t("like.filter"), t("like.any"), like, shown.map((one) => [one.id, one.id === like ? t("like.like", { name: one.name }) : one.name])) : nothing}
  </div>
  <div class="choices more">
    <button aria-pressed=${favourite} @click=${() => set({ favourite: !favourite })}>${t("drinks.favourites")}</button>
    <button aria-pressed=${unmade} @click=${() => set({ unmade: !unmade })}>${t("drinks.unmade")}</button>
  </div>`;
}

const ICON = { ready: "mdi:check-circle", swap: "mdi:swap-horizontal-circle", fetch: "mdi:walk", short: "mdi:cart-outline" };

/** How ready it is: a sign and the words. */
export function stateLine({ ready }: Pick<App, "ready">, found: Found, choice: string) {
  return html`<span class="state ${found.match.state}"><ha-icon icon=${ICON[found.match.state]}></ha-icon><span>${ready.text(found, choice)}</span></span>`;
}

/** What in it is past its best, and why. It can be made all the same (SPEC §5). */
export function pastLine({ ready }: Pick<App, "ready">, { match }: Found) {
  const text = ready.past(match.past);
  return text ? html`<span class="state past"><ha-icon icon="mdi:clock-alert-outline"></ha-icon><span>${text}</span></span>` : nothing;
}

/** The mark of the Want to make list. */
export const wantMark = () => html`<span class="state want"><ha-icon icon="mdi:bookmark"></ha-icon><span>${t("want.listed")}</span></span>`;

/** The version last looked at for each drink, so it is still there after Make or an edit. */
const open = new Map<string, string>();
export const openVersion = (version: { id: string; drink_id: string }) => void open.set(version.drink_id, version.id);
export const forgetVersion = (drinkId: string) => void open.delete(drinkId);
export const openedVersion = (drinkId: string): string => open.get(drinkId) ?? "";

/** The row opens the version it shows. `only`: it is for this version, under its own name. `why`: a line of its own, on why it is there. `quiet`: leave out "Ready" under a heading that says so. `mark`: whether to say it is on the list. */
export function drinkRow(app: App, drink: Drink, choice: string, { only, quiet = false, mark = true, why = "" }: { only?: Version; quiet?: boolean; mark?: boolean; why?: string } = {}) {
  const { book, catalog, hass, ready } = app;
  const found = only ? ready.version(only.id, choice) : ready.drink(drink, choice);
  const { version, match } = found;
  const path = toPath("drinks", "drink", drink.id);
  const about = version.lines.map((line) => catalog.inline(line.ingredient_id)).join(", ");
  const silent = quiet && match.state === "ready" && !(choice === ALL && ready.used.length > 1);
  const other = version !== drink.house;
  const hearts = only ? book.favourites(drink).filter((one) => one === only) : book.favourites(drink);
  // Which one it is, unless it is what the row shows.
  const which = hearts.some((one) => one !== version) ? `${colon()} ${hearts.map((one) => one.name).join(", ")}` : "";
  const go = (ev: MouseEvent) => {
    openVersion(version);
    follow(ev, path);
  };
  return html`<a class="row" href=${path} @click=${go}>
    ${picture(hass, book.cover(drink, version), version.glass, IN_LIST)}
    <span class="what">
      ${only && other
        ? html`<span>${version.name}</span><span class="muted">${t("drinks.versionOf", { name: drink.name })}</span>`
        : html`<span>${drink.name}${other ? html` <span class="muted">${version.name}</span>` : nothing}</span>`}
      <span class="muted">${about.charAt(0).toLocaleUpperCase(language()) + about.slice(1)}</span>
      ${why ? html`<span class="muted">${why}</span>` : nothing}
      ${drink.versions.length > 1 && !(only && other) ? html`<span class="muted">${t("drinks.versions", { count: drink.versions.length })}</span>` : nothing}
      ${silent ? nothing : stateLine(app, found, choice)}
      ${pastLine(app, found)}
      ${hearts.length ? html`<span class="state want"><ha-icon icon="mdi:heart"></ha-icon><span>${t("drinks.favourite")}${which}</span></span>` : nothing}
      ${mark && ready.want(drink.id) ? wantMark() : nothing}
    </span>
  </a>`;
}

export const stateStyles = css`
  .state {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    font-size: 14px;
    line-height: 20px;
  }
  .state ha-icon {
    flex: none;
    --mdc-icon-size: 18px;
    height: 20px;
    display: inline-flex;
    align-items: center;
    color: var(--secondary-text-color);
  }
  .state.past ha-icon {
    color: var(--warning-color, #b45309);
  }
  .state.ready ha-icon,
  .state.swap ha-icon {
    color: var(--success-color, #2e7d32);
  }
  .state.want ha-icon {
    color: var(--primary-color);
  }
`;

export const listStyles = css`
  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 0 8px;
  }
  /* Two side by side on a phone: every bit of room goes to the words. */
  .filters select {
    padding: 8px 4px 8px 8px;
    text-overflow: ellipsis;
  }
  .choices.more {
    margin: 8px 0 4px;
  }
  .list {
    padding: 0;
    overflow: hidden;
  }
  .list summary {
    padding: 0 16px;
    line-height: 48px;
    cursor: pointer;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px 8px 12px;
    min-height: 56px;
    box-sizing: border-box;
    color: inherit;
    text-decoration: none;
  }
  .row + .row,
  summary + .row {
    border-top: 1px solid var(--divider-color);
  }
  .row:focus-visible {
    outline-offset: -2px;
  }
  .pic {
    flex: none;
    min-width: 56px;
    text-align: center;
    line-height: 0;
    color: var(--secondary-text-color);
  }
  .pic swizzle-photo {
    width: 56px;
    height: 56px;
  }
  .row .what {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .row .what .muted {
    font-size: 13px;
  }
`;
