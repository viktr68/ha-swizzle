import type en from "../en/stats.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Statistik",
  period: "Zeitraum",
  months: "12 Monate",
  thisYear: "Dieses Jahr",
  all: "Gesamt",
  since: "Ab {date}",
  made: { one: "{count}-mal gemixt", other: "{count}-mal gemixt" },
  different: { one: "{count} Drink", other: "{count} verschiedene Drinks" },
  counted: "Jedes Mal, wenn ein Drink gemixt wird, zählt als eins, egal für wie viele Leute.",
  empty: "In dieser Zeit wurden keine Drinks gemixt.",
  families: "Nach Art des Drinks",
  familiesHint: "Ein Drink kann zu mehreren Arten gehören.",
  familyNone: "Andere",
  spirits: "Nach Basisspirituose",
  spiritNone: "Ohne Spirituose",
  most: "Am häufigsten gemixt",
  best: "Am besten bewertet",
  bestHint: "Was alle zu Hause fanden, im Durchschnitt.",
  served: "Am besten bewertet von dem, was pur serviert wird",
  new: "Neue Drinks probiert",
  won: "Welche Version gewonnen hat",
  wonHint: "Drinks, von denen mehr als eine Version bewertet wurde, die beste Version zuerst.",
  even: "Sie sind gleich gut.",
  blind: "Blindverkostungen",
  blindHint: "Ihre Punkte bleiben bei der Verkostung und fließen hier in keine Zahl ein.",
  from: { one: "aus {count} Eintrag", other: "aus {count} Einträgen" },
  times: { one: "{count}-mal", other: "{count}-mal" },
  taste: "Dein Geschmack",
  tasteHint: "Aus deinen eigenen Bewertungen in dieser Zeit: die Drinks, denen du mehr als deinen Durchschnitt von {stars} gegeben hast, neben den anderen.",
  tasteWait: "Wenn du in dieser Zeit {needed} Drinks bewertet hast, siehst du hier, was du magst. Bisher: {count}.",
  tasteSame: "Du hast allen {count} die gleiche Bewertung gegeben, daher gibt es noch nichts zu vergleichen.",
  high: "Von dir hoch bewertet",
  rest: "Die anderen",
  more: "Mehr: {tastes}",
  less: "Weniger: {tastes}",
  alike: "Sie schmecken fast gleich.",
} satisfies Translated<typeof en>;

/** Keys whose German is intentionally the same as the English. */
export const same: string[] = [];
