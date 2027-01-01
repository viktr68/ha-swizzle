import type en from "../en/add.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Lägg till i baren",
  to: "Lägg till i",
  search: "Sök, t.ex. gin eller lime",
  addOne: "Lägg till {name}",
  there: "I baren",
  thereOut: "Slut",
  added: "{name} har lagts till",
  details: "Detaljer",
  staple: "antas finnas hemma",
  noMatch: "Det finns inget med det namnet.",
  own: "Lägg till ”{name}” som en egen ingrediens",
  ownName: "Namn",
  ownUnder: "Vad är det?",
  ownPick: "Välj…",
  ownOther: "{kind}: något annat",
  flavoured: "Smaksatt",
  flavouredHint: "Som en pepparvodka. Ett recept som kräver {name} kan då inte göras med den, bara ett som kräver just den här.",
  ownHint: "Välj det som ligger närmast. Ett recept som kräver gin kan då göras med din egen gin också.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
