import type en from "../en/stats.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Estadísticas",
  period: "Periodo",
  months: "12 meses",
  thisYear: "Este año",
  all: "Todo",
  since: "Desde el {date}",
  made: { one: "Preparado {count} vez", other: "Preparados {count} veces" },
  different: { one: "{count} cóctel", other: "{count} cócteles distintos" },
  counted: "Cada vez que se prepara un cóctel cuenta como una, sin importar para cuántas personas era.",
  empty: "No se preparó ningún cóctel en este tiempo.",
  families: "Por tipo de cóctel",
  familiesHint: "Un cóctel puede ser de más de un tipo.",
  familyNone: "Otros",
  spirits: "Por destilado base",
  spiritNone: "Sin destilado",
  most: "Los más preparados",
  best: "Mejor calificados",
  bestHint: "Lo que opinaron todos en casa, en promedio.",
  served: "Lo mejor calificado de lo que se sirve tal cual",
  new: "Cócteles nuevos probados",
  won: "Qué versión ganó",
  wonHint: "Cócteles con más de una versión calificada, la mejor versión primero.",
  even: "Son igual de buenas.",
  blind: "Catas a ciegas",
  blindHint: "Sus puntos se quedan en cada cata y no cuentan en ninguna cifra de aquí.",
  from: { one: "de {count} registro", other: "de {count} registros" },
  times: { one: "{count} vez", other: "{count} veces" },
  taste: "Tu gusto",
  tasteHint: "Según tus propias calificaciones en este tiempo: los cócteles a los que diste más que tu promedio de {stars}, junto a los demás.",
  tasteWait: "Cuando hayas calificado {needed} cócteles en este tiempo, podrás ver aquí lo que te gusta. Hasta ahora: {count}.",
  tasteSame: "Diste la misma calificación a los {count}, así que aún no hay nada que comparar.",
  high: "Con calificación alta tuya",
  rest: "Los demás",
  more: "Más: {tastes}",
  less: "Menos: {tastes}",
  alike: "Saben casi igual.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
