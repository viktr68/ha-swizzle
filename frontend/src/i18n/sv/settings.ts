import type en from "../en/settings.ts";
import type { Translated } from "../types.ts";

export default {
  bars: "Barer",
  barsHint: "Ett skåp, en barvagn, en bar på altanen. Var och en har sina egna flaskor.",
  barName: "Namn",
  barIcon: "Ikon",
  addBar: "Lägg till en bar",
  editBar: "Ändra {name}",
  putAway: "Ställ undan",
  away: "Undanställd",
  bringBack: "Ta fram",
  deleteBar: "Ta bort {name}",
  places: "Platser",
  placesHint: "Var sakerna står i en bar. Listan är densamma för alla barer.",
  placeName: "Plats",
  addPlace: "Lägg till en plats",
  removePlace: "Ta bort {name}",
  own: "Dina egna ingredienser",
  ownHint: "De du själv har lagt till. En som används går inte att ta bort.",
  ownNone: "Inga än. Du kan lägga till en när du lägger till något i en bar.",
  readOnly: "Bara den som får ändra i baren kan ändra det här.",
  units: "Mät i",
  unitsHint: "Recepten visas i det här måttet. Det du skriver sparas som du skrev det.",
  amounts: "Hur mycket som är kvar",
  amountsHint: "För den som håller reda på hur mycket som är kvar i flaskorna.",
  weights: "Väg i",
  weight_g: "gram",
  weight_oz: "ounce (vikt)",
  scale: "Våg",
  scaleHint: "Den läses bara av när du trycker på Läs av vågen.",
  scaleNone: "Home Assistant har ingen sensor för vikt. Du kan skriva vad din våg visar.",
  glasses: "Ett glas av något som serveras som det är, {unit}",
  glass_wine: "Vin",
  glass_fortified: "Starkvin",
  glass_spirit: "Sprit och likör",
  glass_beer: "Öl och cider",
  glass_soft: "Läsk, juice och vatten",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
