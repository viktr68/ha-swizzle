import type en from "../en/swap.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Möglich mit Ersatz",
  one: "{use} (statt: {for})",
  with: "Mit Ersatz: {list}",
  withAt: "{bar}, mit Ersatz: {list}",
  line: "ersetzt durch: {name}",
  settings: "Ersatz",
  hint: "Was in einem Rezept was ersetzen darf. Swizzle ersetzt nie von sich aus etwas und sagt es immer dazu. Gibt es mehreres für dieselbe Zutat, wird das Erste genommen, das da ist.",
  asks: "Wenn ein Rezept das verlangt",
  use: "geht auch das",
  atHome: "In deinen Bars",
  allow: "Ersatz erlauben",
  allowed: "Als Ersatz erlaubt: {use} (statt: {for})",
  removed: "Kein Ersatz mehr: {use} (statt: {for})",
  offer: "Geht auch etwas anderes?",
  offerHint: "Swizzle merkt es sich, und es gilt für jedes Rezept. In den Einstellungen kannst du es zurücknehmen.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
