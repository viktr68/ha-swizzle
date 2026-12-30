import type en from "../en/fresh.ts";
import type { Translated } from "../types.ts";

export default {
  title: "À utiliser en priorité",
  none: "Rien ne presse pour le moment.",
  for: "Pour",
  fetch: "avec quelque chose à aller chercher",
  dismiss: "Pas maintenant",
  dismissed: "{name} : de côté jusqu'au prochain achat ou à la prochaine ouverture",
  isDismissed: "N'apparaît pas dans « À utiliser en priorité ».",
  undismiss: "L'y afficher à nouveau",
  pastTitle: "Meilleur moment passé",
  past: "Meilleur moment passé : {reason}",
  close: "À utiliser bientôt : {reason}",
  one: "{name}, {reason}",
  opened: "ouverture {ago}",
  made: "ouverture ou préparation {ago}",
  bought: "achat {ago}",
  bestBefore: "à consommer avant le {date}",
  openedToday: "Ouvert aujourd'hui",
  madeToday: "Ouvert ou fait aujourd'hui",
  boughtToday: "Acheté aujourd'hui",
  openedNew: "Nouvelle bouteille ouverte",
  keeps: "Durée de conservation",
  keepsFor: "{name}, au frais et à l'abri de l'air",
  usual: "Selon Swizzle : {days}",
  itKeeps: "se garde longtemps",
  ownDays: "Un nombre de jours",
  howMany: "Combien de jours",
  days: { one: "{count} jour", other: "{count} jours" },
  hint: "Une indication sur le goût, pas un conseil de sécurité alimentaire. Ce que dit l'étiquette passe d'abord.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = ["one"];
