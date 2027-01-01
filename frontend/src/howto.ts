// The techniques that have a how-to page (SPEC §7.1), and which step of a recipe leads to which. No drawing here.

import { t, type Key } from "./i18n/index.ts";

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

export const howtoSteps = (id: Howto): string[] => ([1, 2, 3, 4] as const).map((n) => t(`howto.${id}_${n}`));
