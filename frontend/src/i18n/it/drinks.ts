import type en from "../en/drinks.ts";
import type { Translated } from "../types.ts";

export default {
  search: "Cerca un drink o un ingrediente",
  family: "Tipo di drink",
  allFamilies: "Tutti i tipi",
  occasion: "Occasione",
  allOccasions: "Tutte le occasioni",
  spirit: "A base di",
  allSpirits: "Tutti i distillati",
  add: "Nuovo drink",
  noMatch: "Nessun drink corrisponde.",
  found: { one: "{count} drink", other: "{count} drink" },
  versions: { one: "{count} versione", other: "{count} versioni" },
  versionOf: "Versione di {name}",
  hidden: { one: "{count} drink nascosto", other: "{count} drink nascosti" },
  gone: "Questo drink non c'è più.",
  which: "Versioni",
  house: "versione della casa",
  setHouse: "Usa come versione della casa",
  houseSet: "Ora la versione della casa è {name}",
  alsoCalled: "Detto anche {names}",
  riffOf: "Variante di",
  riffs: "Le sue varianti",
  by: "Di {name}",
  make: "Prepara",
  tweak: "Nuova versione",
  editVersion: "Modifica versione",
  editDrink: "Modifica nome e tipo",
  deleteVersion: "Elimina questa versione",
  deleteDrink: "Elimina il drink e le sue versioni",
  versionDeleted: "Hai eliminato {name}",
  hide: "Nascondi questo drink",
  show: "Mostra di nuovo",
  isHidden: "Hai nascosto {name}",
  hiddenNote: "Questo drink è nascosto dall'elenco.",
  favourite: "Preferito",
  favourites: "Preferiti",
  unmade: "Mai preparati",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
