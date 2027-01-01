import type en from "../en/evening.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Abende",
  none: "Starte einen Abend, wenn Gäste kommen: Was ihr währenddessen mixt, bleibt beisammen, mit Fotos und Bewertungen.",
  start: "Abend starten",
  startHint: "Was ihr an dieser Bar mixt, gehört dazu, bis du ihn beendest.",
  past: "Vergangenen Abend hinzufügen",
  add: "Hinzufügen",
  edit: "Abend bearbeiten",
  gone: "Diesen Abend gibt es nicht mehr.",
  since: "Läuft seit {time}",
  on: "Läuft gerade",
  end: "Abend beenden",
  endSure: "Jetzt beenden?",
  ended: "{name} beendet",
  started: "Der Abend hat begonnen",
  name: "Wie er heißen soll",
  nameHint: "Leer lassen, dann ist es das Datum",
  bar: "Bar",
  menu: "Getränkekarte",
  noMenu: "Keine Getränkekarte",
  from: "Beginn",
  to: "Ende",
  toHint: "Leer lassen, solange er läuft.",
  notes: "Notizen",
  made: "Was gemixt wurde",
  madeNone: "Noch nichts. Was ihr mixt, erscheint hier von selbst.",
  count: { one: "{count} eingetragen", other: "{count} eingetragen" },
  rated: "Wie es allen geschmeckt hat",
  photos: "Fotos",
  delete: "Abend löschen",
  deleteHint: "Was gemixt wurde, bleibt im Logbuch.",
  deleted: "{name} gelöscht",
  partOf: "Teil von",
  guestPage: "Gästeseite",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = ["bar"];
