import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gäste möchten",
  forWhom: "Für {name}",
  at: "Bestellt um {time}",
  made: "Gemixt",
  served: "Serviert",
  done: "Erledigt",
  decline: "Diesen nicht",
  gone: "Etwas, das nicht mehr da ist",
  count: { one: "{count} Bestellung von Gästen", other: "{count} Bestellungen von Gästen" },
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
