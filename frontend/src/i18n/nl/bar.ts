import type en from "../en/bar.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Welke bar",
  all: "Alles",
  add: "Voeg toe",
  groupBy: "Groepeer",
  byKind: "Op soort",
  byPlace: "Op plek",
  noPlace: "Geen plek ingesteld",
  placeGone: "Deze plek is er niet meer.",
  placeEmpty: "Hier staat niets.",
  have: "In huis",
  low: "Bijna op",
  out: "Op",
  statusOf: "Hoeveel er is van {name}",
  spares: { one: "{count} in reserve", other: "{count} in reserve" },
  count: { one: "nog {count}", other: "nog {count}" },
  opened: "geopend {date}",
  bestBefore: "houdbaar tot {date}",
  sparesLeft: { one: "Er is er nog één in reserve.", other: "Er zijn er nog {count} in reserve." },
  openSpare: "Open er een",
  statusSet: "{name}: {status}",
  emptyTitle: "Deze bar is leeg",
  emptyText: "Voeg toe wat je hebt: flessen, mixers, limoenen. Eén tik per stuk.",
  emptyAdd: "Voeg de eerste dingen toe",
  awayTitle: "Opgeborgen",
  awayNote: "Deze bar is opgeborgen. Wat erin staat, telt nergens mee tot de bar terug is.",
  bringBack: "Haal terug",
  broughtBack: "{name} is terug. Kijk even wat er nog goed is.",
  items: { one: "{count} item", other: "{count} items" },
  left: "nog {amount}",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["statusSet"];
