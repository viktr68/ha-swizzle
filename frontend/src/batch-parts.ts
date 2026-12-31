// Batches where they are listed, and the way to make one (SPEC §7d).

import { html, nothing } from "lit";
import type { Batch } from "./api";
import type { App } from "./app";
import { batchName, canBatch } from "./batch.ts";
import { showDate } from "./freshness.ts";
import { IN_LIST } from "./glass-view";
import { t } from "./i18n/index.ts";
import { follow, toPath } from "./nav";
import { picture } from "./photo";
import type { Cookbook, Version } from "./recipes";

export const batchPath = (id: string): string => toPath("drinks", "batch", id);

/** "Make a batch", for a version that has something to mix ahead. */
export function batchLink(version: Version, book: Cookbook) {
  if (!canBatch(version, book.catalog)) return nothing;
  const path = toPath("drinks", "mix", version.id);
  return html`<a class="button" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}><ha-icon icon="mdi:bottle-tonic-outline"></ha-icon>${t("batch.title")}</a>`;
}

/** The oldest first: that one wants drinking. */
export const inOrder = (batches: Batch[]): Batch[] => [...batches].sort((a, b) => a.made_on.localeCompare(b.made_on));

/** "Freezer · 5 drinks left" */
export function whereLeft({ data }: Pick<App, "data">, batch: Batch): string {
  const place = data.settings.locations.find((one) => one.id === batch.location)?.name;
  return [place, t("batch.left", { count: batch.left })].filter(Boolean).join(" · ");
}

/** The same, as the line that says how ready a drink is. */
export const bottleLine = (app: Pick<App, "data">, batch: Batch) =>
  html`<span class="state ready"><ha-icon icon="mdi:bottle-tonic-outline"></ha-icon><span>${whereLeft(app, batch)}</span></span>`;

/** Until when it keeps, when that is past or close. */
export function keepsLine({ ready }: Pick<App, "ready">, batch: Batch) {
  const { state, until } = ready.matches.batches[batch.id] ?? {};
  if (!state || !until) return nothing;
  return html`<span class="state past"><ha-icon icon="mdi:clock-alert-outline"></ha-icon><span>${t(state === "past" ? "batch.past" : "batch.close", { date: showDate(until) })}</span></span>`;
}

export function batchRow(app: App, batch: Batch, choice: string) {
  const { book, hass, ready } = app;
  const { name, version } = batchName(batch, book);
  const drink = book.drink(batch.drink_id);
  const of = book.version(batch.version_id) ?? drink?.house;
  const found = ready.batch(batch, choice);
  const lacks = found && !["ready", "swap"].includes(found.match.state) && of ? ready.text({ version: of, match: found.match, bar: found.bar, bars: [found.bar] }, choice) : "";
  const path = batchPath(batch.id);
  return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
    ${picture(hass, drink && book.cover(drink, of), of?.glass ?? null, IN_LIST)}
    <span class="what">
      <span>${name}${version ? html` <span class="muted">${version}</span>` : nothing}</span>
      ${bottleLine(app, batch)}
      ${lacks ? html`<span class="muted">${lacks}</span>` : nothing}
      ${keepsLine(app, batch)}
    </span>
  </a>`;
}

/** The batches at a bar or in a place. Nothing without any. */
export function batchCard(app: App, batches: Batch[], choice: string) {
  const some = inOrder(batches.filter((one) => one.left));
  return some.length ? html`<section class="card list"><h3>${t("batch.list")}</h3>${some.map((one) => batchRow(app, one, choice))}</section>` : nothing;
}
