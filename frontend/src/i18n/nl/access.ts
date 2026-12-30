import type en from "../en/access.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Wie alleen mag kijken",
  hint: "Wie je aanvinkt, ziet alles en kan eigen drankjes noteren en beoordelen, maar verder niets wijzigen.",
  nobody: "Deze Home Assistant heeft alleen beheerders.",
  admins: "Beheerders kunnen altijd alles wijzigen: {names}",
  looking: "Je kunt alles bekijken en je eigen drankjes noteren. Een beheerder bepaalt wie de rest mag wijzigen.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
