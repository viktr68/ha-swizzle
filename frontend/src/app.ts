// What the panel hands to each of its screens.

import type { Hass, SwizzleData } from "./api";
import type { Catalog } from "./model";
import type { Readiness } from "./readiness";
import type { Cookbook } from "./recipes";

export interface App {
  hass: Hass;
  data: SwizzleData;
  catalog: Catalog;
  book: Cookbook;
  /** What can be made, and what to fetch or buy for it. */
  ready: Readiness;
  /** False for a read-only user: the buttons that change things are left out. */
  canEdit: boolean;
  /**
   * Do something on the server, then show what changed. A refusal is shown to the user, and gives
   * undefined.
   */
  run<T>(change: Promise<T>): Promise<T | undefined>;
  /** A line at the bottom of the screen for a few seconds, with Undo when there is a way back. */
  say(text: string, undo?: () => void): void;
}
