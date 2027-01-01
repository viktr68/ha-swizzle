import type en from "../en/amount.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Hoeveel er nog is",
  hint: "Wil je dit bijhouden, vul dan in hoe groot de fles is. Bij elk drankje dat je noteert, gaat er dan iets af.",
  sizeTitle: "Inhoud",
  sizeHintCounted: "Hoe groot elk exemplaar is, zodat er bij drankjes die je noteert het juiste aantal af gaat.",
  size: "Inhoud van de fles, {unit}",
  sizeEach: "Inhoud per stuk, {unit}",
  unknown: "Nog niet ingesteld",
  of: "Ongeveer {left} van de {size}",
  byEye: "Op het oog",
  typed: "Of typ het, {unit}",
  stop: "Houd het niet meer bij",
  now: "Zoals het nu is",
  nowLeft: "{name}: nog {amount}",
  new: "Nieuw, ongeopend",
  empty: "Leeg",
  weigh: "Weeg de fles",
  which: "Wat je weegt",
  emptyKnown: "De lege fles weegt {weight}.",
  emptyWorkedOut: "De lege fles weegt ongeveer {weight}, berekend op basis van een volle.",
  emptyUnknown: "Weeg de fles één keer als die nieuw is, of als die leeg is. Daarna zegt het gewicht hoeveel er nog in zit.",
  grams: "{n} g",
  ounces: "{n} oz",
  shownGrams: "Wat de weegschaal aangeeft, g",
  shownOunces: "Wat de weegschaal aangeeft, oz (gewicht)",
  read: "Lees de weegschaal af",
  looksEmpty: "Dat is wat de lege fles weegt. Is de fles op?",
  markOut: "Markeer als op",
  alike: "Weeg de fles elke keer op dezelfde manier: met of zonder dop of schenktuit.",
  density: "Hoe zwaar het is",
  densityHint: "Om gewicht om te rekenen naar ml. Geldt voor alles van de soort {name}.",
  perMl: "Gram per ml",
  densityUsual: "Terug naar de standaard",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["grams", "ounces"];
