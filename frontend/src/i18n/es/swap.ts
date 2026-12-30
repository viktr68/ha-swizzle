import type en from "../en/swap.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Listo con un sustituto",
  one: "{use} en lugar de {for}",
  with: "Con un sustituto: {list}",
  withAt: "{bar}, con un sustituto: {list}",
  line: "se sustituye por {name}",
  settings: "Sustitutos",
  hint: "Qué puede reemplazar a qué en una receta. Swizzle nunca sustituye nada por su cuenta y siempre avisa cuando lo hace. Si hay varios para lo mismo, se usa el primero que haya.",
  asks: "Cuando una receta pide",
  use: "sirve esto",
  atHome: "En tus bares",
  allow: "Permitir el sustituto",
  allowed: "Ahora sirve: {use} en lugar de {for}",
  removed: "Ya no sirve: {use} en lugar de {for}",
  offer: "¿Sirve otra cosa?",
  offerHint: "Se recuerda y vale para todas las recetas. Puedes quitarlo en Configuración.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
