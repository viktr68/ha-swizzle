import type en from "../en/swap.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Te maken met een vervanger",
  one: "{use} in plaats van {for}",
  with: "Met een vervanger: {list}",
  withAt: "Bij {bar}, met een vervanger: {list}",
  line: "vervangen door {name}",
  settings: "Vervangers",
  hint: "Wat in een recept in plaats van iets anders mag. Swizzle vervangt nooit iets uit zichzelf en zegt het er altijd bij. Zijn er meer vervangers voor hetzelfde, dan wordt de eerste gebruikt die er is.",
  asks: "Als een recept vraagt om",
  use: "mag ook",
  atHome: "In je bars",
  allow: "Sta toe",
  allowed: "{use} mag nu in plaats van {for}",
  removed: "{use} mag niet meer in plaats van {for}",
  offer: "Mag het ook iets anders zijn?",
  offerHint: "Swizzle onthoudt het voor elk recept. Je kunt het terugdraaien in Instellingen.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
