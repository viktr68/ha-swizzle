import type en from "../en/card.ts";
import type { Translated } from "../types.ts";

export default {
  notLoaded: "Swizzle är inte igång. Kontrollera det under Enheter och tjänster.",
  barAway: "{bar} är undanställd. Det som finns i den räknas inte förrän den är tillbaka.",
  barGone: "Baren som kortet gällde finns inte längre. Välj en annan i kortets inställningar.",
  gone: "Finns inte längre",
  more: { one: "och {count} till", other: "och {count} till" },
  nothingReady: "Inget går att göra just nu.",
  nothingWrong: "Inget är slut eller håller på att ta slut.",
  nothingOut: "Inget är slut.",
  nothingLow: "Inget håller på att ta slut.",
  tonightName: "Swizzle: Ikväll",
  tonightAbout: "Det som går att göra nu, som en lista eller en meny för gästerna",
  barName: "Swizzle: Läget i baren",
  barAbout: "Det som är slut och det som börjar ta slut",
  drinkName: "Swizzle: En drink",
  drinkAbout: "Ett recept, till exempel veckans drink",
  bar: "Bar",
  title: "Rubrik",
  titleHint: "Lämna tomt för den vanliga.",
  rows: "Visa högst",
  rowsHint: "Lämna tomt för att visa alla.",
  view: "Visa drinkarna som",
  viewList: "En lista",
  viewTiles: "Rutor",
  showServed: "Visa det som serveras som det är",
  showOut: "Visa det som är slut",
  showLow: "Visa det som börjar ta slut",
  drink: "Drink",
  drinkNone: "Välj en drink",
  drinkPick: "Välj en drink i kortets inställningar.",
  drinkGone: "Drinken finns inte längre. Välj en annan i kortets inställningar.",
  version: "Version",
  versionHouse: "Husets version",
  showIngredients: "Visa ingredienserna",
  showSteps: "Visa hur man gör",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["bar", "drink", "version"];
