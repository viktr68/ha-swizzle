// The blind taste test (SPEC §7c): what the numbers were, how they did, and a test in a list.

import { html, nothing } from "lit";
import type { BlindNumber, BlindTest, Scores, SwizzleData } from "./api";
import type { App } from "./app";
import { showDate } from "./freshness.ts";
import { t } from "./i18n/index.ts";
import { dayOf } from "./log.ts";
import { itemName } from "./model.ts";
import { follow, toPath } from "./nav.ts";

export const blindPath = (id: string): string => toPath("menus", "blind", id);

/** The one set up last comes first, and those that are on before the others. */
export const blindsOf = (data: SwizzleData): BlindTest[] =>
  [...data.blind_tests].sort((a, b) => Number(!!a.revealed_at) - Number(!!b.revealed_at) || Date.parse(b.created_at) - Date.parse(a.created_at));

/** Those the viewer can score now: whoever set one up knows too much. */
export const toScore = (data: SwizzleData): BlindTest[] => blindsOf(data).filter((one) => !one.revealed_at && one.created_by !== data.access.user_id);

type Names = Pick<App, "book" | "catalog" | "data">;

/** What a number was: the version, or the bottle, as it is called now or was when it was deleted. */
export function numberName({ book, catalog, data }: Names, { version_id, item_id, gone }: BlindNumber): string {
  const item = data.items.find((one) => one.id === item_id);
  if (item) return itemName(item, catalog);
  return book.version(version_id)?.name ?? gone?.version ?? gone?.label ?? (gone?.ingredient_id ? catalog.name(gone.ingredient_id) : "");
}

/** The drink they were versions of. Nothing for beers and wines, or while it may not be told. */
export function blindDrink({ book }: Pick<App, "book">, test: BlindTest): string {
  const first = test.numbers?.[0];
  return book.drink(first?.drink_id ?? null)?.name ?? first?.gone?.drink ?? "";
}

export const blindName = (test: BlindTest): string => test.name ?? t("blind.one");

/** Everybody who scored, with a name to go by: the household's, then the guests', numbered where they gave none. */
export function whoScored(test: BlindTest, person: (id: string) => string): { name: string; scores: Scores }[] {
  let unnamed = 0;
  const guests = test.guests.map((one) => ({ name: one.name ?? t("blind.guest", { n: ++unnamed }), scores: one.scores }));
  return [...Object.entries(test.scores ?? {}).map(([id, scores]) => ({ name: person(id), scores })), ...guests].filter((one) => one.scores.some((score) => score !== null));
}

/** For each number the average, and from how many. */
export function averages(count: number, all: Scores[]): { average: number | null; scores: number }[] {
  return Array.from({ length: count }, (_, at) => {
    const given = all.map((one) => one[at]).filter((one): one is number => one != null);
    return { average: given.length ? given.reduce((a, b) => a + b, 0) / given.length : null, scores: given.length };
  });
}

/** Where it is held, when there are several bars. */
export const blindBar = ({ bars }: SwizzleData, test: BlindTest): string => (bars.length > 1 ? (bars.find((bar) => bar.id === test.bar_id)?.name ?? "") : "");

/** For a list. One that is waiting for the viewer's score says so. */
export function blindRow(app: App, test: BlindTest) {
  const { data, log } = app;
  const path = blindPath(test.id);
  const mine = test.created_by === data.access.user_id;
  const about = [
    test.revealed_at ? t("blind.revealed", { date: showDate(dayOf(test.revealed_at)) }) : t("blind.waiting"),
    test.revealed_at ? blindDrink(app, test) : mine ? "" : t("blind.by", { name: log.person(test.created_by) }),
    test.revealed_at ? "" : blindBar(data, test),
    test.scored ? t("blind.scored", { count: test.scored }) : "",
  ];
  return html`<a class="row" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>
    <ha-icon icon=${test.revealed_at ? "mdi:eye-outline" : "mdi:eye-off-outline"}></ha-icon>
    <span class="what">
      <span>${blindName(test)}</span>
      <span class="muted">${about.filter(Boolean).join(" · ")}</span>
    </span>
    ${test.revealed_at || mine || test.yours ? nothing : html`<span class="pill">${t("blind.scoreIt")}</span>`}
  </a>`;
}
