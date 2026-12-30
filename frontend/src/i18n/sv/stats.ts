import type en from "../en/stats.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Statistik",
  period: "Period",
  months: "12 månader",
  thisYear: "I år",
  all: "Allt",
  since: "Från {date}",
  made: { one: "Gjord {count} gång", other: "Gjorda {count} gånger" },
  different: { one: "{count} drink", other: "{count} olika drinkar" },
  counted: "Varje gång en drink görs räknas som en, hur många den än var till.",
  empty: "Inga drinkar gjordes under den här tiden.",
  families: "Efter sorts drink",
  familiesHint: "En drink kan vara av mer än en sort.",
  familyNone: "Övriga",
  spirits: "Efter bassprit",
  spiritNone: "Utan sprit",
  most: "Gjorda flest gånger",
  best: "Högst betyg",
  bestHint: "Vad alla hemma tyckte, i genomsnitt.",
  served: "Högst betyg av det som serveras som det är",
  new: "Nya drinkar ni provat",
  won: "Vilken version som vann",
  wonHint: "Drinkar där mer än en version har fått betyg, den bästa versionen först.",
  even: "De är lika bra.",
  blind: "Blindtester",
  blindHint: "Poängen stannar i varje test och räknas inte in i någon siffra här.",
  from: { one: "från {count} loggning", other: "från {count} loggningar" },
  times: { one: "{count} gång", other: "{count} gånger" },
  taste: "Din smak",
  tasteHint: "Från dina egna betyg under den här tiden: drinkarna du gav mer än ditt genomsnitt på {stars}, bredvid de andra.",
  tasteWait: "När du har satt betyg på {needed} drinkar under den här tiden kan du se här vad du gillar. Hittills: {count}.",
  tasteSame: "Du gav alla {count} samma betyg, så det finns inget att jämföra än.",
  high: "Högt betyg av dig",
  rest: "De andra",
  more: "Mer: {tastes}",
  less: "Mindre: {tastes}",
  alike: "De smakar ungefär likadant.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["period"];
