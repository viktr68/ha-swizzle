import type en from "../en/print.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Stampa il menu",
  style: "Stile",
  classic: "Classico",
  plain: "Semplice",
  heading: "Intestazione",
  ingredients: "Ingredienti",
  glass: "Bicchiere",
  strength: "Gradazione",
  drawing: "Disegno del bicchiere",
  print: "Stampa",
  share: "Condividi come immagine",
  save: "Salva come immagine",
  making: "Creazione dell'immagine…",
  failed: "Impossibile creare l'immagine.",
  madeHere: "Viene creata su questo dispositivo. Non viene inviato nulla.",
  hold: "Se non viene salvata, tieni premuta l'immagine.",
  inApp: "L'app Home Assistant non può stampare. Salva come immagine, oppure apri Swizzle in un browser.",
  card: "Scheda ricetta",
  cardHint: "La ricetta come immagine, da mandare a un amico.",
  look: "Colori",
  light: "Chiaro",
  dark: "Scuro",
  picture: "Immagine",
  photo: "Foto",
  studio: "Immagine da studio",
  drawn: "Disegno del bicchiere",
  also: "Mostra anche",
  tickVersion: "Il nome della versione",
} satisfies Translated<typeof en>;

/** Keys whose Italian is intentionally the same as the English. */
export const same: string[] = [];
