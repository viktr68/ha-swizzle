import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gli ospiti vorrebbero",
  forWhom: "Per {name}",
  at: "Ordinato alle {time}",
  made: "Fatto",
  served: "Servito",
  done: "Fatto",
  decline: "Questo no",
  gone: "Qualcosa che non c'è più",
  count: { one: "{count} ordine degli ospiti", other: "{count} ordini degli ospiti" },
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
