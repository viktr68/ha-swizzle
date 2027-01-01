import type en from "../en/item.ts";
import type { Translated } from "../types.ts";

export default {
  gone: "Dit staat niet meer in de bar.",
  label: "Naam op het etiket",
  labelHint: "bijv. Absolut",
  producer: "Producent",
  vintage: "Jaargang",
  ingredient: "Wat het is",
  status: "Hoeveel er is",
  spares: "Ongeopend in reserve",
  count: "Hoeveel",
  countHint: "Laat leeg als je ze niet telt",
  place: "Plek",
  bought: "Gekocht of gemaakt",
  opened: "Geopend",
  bestBefore: "Houdbaar tot",
  abv: "Alcohol, %",
  serve: "Wordt zo geserveerd",
  serveHint: "Zoals een biertje, een glas wijn of een cola. Het kan nog steeds in een drankje.",
  notes: "Notities",
  saved: "Bewaard",
  move: "Verplaats",
  moveTo: "Verplaats naar",
  moveHow: "Hoeveel ervan",
  moveAll: "Alles",
  moveSpares: { one: "{count} in reserve", other: "{count} in reserve" },
  moveCount: { one: "{count} ervan", other: "{count} ervan" },
  moved: "{name} verplaatst naar {bar}",
  nowShared: "{name}: gedeeld door alle bars",
  deleteHint: "Is het alleen maar op, markeer het dan als op.",
  deleted: "{name} verwijderd",
  glass: "Glas",
  glassAuto: "Zoals gewoonlijk: {glass}",
  glassEvery: "Voor alles van de soort {name}, niet alleen dit",
  unmixed: "Niet in drankjes gebruiken",
  unmixedHint: "Geen recept telt hem mee of stelt hem voor. Voor een fles die je alleen puur drinkt.",
  isUnmixed: "niet voor drankjes",
  ways: "Hoe het geserveerd wordt",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
