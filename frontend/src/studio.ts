// The pictures that ship with Swizzle: the studio pictures of the built-in drinks (SPEC §4d), shown where the household
// has no photo, and those the ingredients share (§4c). Which there are is written in here at build time, so one that
// isn't made yet is never asked for.

import type { RawDrink } from "./api.ts";

declare const __DRINK_FILES__: Record<string, string>;
declare const __INGREDIENT_FILES__: Record<string, string>;

/** Before a picture's name, where a photo has its id: it then goes wherever a photo goes. As in guest_menu.py. */
const MARK = "studio-";
/** The same for the picture of an ingredient. */
const INGREDIENT = "ingredient-";

/** A built-in drink's studio picture, as the id of a photo; its own, or that of the drink it names. */
export function studioOf({ id, picture = id }: Pick<RawDrink, "id" | "picture">): string | undefined {
  return typeof __DRINK_FILES__ !== "undefined" && __DRINK_FILES__[picture] ? MARK + picture : undefined;
}

/** The picture ingredients share, by its name, as the id of a photo. */
export function sharedPicture(name: string | null): string | undefined {
  return name && typeof __INGREDIENT_FILES__ !== "undefined" && __INGREDIENT_FILES__[name] ? INGREDIENT + name : undefined;
}

export const isStudio = (id: string): boolean => id.startsWith(MARK) || id.startsWith(INGREDIENT);

/** `small`: cropped closer, for a list. */
export function studioUrl(id: string, small: boolean): string {
  const drink = id.startsWith(MARK);
  const name = id.slice((drink ? MARK : INGREDIENT).length);
  const version = (drink ? __DRINK_FILES__ : __INGREDIENT_FILES__)[name];
  return new URL(`./${drink ? "drinks" : "ingredients"}/${small ? "small/" : ""}${name}.webp?v=${version}`, import.meta.url).href;
}
