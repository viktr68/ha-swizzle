import type en from "../en/fresh.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Usar primero",
  none: "No hay nada que usar pronto en este momento.",
  for: "Para",
  fetch: "traer algo",
  dismiss: "Ahora no",
  dismissed: "{name}: no aparece hasta la próxima compra o apertura",
  isDismissed: "No aparece en «Usar primero».",
  undismiss: "Mostrar ahí de nuevo",
  pastTitle: "Pasó su mejor momento",
  past: "Pasó su mejor momento: {reason}",
  close: "Usar pronto: {reason}",
  one: "{name}, {reason}",
  opened: "se abrió {ago}",
  made: "se abrió o se preparó {ago}",
  bought: "en casa desde {ago}",
  bestBefore: "consumo preferente antes del {date}",
  openedToday: "Se abrió hoy",
  madeToday: "Se abrió o se preparó hoy",
  boughtToday: "Compra de hoy",
  openedNew: "Se abrió la reserva",
  keeps: "Cuánto dura",
  keepsFor: "{name}, en frío y con tapa",
  usual: "Según Swizzle: {days}",
  itKeeps: "dura mucho",
  ownDays: "Un número de días",
  howMany: "Cuántos días",
  days: { one: "{count} día", other: "{count} días" },
  hint: "Una orientación sobre el sabor, no un consejo de seguridad alimentaria. Lo que dice la etiqueta va primero.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = ["one"];
