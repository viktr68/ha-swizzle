import type en from "../en/fresh.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Använd de här först",
  none: "Inget behöver användas upp just nu.",
  for: "Till",
  fetch: "hämta något",
  dismiss: "Inte nu",
  dismissed: "{name} visas inte förrän det köps eller öppnas igen",
  isDismissed: "Visas inte under Använd de här först.",
  undismiss: "Visa där igen",
  pastTitle: "Passerat bästa tiden",
  past: "Passerat bästa tiden: {reason}",
  close: "Använd snart: {reason}",
  one: "{name}, {reason}",
  opened: "öppnades {ago}",
  made: "öppnades eller gjordes {ago}",
  bought: "köptes {ago}",
  bestBefore: "bäst före {date}",
  openedToday: "Öppnades idag",
  madeToday: "Öppnades eller gjordes idag",
  boughtToday: "Köptes idag",
  openedNew: "Öppnade en ny",
  keeps: "Hur länge det håller",
  keepsFor: "{name}, kallt och stängt",
  usual: "Som Swizzle har det: {days}",
  itKeeps: "håller länge",
  ownDays: "Ett antal dagar",
  howMany: "Hur många dagar",
  days: { one: "{count} dag", other: "{count} dagar" },
  hint: "En fingervisning om smaken, inget råd om livsmedelssäkerhet. Det som står på etiketten går först.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = ["one"];
