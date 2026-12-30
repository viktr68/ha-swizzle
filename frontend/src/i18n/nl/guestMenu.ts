// Tonight's drinks as a guest sees them (SPEC §7b): on the guest page and in its picker.

import type en from "../en/guestMenu.ts";
import type { Translated } from "../types.ts";

export default {
  beer: "Bier",
  wine: "Wijn",
  soft: "Alcoholvrij",
  other: "Puur",
  strength: "{percent}%",
  about: "ongeveer {percent}%",
  noAlcohol: "Alcoholvrij",
  alcohol: "Met of zonder alcohol?",
  with: "Met",
  without: "Zonder",
  strong: "Hoe sterk?",
  light: "Licht",
  medium: "Ertussenin",
  full: "Sterk",
  what: "Waar heb je zin in?",
  kind_sour: "Iets zuurs",
  kind_fizzy: "Iets met bubbels",
  kind_strong: "Geroerd en sterk",
  kind_fruity: "Fruitig en tropisch",
  kind_creamy: "Iets romigs",
  kind_hot: "Iets warms",
  kind_welcome: "Een welkomstdrankje",
  kind_beer: "Een biertje",
  kind_wine: "Een glas wijn",
  kind_soft: "Een frisdrank",
  kind_other: "Iets puurs",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["strength"];
