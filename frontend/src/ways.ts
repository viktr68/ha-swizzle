// How something can be served as it is (SPEC §4a): neat, with water, on the rocks. For the panel and the guest page.

import { language, t, type Key } from "./i18n/index.ts";

/** In the order they are shown, as in catalog.py. */
export const WAYS = ["neat", "water", "rocks"] as const;

export const wayName = (way: string): string => t(`guestMenu.way_${way}` as Key);

/** "Neat, with water or on the rocks"; "" when there is nothing to say. */
export function waysText(ways: readonly string[]): string {
  const names = ways.map(wayName).map((name, i) => (i ? name.slice(0, 1).toLocaleLowerCase(language()) + name.slice(1) : name));
  // The browsers in older TVs can't make a list.
  return "ListFormat" in Intl ? new Intl.ListFormat(language(), { type: "disjunction" }).format(names) : names.join(" / ");
}
