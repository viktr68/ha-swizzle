import type en from "../en/print.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Imprimir el menú",
  style: "Estilo",
  classic: "Clásico",
  plain: "Sencillo",
  heading: "Encabezado",
  ingredients: "Ingredientes",
  glass: "Copa o vaso",
  strength: "Graduación",
  drawing: "Dibujo de la copa o vaso",
  print: "Imprimir",
  share: "Compartir como imagen",
  save: "Guardar como imagen",
  making: "Creando la imagen…",
  failed: "No se pudo crear la imagen.",
  madeHere: "Se crea en este dispositivo. No se sube nada.",
  hold: "Si no se guarda, mantén presionada la imagen.",
  inApp: "La app de Home Assistant no puede imprimir. Guárdalo como imagen o abre Swizzle en un navegador.",
  card: "Tarjeta de receta",
  cardHint: "La receta como imagen, para enviársela a alguien.",
  look: "Colores",
  light: "Claro",
  dark: "Oscuro",
  picture: "Imagen",
  photo: "Foto",
  studio: "Imagen de estudio",
  drawn: "Dibujo de la copa o vaso",
  also: "Mostrar también",
  tickVersion: "Cómo se llama la versión",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
