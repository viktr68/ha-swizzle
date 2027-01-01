import type en from "../en/item.ts";
import type { Translated } from "../types.ts";

export default {
  gone: "Questo prodotto non è più nel bar.",
  label: "Nome sull'etichetta",
  labelHint: "es. Absolut",
  producer: "Produttore",
  vintage: "Annata",
  ingredient: "Che cos'è",
  status: "Quanto ce n'è",
  spares: "Scorte non aperte",
  count: "Numero",
  countHint: "Lascia vuoto se non li conti",
  place: "Posizione",
  bought: "Acquisto o preparazione",
  opened: "Apertura",
  bestBefore: "Da consumare entro",
  abv: "Gradazione, %",
  serve: "Si serve così com'è",
  serveHint: "Come una birra, un bicchiere di vino o una cola. Si può comunque usare in un drink.",
  notes: "Note",
  saved: "Salvato",
  move: "Sposta",
  moveTo: "Sposta in",
  moveHow: "Quanto",
  moveAll: "Tutto",
  moveSpares: { one: "{count} di scorta", other: "{count} di scorta" },
  moveCount: { one: "Solo {count}", other: "Solo {count}" },
  moved: "Hai spostato {name} in {bar}",
  nowShared: "{name}: ora per tutti i bar",
  deleteHint: "Se è solo finito, segnalo invece come finito.",
  deleted: "Hai eliminato {name}",
  glass: "Bicchiere",
  glassAuto: "Il solito: {glass}",
  glassEvery: "Per tutto ciò che è {name}, non solo per questo",
  unmixed: "Non usare nei drink",
  unmixedHint: "Nessuna ricetta ne tiene conto o la propone. Per una bottiglia da bere solo così com'è.",
  isUnmixed: "non per i drink",
  ways: "Come si serve",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
