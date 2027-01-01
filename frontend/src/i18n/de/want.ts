import type en from "../en/want.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Wunschliste",
  hint: "Drinks zum Ausprobieren, auch Biere und Weine. Ein Drink von hier ist unter „Heute“ markiert, wenn er sich mixen lässt.",
  none: "Noch nichts auf der Liste.",
  listed: "Auf der Wunschliste",
  what: "Ein Drink, ein Bier, ein Wein…",
  note: "Notiz",
  add: "Hinzufügen",
  done: "Erledigt",
  doneOn: "Erledigt am {date}",
  again: "Noch einmal",
  remove: "{name} von der Liste nehmen",
  removed: "Von der Liste genommen: {name}",
  ticked: "Erledigt: {name}",
  added: "Auf der Liste: {name}",
  by: "Hinzugefügt von {name}",
  doneList: { one: "{count} erledigt", other: "{count} erledigt" },
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
