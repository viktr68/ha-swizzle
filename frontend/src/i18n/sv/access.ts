import type en from "../en/access.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Vilka som bara får titta",
  hint: "De du bockar för ser allt och kan logga och betygsätta sina egna drinkar, men inte ändra något annat.",
  nobody: "Det finns bara administratörer i den här Home Assistant.",
  admins: "Administratörer kan alltid ändra allt: {names}",
  looking: "Du kan se allt och logga dina egna drinkar. En administratör bestämmer vem som får ändra resten.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
