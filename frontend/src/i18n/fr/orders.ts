import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Les invités voudraient",
  forWhom: "Pour {name}",
  at: "Commandé à {time}",
  made: "C'est fait",
  served: "C'est servi",
  done: "Terminé",
  decline: "Pas celui-ci",
  gone: "Quelque chose qui n'est plus ici",
  count: { one: "{count} commande des invités", other: "{count} commandes des invités" },
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
