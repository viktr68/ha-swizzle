import type en from "../en/amount.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Cuánto queda",
  hint: "Si quieres llevar la cuenta, indica el tamaño de la botella. Así, lo que registres se resta de lo que queda.",
  sizeTitle: "Tamaño",
  sizeHintCounted: "El tamaño de cada unidad, para que lo que registres descuente la cantidad correcta.",
  size: "Tamaño de la botella, {unit}",
  sizeEach: "Tamaño de cada unidad, {unit}",
  unknown: "Sin definir",
  of: "Aproximadamente {left} de {size}",
  byEye: "A ojo",
  typed: "O escríbelo, {unit}",
  stop: "Dejar de llevar la cuenta",
  now: "Como está ahora",
  nowLeft: "{name}: quedan {amount}",
  new: "Nueva, sin abrir",
  empty: "Vacía",
  weigh: "Pesar",
  which: "Qué estás pesando",
  emptyKnown: "La botella vacía pesa {weight}.",
  emptyWorkedOut: "La botella vacía pesa aproximadamente {weight}, calculado a partir de una llena.",
  emptyUnknown: "Pesa la botella una vez cuando esté nueva o cuando esté vacía. Después, su peso dice cuánto queda.",
  grams: "{n} g",
  ounces: "{n} oz",
  shownGrams: "Lo que marca la báscula, g",
  shownOunces: "Lo que marca la báscula, oz (peso)",
  read: "Leer la báscula",
  looksEmpty: "Eso es lo que pesa la botella vacía. ¿Se agotó?",
  markOut: "Marcar como agotado",
  alike: "Pésala siempre igual: con o sin el tapón o el vertedor.",
  density: "Densidad",
  densityHint: "Se usa para pasar de peso a ml. Vale para todo lo de este tipo: {name}.",
  perMl: "Gramos por ml",
  densityUsual: "Volver a lo habitual",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["grams", "ounces"];
