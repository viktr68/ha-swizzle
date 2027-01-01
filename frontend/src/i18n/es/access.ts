import type en from "../en/access.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Quién solo puede mirar",
  hint: "Las personas que marques pueden verlo todo, registrar y calificar sus propias bebidas, pero no cambiar nada más.",
  nobody: "En este Home Assistant solo hay administradores.",
  admins: "Los administradores siempre pueden cambiar todo: {names}",
  looking: "Puedes verlo todo y registrar tus propias bebidas. Un administrador decide quién puede cambiar lo demás.",
} satisfies Translated<typeof en>;

/** Keys whose Spanish is intentionally the same as the English. */
export const same: string[] = [];
