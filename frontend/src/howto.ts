// The techniques that have a how-to page (SPEC §7.1), and which step of a recipe leads to which. Which tools each takes.

import { t, type Key } from "./i18n/index.ts";
import type { Tool } from "./recipes.ts";

/** In the order they are listed. They are in addresses, so they can be added to, not renamed. */
export const HOWTOS = ["shaking", "dry_shaking", "stirring", "muddling", "twist", "rim", "layering", "measuring"] as const;
export type Howto = (typeof HOWTOS)[number];
export const isHowto = (id: string): id is Howto => HOWTOS.includes(id as Howto);

/** The step of a recipe, by its key in the language files, and the page about it. */
export const HOWTO_OF: Partial<Record<Key, Howto>> = {
  "make.shake": "shaking",
  "make.dryShake": "dry_shaking",
  "make.shakeAgain": "dry_shaking",
  "make.stir": "stirring",
  "make.muddleGlass": "muddling",
  "make.muddleMixing": "muddling",
  "make.muddleShaker": "muddling",
  "make.rim": "rim",
  "make.float": "layering",
};

/** The tools a technique takes, for its page. */
export const TOOLS_FOR: Record<Howto, readonly Tool[]> = {
  shaking: ["shaker", "strainer"],
  dry_shaking: ["shaker", "strainer", "fine_strainer"],
  stirring: ["mixing_glass", "bar_spoon", "strainer"],
  muddling: ["muddler"],
  twist: ["peeler"],
  rim: ["saucer"],
  layering: ["bar_spoon"],
  measuring: ["bar_measure"],
};

/** The page about using a tool, where no step leads to it. */
export const HOWTO_OF_TOOL: Partial<Record<Tool, Howto>> = { bar_measure: "measuring" };

export const howtoSteps = (id: Howto): string[] => ([1, 2, 3, 4] as const).map((n) => t(`howto.${id}_${n}`));
