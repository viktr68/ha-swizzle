// A pour in a list, and logging one: from a drink's page, the Make screen, an item and Tonight.

import { css, html, nothing } from "lit";
import { api, type Batch, type Item, type Pour } from "./api";
import type { App } from "./app";
import { showDate } from "./freshness.ts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { dayOf } from "./log";
import { isMeasured, itemName, stock } from "./model";
import { follow, leavePage, openPage, toPath } from "./nav";
import { picture } from "./photo";
import "./photos";
import type { Version } from "./recipes";
import { starsOf } from "./stars";

export const pourPath = (id: string): string => toPath("log", "pour", id);

/** Whether it came from a bottle mixed ahead, also when that is thrown away since. */
export const fromBatch = (pour: Pour): boolean => !!(pour.batch_id || pour.gone?.batch);

/** Said with an undo, which takes it out of the log and puts back what it took. */
export function logged({ hass, run, say }: App, pour: Pour, name: string) {
  say(t("log.logged", { name }), () => {
    // Its own page has nothing to show after that.
    if (location.pathname === pourPath(pour.id)) leavePage("log");
    void run(api.deletePour(hass, pour.id));
  });
}

/** A drink was made, so many times the recipe, at the bar looked at. Opens the pour, for stars and notes. */
export async function logDrink(app: App, version: Version, choice: string, times = 1, go: (path: string) => void = openPage) {
  const { hass, book, ready, run } = app;
  const { bar } = ready.version(version.id, choice);
  const pour = await run(api.logPour(hass, { bar_id: bar.id, version_id: version.id, servings: times * version.serves }));
  if (!pour) return;
  go(pourPath(pour.id));
  logged(app, pour, book.drink(version.drink_id)!.name);
}

/** Poured from a bottle mixed ahead (SPEC §7d): so many drinks fewer in it, and what was added taken from the bar. */
export async function logBatch(app: App, batch: Batch, choice: string, servings: number, name: string) {
  const { hass, ready, run } = app;
  const bar_id = batch.bar_id ?? ready.batch(batch, choice)?.bar.id ?? ready.used[0].id;
  const pour = await run(api.logPour(hass, { bar_id, batch_id: batch.id, servings }));
  if (!pour) return;
  openPage(pourPath(pour.id));
  logged(app, pour, name);
}

/** One tap: opened today, bought today, or a new one (SPEC §6b). `text` is what the button said. */
export async function beginItem({ hass, catalog, run, say }: App, item: Item, text: string) {
  if (await run(api.begin(hass, item.id))) say(`${itemName(item, catalog)}: ${text}`, () => run(api.saveItem(hass, item.id, stock(item))));
}

/** What a tap logs of something served as it is: a whole can of beer, but a glass of wine. */
export function usualServing({ catalog }: App, item: Item): "glass" | "bottle" {
  return item.count !== null || catalog.get(item.ingredient_id)?.kind === "beer_cider" ? "bottle" : "glass";
}
export const canPour = ({ catalog }: App, item: Item): boolean => item.status !== "out" && (item.serve || isMeasured(catalog.get(item.ingredient_id)?.kind));

/** Something was served as it is, at its own bar; what all bars share, at the one looked at. */
export async function logServed(app: App, item: Item, choice: string, serving: "glass" | "bottle", open = true) {
  const { hass, catalog, data, ready, run } = app;
  const used = ready.used.map((bar) => bar.id);
  const bar_id = item.bar_id ?? (used.includes(choice) ? choice : used[0]) ?? data.bars[0].id;
  const pour = await run(api.logPour(hass, { bar_id, item_id: item.id, serving }));
  if (!pour) return;
  if (open) openPage(pourPath(pour.id));
  logged(app, pour, itemName(item, catalog));
}

/** `dated`: say the day too, where no heading does. `named`: say what it was. */
export function pourRow(app: App, pour: Pour, { dated = false, named = true } = {}) {
  const { log } = app;
  const path = pourPath(pour.id);
  const rated = log.rated([pour]);
  const several = log.makers().length > 1;
  const about = [
    dated ? showDate(dayOf(pour.made_on)) : "",
    log.versionName(pour),
    log.howMany(pour),
    several && pour.made_by ? t("drinks.by", { name: log.person(pour.made_by) }) : "",
    pour.for ? t("log.forWhom", { name: pour.for }) : "",
    fromBatch(pour) ? t("batch.from") : pour.changes ? t("log.changed") : "",
  ].filter(Boolean);
  return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
    ${named || pour.photo_ids.length
      ? picture(app.hass, log.photo(pour), log.glass(pour), IN_LIST)
      : nothing}
    <span class="what">
      ${named ? html`<span>${log.name(pour)}</span>` : nothing}
      ${about.length ? html`<span class="muted">${about.join(" · ")}</span>` : nothing}
      ${pour.notes ? html`<span class="muted notes">${pour.notes}</span>` : nothing}
    </span>
    ${rated ? starsOf(rated.stars) : nothing}
  </a>`;
}

/** What has been made or served of one thing: how often, what everybody thinks of it, and the latest. */
export function pastPours(app: App, pours: Pour[], what: string, showAll: (what: string) => void) {
  if (!pours.length) return nothing;
  const rated = app.log.rated(pours);
  return html`<div class="card list">
    <div class="sofar">
      <h3>${t("log.past")}</h3>
      <p class="muted">${t("log.times", { count: pours.length })}</p>
      ${rated ? html`<p class="rated">${starsOf(rated.stars, 20)} <span class="muted">${t("log.ratings", { count: rated.count })}</span></p>` : nothing}
    </div>
    ${pours.slice(0, 5).map((pour) => pourRow(app, pour, { dated: true, named: false }))}
    ${pours.length > 5 ? html`<button class="all" @click=${() => showAll(what)}>${t("log.showAll")}</button>` : nothing}
  </div>`;
}

export const pourStyles = css`
  .row .notes {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  }
  .sofar {
    padding: 16px 16px 8px;
  }
  .sofar h3 {
    margin: 0;
    font-size: 17px;
    font-weight: 500;
  }
  .sofar p {
    margin: 0;
  }
  .rated {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .all {
    margin: 4px 16px 12px;
  }
`;
