import type en from "../en/item.ts";
import type { Translated } from "../types.ts";

export default {
  gone: "Das ist nicht mehr in der Bar.",
  label: "Name auf dem Etikett",
  labelHint: "z. B. Absolut",
  producer: "Hersteller",
  vintage: "Jahrgang",
  ingredient: "Was es ist",
  status: "Wie viel da ist",
  spares: "Ungeöffnet in Reserve",
  count: "Anzahl",
  countHint: "Leer lassen, wenn du nicht zählst",
  place: "Platz",
  bought: "Gekauft oder gemacht",
  opened: "Geöffnet",
  bestBefore: "Haltbar bis",
  abv: "Alkoholgehalt, %",
  serve: "Wird unvermischt serviert",
  serveHint: "Wie ein Bier, ein Glas Wein oder eine Cola. In einen Drink kann es trotzdem.",
  notes: "Notizen",
  saved: "Gespeichert",
  move: "Umräumen",
  moveTo: "Umräumen nach",
  moveHow: "Wie viel davon",
  moveAll: "Alles",
  moveSpares: { one: "{count} aus der Reserve", other: "{count} aus der Reserve" },
  moveCount: { one: "{count} davon", other: "{count} davon" },
  moved: "{name} umgeräumt nach: {bar}",
  nowShared: "Jetzt für alle Bars: {name}",
  deleteHint: "Wenn es nur ausgegangen ist, markiere es stattdessen als „Fehlt“.",
  deleted: "{name} gelöscht",
  glass: "Glas",
  glassAuto: "Wie üblich: {glass}",
  glassEvery: "Für alles dieser Sorte, nicht nur hier: {name}",
  unmixed: "Nicht für Drinks verwenden",
  unmixedHint: "Kein Rezept zählt sie mit oder schlägt sie vor. Für eine Flasche, die nur pur getrunken wird.",
  isUnmixed: "nicht für Drinks",
  ways: "So wird es serviert",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
