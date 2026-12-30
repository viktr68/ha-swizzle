import type en from "../en/bar.ts";
import type { Translated } from "../types.ts";

export default {
  which: "Vilken bar",
  all: "Allt",
  add: "Lägg till",
  groupBy: "Gruppera efter",
  byKind: "Efter sort",
  byPlace: "Efter plats",
  noPlace: "Ingen plats vald",
  placeGone: "Den här platsen finns inte längre.",
  placeEmpty: "Här står inget.",
  have: "Finns",
  low: "Lite",
  out: "Slut",
  statusOf: "Hur mycket det finns av {name}",
  spares: { one: "{count} i reserv", other: "{count} i reserv" },
  count: { one: "{count} kvar", other: "{count} kvar" },
  opened: "öppnad {date}",
  bestBefore: "bäst före {date}",
  sparesLeft: { one: "Det finns en i reserv.", other: "Det finns {count} i reserv." },
  openSpare: "Öppna en",
  statusSet: "{name}: {status}",
  emptyTitle: "Baren är tom",
  emptyText: "Lägg till det du har: flaskor, läsk, limefrukter. Tryck en gång för varje.",
  emptyAdd: "Lägg till de första",
  awayTitle: "Undanställda",
  awayNote: "Baren är undanställd. Det som finns i den räknas inte förrän den är tillbaka.",
  bringBack: "Ta fram den",
  broughtBack: "{name} är tillbaka. Se efter vad som fortfarande är bra.",
  items: { one: "{count} sak", other: "{count} saker" },
  left: "{amount} kvar",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["statusSet"];
