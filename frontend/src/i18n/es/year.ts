import type en from "../en/year.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Tu año {year}",
  which: "Qué año",
  notYet: "El repaso de {year} se abre en diciembre.",
  none: "No hay nada en el registro de {year}.",
  tried: { one: "{count} cóctel nuevo probado", other: "{count} cócteles nuevos probados" },
  most: "El que más se preparó",
  favourites: "Tus favoritos preparados ese año",
  changed: "La versión que más cambió",
  changedFrom: "Cambiada a partir de {name}",
  evenings: { one: "{count} velada", other: "{count} veladas" },
  photos: { one: "{count} foto", other: "{count} fotos" },
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
