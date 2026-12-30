import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gli ospiti vorrebbero",
  forWhom: "Per {name}",
  at: "Chiesto alle {time}",
  made: "Fatto",
  served: "Servito",
  done: "Finito",
  decline: "Questo no",
  gone: "Qualcosa che non c'è più",
  count: { one: "{count} richiesta degli ospiti", other: "{count} richieste degli ospiti" },
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
