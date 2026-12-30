import type en from "../en/orders.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Los invitados quieren",
  forWhom: "Para {name}",
  at: "Pedido: {time}",
  made: "Preparado",
  served: "Servido",
  done: "Hecho",
  decline: "Este no",
  gone: "Algo que ya no está aquí",
  count: { one: "{count} pedido de los invitados", other: "{count} pedidos de los invitados" },
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
