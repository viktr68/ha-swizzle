import type en from "../en/guestHost.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gastenpagina",
  intro:
    "De drankjes van vanavond op een tv en op de telefoons van je gasten. Ze scannen de code en zien de kaart, met hulp bij het kiezen: zonder app, account of login. Hoeveelheden, notities, beoordelingen, het logboek en personen zien ze nooit.",
  menu: "Wat erop staat",
  makeable: "Alles wat je kunt maken",
  drop: "Laat weg wat je niet kunt maken, in plaats van het te markeren",
  cold: "Laten zien hoe koud het is",
  coldHint: "Bij bier, wijn en frisdrank, volgens de sensor waar ze staan. Alleen zolang het precies goed is.",
  bar: "Aan welke bar",
  eachBar: "Elke bar kan een eigen gastenpagina hebben, met een eigen code.",
  isOn: "actief",
  onAt: "Nu actief: {bars}",
  leaveOut: "Laat weg",
  water: "Water",
  hours: "Stopt vanzelf na",
  hoursN: "{hours} uur",
  offMenuHint: "Wil je iets van de kaart houden, open dan het drankje of de fles en vink ‘Niet op de gastenkaart’ aan.",
  address: "Waar de link werkt",
  atHome: "Alleen thuis",
  anywhere: "Overal vandaan",
  wifi:
    "Je gasten moeten op een wifinetwerk zitten dat Home Assistant bereikt. Veel gastnetwerken staan dat niet toe, dus probeer de link eerst op het jouwe.",
  anywhereText:
    "Zolang de pagina actief is, kan iedereen met de link hem vanaf internet bekijken zonder in te loggen.",
  start: "Start de gastenpagina",
  startAgain: "Start opnieuw met een nieuwe code",
  confirmAgain: "Opnieuw starten? De link die je gasten nu hebben, werkt dan niet meer.",
  running: "De gastenpagina is actief",
  endsAt: "Stopt: {time}",
  scan: "Je gasten scannen de code of openen de link.",
  copyLink: "Kopieer link",
  copied: "Gekopieerd",
  copyFailed: "Kopiëren lukte niet; selecteer de link en kopieer hem met de hand.",
  openLarge: "Open de grote weergave",
  end: "Sluit de gastenpagina af",
  confirmEnd: "Gastenpagina afsluiten? De link werkt dan meteen niet meer.",
  tvTitle: "Toon op een tv",
  tvText: "Open dit adres in de browser van de tv. Die toont een code; typ hem hier.",
  tvCode: "Code op de tv",
  letIn: "Toon de kaart",
  letInDone: "Klaar. De tv toont de kaart over een paar seconden.",
  settingsHint: "De kaart van vanavond voor je gasten, op een tv en op hun eigen telefoon, zonder login. Je start de pagina als er gasten komen.",
  open: "Open de gastenpagina",
  remoteCheck: "Sta de gastenpagina toe op de externe URL",
  remoteText:
    "Uit: de link werkt alleen thuis. Aan: wie een gastenpagina start, kan kiezen dat de link ook vanaf internet werkt. Iedereen met de link ziet dan de kaart zonder login, tot de pagina stopt. Alleen een beheerder kan dit wijzigen.",
  proxyText:
    "Bereik je Home Assistant via een eigen proxy of tunnel? Zorg dan dat die het adres van de bezoeker doorgeeft. Anders lijkt iedereen thuis te zijn en werkt de link ook vanaf internet, zelfs als dit uit staat.",
  noRemote: "In Home Assistant is geen externe URL ingesteld, dus er is nog niets te gebruiken.",
  more: "Wat gasten kunnen doen",
  orders: "Een drankje bestellen",
  ordersHint: "Wat ze bestellen verschijnt bij Vanavond, met hun voornaam als ze die invullen. Er wordt niets genoteerd tot jij aangeeft dat het gemaakt is. De namen worden niet bewaard.",
  blind: "Een blindproeverij beoordelen",
  blindHint: "De proeverij die je hebt klaargezet verschijnt vanzelf, en de onthulling komt op de grote weergave.",
  vitola: "Naar de gastenpagina van Vitola",
  vitolaHint: "Een link naar de sigaren van vanavond, zolang die pagina aanstaat.",
} satisfies Translated<typeof en>;

/** Keys whose Dutch is intentionally the same as the English. */
export const same: string[] = ["water"];
