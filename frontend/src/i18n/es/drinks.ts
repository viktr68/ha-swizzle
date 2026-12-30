import type en from "../en/drinks.ts";
import type { Translated } from "../types.ts";

export default {
  search: "Busca un cóctel o un ingrediente",
  family: "Tipo de cóctel",
  allFamilies: "Todos los tipos",
  occasion: "Ocasión",
  allOccasions: "Cualquier ocasión",
  spirit: "A base de",
  allSpirits: "Cualquier destilado",
  add: "Nuevo cóctel",
  noMatch: "Ningún cóctel coincide.",
  found: { one: "{count} cóctel", other: "{count} cócteles" },
  versions: { one: "{count} versión", other: "{count} versiones" },
  versionOf: "Versión de {name}",
  hidden: { one: "{count} cóctel oculto", other: "{count} cócteles ocultos" },
  gone: "Este cóctel ya no existe.",
  which: "Versiones",
  house: "versión de la casa",
  setHouse: "Usar como versión de la casa",
  houseSet: "Ahora la versión de la casa es: {name}",
  alsoCalled: "También se llama {names}",
  riffOf: "Variante basada en",
  riffs: "Sus variantes",
  by: "Por {name}",
  make: "Preparar",
  tweak: "Nueva versión",
  editVersion: "Editar versión",
  editDrink: "Editar nombre y tipo",
  deleteVersion: "Eliminar esta versión",
  deleteDrink: "Eliminar el cóctel y sus versiones",
  versionDeleted: "Eliminado: {name}",
  hide: "Ocultar este cóctel",
  show: "Mostrar de nuevo",
  isHidden: "Oculto: {name}",
  hiddenNote: "Este cóctel está oculto en la lista.",
  favourite: "Favorito",
  favourites: "Favoritos",
  unmade: "Sin preparar aún",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
