// The studio pictures of the built-in drinks (SPEC §4d): shown where the household has no photo. Which there are is
// written in here at build time, so one that isn't made yet is never asked for.

import type { RawDrink } from "./api.ts";

declare const __DRINK_FILES__: Record<string, string>;

/** Before a picture's name, where a photo has its id: it then goes wherever a photo goes. As in guest_menu.py. */
const MARK = "studio-";

/** A built-in drink's studio picture, as the id of a photo; its own, or that of the drink it names. */
export function studioOf({ id, picture = id }: Pick<RawDrink, "id" | "picture">): string | undefined {
  return typeof __DRINK_FILES__ !== "undefined" && __DRINK_FILES__[picture] ? MARK + picture : undefined;
}

export const isStudio = (id: string): boolean => id.startsWith(MARK);

/** `small`: cropped closer to the glass, for a list. */
export function studioUrl(id: string, small: boolean): string {
  const name = id.slice(MARK.length);
  return new URL(`./drinks/${small ? "small/" : ""}${name}.webp?v=${__DRINK_FILES__[name]}`, import.meta.url).href;
}
