// Putting things on the household's own shopping list: a to-do list in Home Assistant (SPEC §8a).
// Swizzle keeps no list of its own. And having bought something.

import { api, type Item, type Status } from "./api";
import type { App } from "./app";
import { t } from "./i18n/index.ts";
import { itemName, stock } from "./model";

/** Whether anything can be put on a list: one is picked, and this user may. */
export const hasList = (app: App) => app.canEdit && app.data.settings.shopping_list !== null;

/** Whether an item with this status is offered for the list: what is out, and what is low if they want that. */
export const offersList = (app: App, status: Status) => hasList(app) && (status === "out" || (status === "low" && app.data.settings.shopping_low));

export interface Wanted {
  item_ids?: string[];
  ingredient_ids?: string[];
  /** How much of it, as it is to be written there, by id. */
  amounts?: Record<string, string>;
}

/** Add it, and say how that went. */
export async function addToList(app: App, wanted: Wanted): Promise<void> {
  const done = await app.run(api.addToList(app.hass, wanted));
  if (!done) return;
  const names = [...done.added, ...done.already];
  const [name] = names;
  // What was there keeps the amount it had: that may be too little now.
  const kept = wanted.amounts && done.already.length ? t("plan.already", { names: done.already.join(", ") }) : "";
  if (kept) return app.say([done.added.length ? t("shopping.listedMany", { names: done.added.join(", ") }) : "", kept].filter(Boolean).join(". "));
  if (names.length > 1) app.say(t("shopping.listedMany", { names: names.join(", ") }));
  else if (name) app.say(t(done.added.length ? "shopping.listed" : "shopping.listedAlready", { name }));
}

/** Buying something is recorded by having it again (SPEC §8a). */
export async function markBought({ hass, catalog, run, say }: App, item: Item): Promise<void> {
  if (!(await run(api.buyItem(hass, item.id)))) return;
  say(t("shopping.boughtOne", { name: itemName(item, catalog) }), () => run(api.saveItem(hass, item.id, stock(item))));
}

/** The button beside Undo, once something is marked as out. With a spare to open there is nothing to buy yet. */
export const listOffer = (app: App, item: Item, status: Status) =>
  offersList(app, status) && !item.spares ? { text: t("shopping.add"), run: () => void addToList(app, { item_ids: [item.id] }) } : undefined;
