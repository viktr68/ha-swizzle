import type en from "../en/access.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Wer nur lesen darf",
  hint: "Alle, die du anhakst, sehen alles und können eigene Drinks eintragen und bewerten, aber sonst nichts ändern.",
  nobody: "In diesem Home Assistant gibt es nur Administratoren.",
  admins: "Administratoren dürfen immer alles ändern: {names}",
  looking: "Du kannst dir alles ansehen und deine eigenen Drinks eintragen. Wer den Rest ändern darf, entscheidet ein Administrator.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
