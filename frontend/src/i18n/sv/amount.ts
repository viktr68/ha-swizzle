import type en from "../en/amount.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Hur mycket som är kvar",
  hint: "Vill du hålla reda på det, skriv hur stor flaskan är. Då minskar det som är kvar när du loggar drinkar.",
  sizeTitle: "Storlek",
  sizeHintCounted: "Hur stor var och en är, så att drinkar du loggar tar rätt antal.",
  size: "Flaskans storlek, {unit}",
  sizeEach: "Storlek på var och en, {unit}",
  unknown: "Inte angivet än",
  of: "Ungefär {left} av {size}",
  byEye: "Med ögonmått",
  typed: "Eller skriv det, {unit}",
  stop: "Sluta hålla reda på det",
  now: "Som den är nu",
  nowLeft: "{name}: {amount} kvar",
  new: "Ny, oöppnad",
  empty: "Tom",
  weigh: "Väg den",
  which: "Vad du väger",
  emptyKnown: "Den tomma flaskan väger {weight}.",
  emptyWorkedOut: "Den tomma flaskan väger ungefär {weight}, beräknat utifrån en full flaska.",
  emptyUnknown: "Väg flaskan en gång när den är ny, eller när den är tom. Därefter visar vikten hur mycket som är kvar.",
  grams: "{n} g",
  ounces: "{n} oz",
  shownGrams: "Vad vågen visar, g",
  shownOunces: "Vad vågen visar, oz (vikt)",
  read: "Läs av vågen",
  looksEmpty: "Så mycket väger den tomma flaskan. Är den slut?",
  markOut: "Markera som slut",
  alike: "Väg den på samma sätt varje gång: med eller utan kork eller hällpip.",
  density: "Hur tungt det är",
  densityHint: "Används för att räkna om vikt till ml. Det gäller för allt av sorten {name}.",
  perMl: "Gram per ml",
  densityUsual: "Tillbaka till det vanliga",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["grams", "ounces"];
