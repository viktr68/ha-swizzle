import type en from "../en/tonight.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Welche Bar",
  barGone: "Die Bar auf diesem Etikett gibt es nicht mehr.",
  barAway: "{name} ist weggeräumt.",
  all: "Alle Bars",
  ready: "Jetzt möglich",
  readyNone: "Hier lässt sich gerade nichts mixen.",
  fetch: "Möglich, wenn du etwas holst",
  short: "Eine Zutat fehlt",
  filter: "Filtern",
  surprise: "Überrasch mich",
  how: "Wie wäre es damit?",
  another: "Ein anderer",
  emptyTitle: "Deine Bar ist leer",
  emptyText: "Füge hinzu, was du zu Hause hast, dann erscheinen hier die Drinks, die du mixen kannst.",
  emptyAdd: "Bar füllen",
  noMatch: "Nichts, was gerade geht, passt zum Filter.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
