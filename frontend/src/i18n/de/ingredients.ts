import type en from "../en/ingredients.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Zutaten",
  about: "Über diese Zutat",
  which: "Welche Zutaten",
  all: "Alle",
  home: "Zu Hause",
  own: "Eigene",
  addOwn: "Eigene hinzufügen",
  yours: "Eigene Zutat",
  ownNone: "Noch keine. Füge hinzu, was Swizzle nicht kennt oder was du selbst machst.",
  homeNone: "Nichts davon zu Hause.",
  staple: "Gilt als vorhanden.",
  gone: "Diese Zutat gibt es nicht mehr.",
  onBottles: "Auf Flaschen: {names}",
  notAs: "Zählt nur, wenn ein Rezept genau das verlangt, nicht als „{name}“.",
  counts: "Was dafür zählt",
  countsHint: "Ein Rezept mit „{name}“ lässt sich mit allem davon zubereiten.",
  kinds: "Sorten",
  made: "Selbst machen",
  swaps: "Was du als Ersatz erlaubst",
  flavoured: "Aromatisierte Sorten",
  flavouredHint: "Sie zählen nur, wenn ein Rezept genau das verlangt.",
  addTo: "Zu einer Bar hinzufügen",
  drinks: "Drinks damit",
  drinksNone: "Kein Drink verwendet das.",
  asksFor: "Das Rezept verlangt: {name}",
  deleteHint: "Eine Zutat, die in einer Bar oder einem Rezept vorkommt, lässt sich nicht löschen.",
  homemade: "Zum Selbermachen",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
