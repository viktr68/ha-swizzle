import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gästerna vill ha",
  forWhom: "Till {name}",
  at: "Beställd {time}",
  made: "Gjord",
  served: "Serverad",
  done: "Klart",
  decline: "Inte den här",
  gone: "Något som inte längre finns här",
  count: { one: "{count} beställning från gästerna", other: "{count} beställningar från gästerna" },
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
