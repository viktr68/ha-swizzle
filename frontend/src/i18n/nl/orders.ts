import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gasten willen graag",
  forWhom: "Voor {name}",
  at: "Gevraagd om {time}",
  made: "Gemaakt",
  served: "Geserveerd",
  done: "Gedaan",
  decline: "Deze niet",
  gone: "Iets wat er niet meer is",
  count: { one: "{count} vraag van gasten", other: "{count} vragen van gasten" },
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
