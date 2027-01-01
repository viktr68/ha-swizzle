import type en from "../en/bar.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Qué bar",
  all: "Todo",
  add: "Agregar",
  groupBy: "Agrupar",
  byKind: "Por tipo",
  byPlace: "Por lugar",
  noPlace: "Sin lugar definido",
  placeGone: "Este lugar ya no existe.",
  placeEmpty: "Aquí no hay nada.",
  have: "Hay",
  low: "Poco",
  out: "Agotado",
  statusOf: "Cuánto hay: {name}",
  spares: { one: "{count} de reserva", other: "{count} de reserva" },
  count: { one: "queda {count}", other: "quedan {count}" },
  opened: "se abrió el {date}",
  bestBefore: "consumo preferente antes del {date}",
  sparesLeft: { one: "Hay {count} de reserva.", other: "Hay {count} de reserva." },
  openSpare: "Abrir reserva",
  statusSet: "{name}: {status}",
  emptyTitle: "Este bar está vacío",
  emptyText: "Agrega lo que tienes: botellas, refrescos, limas. Toca una vez por cada cosa.",
  emptyAdd: "Agregar lo primero",
  awayTitle: "Fuera de uso",
  awayNote: "Este bar está fuera de uso. Lo que contiene no cuenta en ningún lado hasta que vuelvas a usarlo.",
  bringBack: "Volver a usarlo",
  broughtBack: "{name} vuelve a estar en uso. Revisa qué sigue en buen estado.",
  items: { one: "{count} cosa", other: "{count} cosas" },
  left: "quedan {amount}",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["statusSet"];
