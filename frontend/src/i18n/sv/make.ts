import type en from "../en/make.ts";
import type { Translated } from "../types.ts";

export default {
  title: "Gör",
  times: "Hur många gånger receptet",
  total: { one: "Räcker till {count} drink", other: "Räcker till {count} drinkar" },
  optional: "{name} (kan uteslutas)",
  warm: "Värm glaset med hett vatten och häll ut det.",
  chill: "Kyl glaset.",
  rim: "Fukta glasets kant och doppa den i {list}.",
  rinse: "Skölj glaset med {list} och häll ut resten.",
  muddleGlass: "Mosa {list} försiktigt i glaset.",
  muddleMixing: "Mosa {list} i rörglaset.",
  muddleShaker: "Mosa {list} i shakern.",
  add: "Tillsätt {list}.",
  pour: "Häll {list} i glaset.",
  fill_cubes: "Fyll glaset med is.",
  fill_one_large: "Lägg en stor isbit i glaset.",
  fill_crushed: "Fyll glaset med krossad is.",
  swizzle: "Fyll glaset med is och swizzla tills det blir frost på utsidan.",
  swizzleCrushed: "Fyll glaset med krossad is och swizzla tills det blir frost på utsidan.",
  top: "Fyll upp med {list}.",
  stirGently: "Rör om försiktigt.",
  shake: "Skaka {list} med is tills shakern är kall.",
  dryShake: "Skaka {list} kraftigt utan is.",
  shakeAgain: "Tillsätt is och skaka igen tills shakern är kall.",
  stir: "Rör {list} med is tills det är kallt.",
  throw: "Häll {list} med is fram och tillbaka mellan två bägare tills det är kallt.",
  blend: "Mixa {list} med is tills det är slätt.",
  pourOut: "Häll upp i glaset.",
  strain_none: "Sila ner i glaset.",
  strain_cubes: "Fyll glaset med ny is och sila ner drinken.",
  strain_one_large: "Sila ner i glaset över en stor isbit.",
  strain_crushed: "Fyll glaset med krossad is och sila ner drinken.",
  float: "Lägg {list} överst: häll sakta över baksidan av en sked.",
  garnish: "Garnera med {list}.",
} satisfies Translated<typeof en>;

/** Keys whose Swedish is intentionally the same as the English. */
export const same: string[] = [];
