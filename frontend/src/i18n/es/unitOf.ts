import type en from "../en/unitOf.ts";
import type { Translated } from "../types.ts";

export default {
  slice: { one: "{n} rodaja de {name}", other: "{n} rodajas de {name}" },
  wedge: { one: "{n} gajo de {name}", other: "{n} gajos de {name}" },
  twist: { one: "{n} tira de cáscara de {name}", other: "{n} tiras de cáscara de {name}" },
  leaf: { one: "{n} hoja de {name}", other: "{n} hojas de {name}" },
  sprig: { one: "{n} ramita de {name}", other: "{n} ramitas de {name}" },
  measure: "{amount} de {name}",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
