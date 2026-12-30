// Tabs live at real URLs under /swizzle/…, so each can be linked to and survives a refresh.

/** The tabs, in order (SPEC §7). The first is the panel's own address. */
export const TABS = ["tonight", "drinks", "bar", "shopping", "log", "menus", "settings"] as const;
export type Tab = (typeof TABS)[number];

const PREFIX = "/swizzle";

export const toPath = (tab: Tab): string => PREFIX + (tab === TABS[0] ? "" : `/${tab}`);

/** The tab for the part of the address after /swizzle; the first for one it doesn't know. */
export function fromPath(path: string): Tab {
  const name = path.split("/").filter(Boolean)[0];
  return TABS.find((tab) => tab === name) ?? TABS[0];
}

/** Go to a tab the way HA's own frontend does: change the address, tell the app. */
export function navigate(tab: Tab): void {
  // Replaced, not pushed: back leaves the panel instead of stepping through the tabs looked at.
  history.replaceState(history.state, "", toPath(tab));
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
}
