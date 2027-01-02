import type en from "../en/photos.ts";
import type { Translated } from "../types.ts";

export default {
  add: "Lägg till ett foto",
  addToDrink: "Lägg till ett foto av drinken",
  drinkHint: "För de versioner som inte har något eget foto.",
  addToVersion: "Lägg till ett foto av den här versionen",
  ofVersion: "Fotot är av {name}. Den här versionen har inget eget.",
  ofDrink: "Fotot är av drinken. Den här versionen har inget eget.",
  studio: "Bilden följer med Swizzle. Ett eget foto tar dess plats.",
  studioOf: "Bilden är av {name} och följer med Swizzle. Den här versionen har inget eget foto.",
  of: "Fotot är av {name}.",
  shared: "Bilden följer med Swizzle.",
  delete: "Ta bort fotot",
  adding: "Lägger till…",
  open: "Öppna foto {n} av {all}",
  photo: "Foto",
  close: "Stäng",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
