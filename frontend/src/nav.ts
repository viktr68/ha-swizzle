// Tabs live at real URLs under /swizzle/…, so each can be linked to and survives a refresh. A tab can
// have pages of its own below it: /swizzle/bar/add.

/** The tabs, in order (SPEC §7). The first is the panel's own address. */
export const TABS = ["tonight", "drinks", "bar", "shopping", "log", "menus", "settings"] as const;
export type Tab = (typeof TABS)[number];

const PREFIX = "/swizzle";

export const toPath = (tab: Tab, ...page: string[]): string =>
  [PREFIX, ...(tab === TABS[0] && !page.length ? [] : [tab]), ...page.map(encodeURIComponent)].join("/");

/** An ingredient's own page. */
export const ingredientPath = (id: string): string => toPath("bar", "ingredient", id);

const parts = (path: string): string[] => path.split("/").filter(Boolean);

/** The tab for the part of the address after /swizzle; the first for one it doesn't know. */
export function fromPath(path: string): Tab {
  const name = parts(path)[0];
  return TABS.find((tab) => tab === name) ?? TABS[0];
}

/** What follows the tab in the address: ["item", "<id>"] for /swizzle/bar/item/<id>. */
export function pageOf(path: string): string[] {
  try {
    return parts(path).slice(1).map(decodeURIComponent);
  } catch {
    return []; // a broken address: the tab itself
  }
}

function change(path: string, replace: boolean): void {
  if (replace) history.replaceState(history.state, "", path);
  else history.pushState({ swizzle: true }, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace } }));
}

/** Go to a tab the way HA's own frontend does: change the address, tell the app. */
export function navigate(tab: Tab): void {
  // Replaced, not pushed: back leaves the panel instead of stepping through the tabs looked at.
  change(toPath(tab), true);
}

/** Open a page below a tab. Back returns to the tab. */
export function openPage(path: string): void {
  change(path, false);
}

/** Go to another page in place of this one, so back skips the one that is done with. */
export function replacePage(path: string): void {
  change(path, true);
}

/** Leave such a page: back when it was opened from the panel, else to its tab. */
export function leavePage(tab: Tab): void {
  if ((history.state as { swizzle?: boolean } | null)?.swizzle) history.back();
  else navigate(tab);
}

/** For a link's click: true when the browser should handle it itself (a new tab or window). */
export const isModified = (ev: MouseEvent): boolean => ev.ctrlKey || ev.metaKey || ev.shiftKey;

/** A link's click on a page below a tab. */
export function follow(ev: MouseEvent, path: string, go: (path: string) => void = openPage): void {
  if (isModified(ev)) return;
  ev.preventDefault();
  go(path);
}
