import type en from "../en/ingredients.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Ingredienti",
  about: "Informazioni sull'ingrediente",
  which: "Quali ingredienti",
  all: "Tutti",
  home: "In casa",
  own: "I tuoi",
  addOwn: "Aggiungine uno tuo",
  yours: "Ingrediente tuo",
  ownNone: "Ancora nessuno. Aggiungi quello che Swizzle non ha, o qualcosa che prepari tu.",
  homeNone: "In casa non ce n'è.",
  staple: "Si presume che ci sia in casa.",
  gone: "Questo ingrediente non esiste più.",
  onBottles: "Sulle bottiglie: {names}",
  notAs: "Va bene solo per una ricetta che lo chiede, non come {name}.",
  counts: "Che cosa va bene",
  countsHint: "Una ricetta che chiede {name} si può fare con uno qualsiasi di questi.",
  kinds: "Tipi",
  made: "Si può preparare",
  swaps: "Sostituzioni che permetti",
  flavoured: "Tipi aromatizzati",
  flavouredHint: "Vanno bene solo per una ricetta che li chiede.",
  addTo: "Aggiungi a un bar",
  drinks: "Drink con questo ingrediente",
  drinksNone: "Nessun drink lo usa.",
  asksFor: "La ricetta chiede {name}",
  deleteHint: "Un ingrediente usato in un bar o in una ricetta non si può eliminare.",
  homemade: "Da fare in casa",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
