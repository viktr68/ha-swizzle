import type en from "../en/access.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Chi può solo guardare",
  hint: "Chi selezioni vede tutto e può registrare e valutare i propri drink, ma non modificare altro.",
  nobody: "In questo Home Assistant ci sono solo amministratori.",
  admins: "Gli amministratori possono sempre modificare tutto: {names}",
  looking: "Puoi consultare tutto e registrare i tuoi drink. Un amministratore decide chi può modificare il resto.",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
