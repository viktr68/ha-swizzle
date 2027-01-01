import type en from "../en/bar.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Welche Bar",
  all: "Alles",
  add: "Hinzufügen",
  groupBy: "Gruppieren",
  byKind: "Nach Art",
  byPlace: "Nach Platz",
  noPlace: "Ohne Platz",
  placeGone: "Diesen Platz gibt es nicht mehr.",
  placeEmpty: "Hier steht nichts.",
  have: "Da",
  low: "Knapp",
  out: "Fehlt",
  statusOf: "Wie viel da ist: {name}",
  spares: { one: "{count} in Reserve", other: "{count} in Reserve" },
  count: { one: "noch {count}", other: "noch {count}" },
  opened: "geöffnet am {date}",
  bestBefore: "haltbar bis {date}",
  sparesLeft: { one: "Es gibt noch Reserve.", other: "Es gibt noch {count} in Reserve." },
  openSpare: "Öffnen",
  statusSet: "{name}: {status}",
  emptyTitle: "Diese Bar ist leer",
  emptyText: "Füge hinzu, was du hast: Flaschen, Filler, Limetten. Jeweils einmal tippen.",
  emptyAdd: "Erste Artikel hinzufügen",
  awayTitle: "Weggeräumt",
  awayNote: "Diese Bar ist weggeräumt. Was darin steht, zählt nirgends mit, bis sie wieder da ist.",
  bringBack: "Zurückholen",
  broughtBack: "{name} ist wieder da. Schau nach, was noch gut ist.",
  items: { one: "{count} Artikel", other: "{count} Artikel" },
  left: "noch {amount}",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["statusSet"];
