import type en from "../en/access.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Qui peut seulement consulter",
  hint: "Les personnes cochées voient tout, ajoutent leurs propres verres au journal et leur donnent une note, sans rien pouvoir changer d'autre.",
  nobody: "Il n'y a que des administrateurs dans ce Home Assistant.",
  admins: "Les administrateurs peuvent toujours tout modifier : {names}",
  looking: "Vous pouvez tout consulter et ajouter vos propres verres au journal. Un administrateur décide qui peut modifier le reste.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
