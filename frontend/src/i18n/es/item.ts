import type en from "../en/item.ts";
import type { Translated } from "../types.ts";

export default {
  gone: "Esto ya no está en el bar.",
  label: "Nombre en la etiqueta",
  labelHint: "p. ej., Absolut",
  producer: "Productor",
  vintage: "Cosecha",
  ingredient: "Qué es",
  status: "Cuánto hay",
  spares: "Reserva sin abrir",
  count: "Cantidad",
  countHint: "Déjalo vacío si no llevas la cuenta",
  place: "Lugar",
  bought: "Compra o preparación",
  opened: "Apertura",
  bestBefore: "Consumo preferente",
  abv: "Graduación, %",
  serve: "Se sirve tal cual",
  serveHint: "Como una cerveza, una copa de vino o un refresco. Aun así, puede usarse en un cóctel.",
  notes: "Notas",
  saved: "Guardado",
  move: "Mover",
  moveTo: "Mover a",
  moveHow: "Cuánto",
  moveAll: "Todo",
  moveSpares: { one: "{count} de reserva", other: "{count} de reserva" },
  moveCount: { one: "{count} unidad", other: "{count} unidades" },
  moved: "{name}: ahora en {bar}",
  nowShared: "{name}: ahora común a todos los bares",
  deleteHint: "Si solo se terminó, mejor márcalo como agotado.",
  deleted: "Eliminado: {name}",
  glass: "Copa o vaso",
  glassAuto: "Lo habitual: {glass}",
  glassEvery: "Para todo lo de este tipo ({name}), no solo esto",
  unmixed: "No usar en cócteles",
  unmixedHint: "Ninguna receta cuenta con ella ni la sugiere. Para una botella que solo se bebe sola.",
  isUnmixed: "no se usa en cócteles",
  ways: "Cómo se sirve",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
