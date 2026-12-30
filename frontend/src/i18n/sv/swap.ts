import type en from "../en/swap.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Går att göra med ett byte",
  one: "{use} i stället för {for}",
  with: "Med ett byte: {list}",
  withAt: "{bar}, med ett byte: {list}",
  line: "byts mot {name}",
  settings: "Byten",
  hint: "Vad som får ersätta vad i ett recept. Swizzle byter aldrig på egen hand och säger alltid till när det sker. Finns det flera för samma sak används den första som finns hemma.",
  asks: "När ett recept vill ha",
  use: "duger det här",
  atHome: "I dina barer",
  allow: "Tillåt bytet",
  allowed: "{use} duger i stället för {for}",
  removed: "{use} ersätter inte längre {for}",
  offer: "Duger något annat?",
  offerHint: "Swizzle minns det, och det gäller alla recept. Du kan ta tillbaka det i Inställningar.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
