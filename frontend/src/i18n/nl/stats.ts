import type en from "../en/stats.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Statistieken",
  period: "Periode",
  months: "12 maanden",
  thisYear: "Dit jaar",
  all: "Alles",
  since: "Vanaf {date}",
  made: { one: "{count} keer gemaakt", other: "{count} keer gemaakt" },
  different: { one: "{count} drankje", other: "{count} verschillende drankjes" },
  counted: "Elke keer dat een drankje is gemaakt telt als één, voor hoeveel mensen het ook was.",
  empty: "In deze periode zijn geen drankjes gemaakt.",
  families: "Per soort drankje",
  familiesHint: "Een drankje kan van meer dan één soort zijn.",
  familyNone: "Overige",
  spirits: "Per basisdrank",
  spiritNone: "Zonder sterkedrank",
  most: "Het vaakst gemaakt",
  best: "Best beoordeeld",
  bestHint: "Wat iedereen thuis vond, gemiddeld.",
  served: "Best beoordeeld van wat zo wordt geserveerd",
  new: "Nieuwe drankjes geprobeerd",
  won: "Welke versie won",
  wonHint: "Drankjes waarvan meer dan één versie is beoordeeld, de beste versie eerst.",
  even: "Ze zijn even goed.",
  blind: "Blindproeverijen",
  blindHint: "De punten blijven bij elke proeverij en tellen hier in geen enkel cijfer mee.",
  from: { one: "{count} keer genoteerd", other: "{count} keer genoteerd" },
  times: { one: "{count} keer", other: "{count} keer" },
  taste: "Jouw smaak",
  tasteHint: "Uit je eigen beoordelingen in deze periode: de drankjes die je meer gaf dan je gemiddelde van {stars}, naast de andere.",
  tasteWait: "Als je in deze periode {needed} drankjes hebt beoordeeld, zie je hier wat je lekker vindt. Tot nu toe: {count}.",
  tasteSame: "Je gaf alle {count} dezelfde beoordeling, dus er is nog niets te vergelijken.",
  high: "Door jou hoog beoordeeld",
  rest: "De andere",
  more: "Meer: {tastes}",
  less: "Minder: {tastes}",
  alike: "Ze smaken ongeveer hetzelfde.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = [];
