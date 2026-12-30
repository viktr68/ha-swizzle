import type en from "../en/add.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Zur Bar hinzufügen",
  to: "Hinzufügen zu",
  search: "Suchen, z. B. Gin oder Limetten",
  addOne: "{name} hinzufügen",
  there: "In der Bar",
  thereOut: "Fehlt",
  added: "{name} hinzugefügt",
  details: "Details",
  staple: "gilt als vorhanden",
  noMatch: "Nichts mit diesem Namen.",
  own: "„{name}“ als eigene Zutat hinzufügen",
  ownName: "Name",
  ownUnder: "Was ist es?",
  ownPick: "Auswählen…",
  ownOther: "{kind}: etwas anderes",
  flavoured: "Aromatisiert",
  flavouredHint: "Wie ein Pfefferwodka. Zählt dann nur für Rezepte, die genau das verlangen, nicht für solche mit „{name}“.",
  ownHint: "Wähle, was am nächsten kommt. Für ein Rezept mit Gin zählt dann auch dein eigener Gin.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["details", "ownName"];
