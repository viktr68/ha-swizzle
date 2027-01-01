import type en from "../en/item.ts";
import type { Translated } from "../types.ts";

export default {
  gone: "Den här finns inte längre i baren.",
  label: "Namn på etiketten",
  labelHint: "t.ex. Absolut",
  producer: "Producent",
  vintage: "Årgång",
  ingredient: "Vad det är",
  status: "Hur mycket som finns",
  spares: "Oöppnade i reserv",
  count: "Antal",
  countHint: "Lämna tomt om du inte räknar dem",
  place: "Plats",
  bought: "Köpt eller gjord",
  opened: "Öppnad",
  bestBefore: "Bäst före",
  abv: "Alkoholhalt, %",
  serve: "Serveras som den är",
  serveHint: "Som en öl, ett glas vin eller en cola. Den kan ändå ingå i en drink.",
  notes: "Anteckningar",
  saved: "Sparat",
  move: "Flytta",
  moveTo: "Flytta till",
  moveHow: "Hur mycket",
  moveAll: "Allt",
  moveSpares: { one: "{count} i reserv", other: "{count} i reserv" },
  moveCount: { one: "{count} av dem", other: "{count} av dem" },
  moved: "{name} har flyttats till {bar}",
  nowShared: "{name} delas av alla barer",
  deleteHint: "Om det bara har tagit slut, markera det som slut i stället.",
  deleted: "{name} har tagits bort",
  glass: "Glas",
  glassAuto: "Standardglas: {glass}",
  glassEvery: "För allt av sorten {name}, inte bara den här",
  unmixed: "Håll den utanför drinkar",
  unmixedHint: "Inget recept räknar med den eller föreslår den. För en flaska som bara dricks för sig.",
  isUnmixed: "hålls utanför drinkar",
  ways: "Hur den serveras",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
