import type en from "../en/swap.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Si possono fare con una sostituzione",
  one: "{use} al posto di {for}",
  with: "Con una sostituzione: {list}",
  withAt: "{bar}, con una sostituzione: {list}",
  line: "al suo posto {name}",
  settings: "Sostituzioni",
  hint: "Che cosa può sostituire che cosa in una ricetta. Swizzle non sostituisce mai nulla di sua iniziativa e lo dice sempre quando succede. Se per la stessa cosa ce n'è più d'una, usa la prima disponibile.",
  asks: "Quando una ricetta chiede",
  use: "va bene anche",
  atHome: "Nei tuoi bar",
  allow: "Consenti",
  allowed: "Ora puoi usare {use} al posto di {for}",
  removed: "Swizzle non usa più {use} al posto di {for}",
  offer: "Va bene qualcos'altro?",
  offerHint: "Swizzle lo ricorda e vale per tutte le ricette. Puoi annullarlo in Impostazioni.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
