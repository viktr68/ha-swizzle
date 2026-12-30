import type en from "../en/stats.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Statistiques",
  period: "Période",
  months: "12 mois",
  thisYear: "Cette année",
  all: "Depuis le début",
  since: "À partir du {date}",
  made: { one: "Préparé {count} fois", other: "Préparés {count} fois" },
  different: { one: "{count} cocktail", other: "{count} cocktails différents" },
  counted: "Chaque fois qu'un cocktail est préparé compte pour une, quel que soit le nombre de personnes.",
  empty: "Aucun cocktail n'a été préparé pendant cette période.",
  families: "Par type de cocktail",
  familiesHint: "Un cocktail peut être de plusieurs types.",
  familyNone: "Autres",
  spirits: "Par spiritueux de base",
  spiritNone: "Sans spiritueux",
  most: "Les plus préparés",
  best: "Les mieux notés",
  bestHint: "Ce que tout le monde à la maison en a pensé, en moyenne.",
  served: "Les mieux notés de ce qui se sert tel quel",
  new: "Nouveaux cocktails goûtés",
  won: "Quelle version a gagné",
  wonHint: "Les cocktails dont plusieurs versions ont été notées, la meilleure version en premier.",
  even: "Elles se valent.",
  blind: "Dégustations à l'aveugle",
  blindHint: "Leurs notes restent dans chaque dégustation et ne comptent dans aucun chiffre ici.",
  from: { one: "sur {count} entrée", other: "sur {count} entrées" },
  times: { one: "{count} fois", other: "{count} fois" },
  taste: "Votre goût",
  tasteHint: "D'après vos propres notes pendant cette période : les cocktails auxquels vous avez donné plus que votre moyenne de {stars}, à côté des autres.",
  tasteWait: "Quand vous aurez noté {needed} cocktails pendant cette période, vous verrez ici ce que vous aimez. Pour l'instant : {count}.",
  tasteSame: "Vous avez donné la même note aux {count}, il n'y a donc encore rien à comparer.",
  high: "Bien notés par vous",
  rest: "Les autres",
  more: "Plus : {tastes}",
  less: "Moins : {tastes}",
  alike: "Ils ont à peu près le même goût.",
} satisfies Translated<typeof en>;

/** Keys whose French is intentionally the same as the English. */
export const same: string[] = [];
