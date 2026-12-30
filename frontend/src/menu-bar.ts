// The bar a menu is looked at with (SPEC §4, Menu): the one it is for, unless another was picked. No drawing here.

import type { Bar, Menu } from "./api.ts";
import { rememberBar, rememberedBar } from "./device.ts";
import type { Readiness } from "./readiness.ts";

/** The bar a menu is for, while that is in use. */
export const menuBar = (menu: Menu | undefined, used: Bar[]): string | undefined => used.find((bar) => bar.id === menu?.bar_id)?.id;

/** Picked on the page of a menu that has a bar. It lasts for its print and for coming back to it. */
let picked: { menu: string; choice: string } | undefined;
/** The list of menus was opened: they start with their own bars again. */
export const forgetPicked = (): void => void (picked = undefined);

/** What to look at a menu with: a bar's id, or "all". */
export function menuChoice(menu: Menu, ready: Pick<Readiness, "pick" | "used">): string {
  const own = menuBar(menu, ready.used);
  return ready.pick(own && picked?.menu === menu.id ? picked.choice : (own ?? rememberedBar()));
}

/** Another was picked. For a menu with a bar of its own that says nothing about the rest of the panel. */
export function pickMenuBar(menu: Menu, used: Bar[], choice: string): void {
  if (menuBar(menu, used)) picked = { menu: menu.id, choice };
  else rememberBar(choice);
}
