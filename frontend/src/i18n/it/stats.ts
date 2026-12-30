import type en from "../en/stats.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Statistiche",
  period: "Periodo",
  months: "12 mesi",
  thisYear: "Quest'anno",
  all: "Sempre",
  since: "Dal {date}",
  made: { one: "Preparato {count} volta", other: "Preparati {count} volte" },
  different: { one: "{count} drink", other: "{count} drink diversi" },
  counted: "Ogni volta che si prepara un drink conta come una, per quante persone sia.",
  empty: "In questo periodo non è stato preparato nessun drink.",
  families: "Per tipo di drink",
  familiesHint: "Un drink può essere di più tipi.",
  familyNone: "Altri",
  spirits: "Per distillato di base",
  spiritNone: "Senza distillati",
  most: "I più preparati",
  best: "I più votati",
  bestHint: "Cosa ne hanno pensato tutti a casa, in media.",
  served: "I voti migliori tra ciò che si serve così com'è",
  new: "Nuovi drink provati",
  won: "Quale versione ha vinto",
  wonHint: "Drink con più di una versione votata, la versione migliore per prima.",
  even: "Sono buone uguali.",
  blind: "Degustazioni alla cieca",
  blindHint: "I loro punti restano in ogni degustazione e non entrano in nessun numero qui.",
  from: { one: "da {count} voce", other: "da {count} voci" },
  times: { one: "{count} volta", other: "{count} volte" },
  taste: "I tuoi gusti",
  tasteHint: "Dai tuoi voti in questo periodo: i drink a cui hai dato più della tua media di {stars}, accanto agli altri.",
  tasteWait: "Quando avrai votato {needed} drink in questo periodo, vedrai qui cosa ti piace. Finora: {count}.",
  tasteSame: "Hai dato lo stesso voto a tutti e {count}, quindi non c'è ancora niente da confrontare.",
  high: "Con un tuo voto alto",
  rest: "Gli altri",
  more: "Di più: {tastes}",
  less: "Di meno: {tastes}",
  alike: "Hanno più o meno lo stesso sapore.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
