import add, { same as addSame } from "./add.ts";
import bar, { same as barSame } from "./bar.ts";
import common, { same as commonSame } from "./common.ts";
import diff, { same as diffSame } from "./diff.ts";
import drinks, { same as drinksSame } from "./drinks.ts";
import edit, { same as editSame } from "./edit.ts";
import empty, { same as emptySame } from "./empty.ts";
import family, { same as familySame } from "./family.ts";
import glassGroup, { same as glassGroupSame } from "./glassGroup.ts";
import how, { same as howSame } from "./how.ts";
import ice, { same as iceSame } from "./ice.ts";
import item, { same as itemSame } from "./item.ts";
import kind, { same as kindSame } from "./kind.ts";
import make, { same as makeSame } from "./make.ts";
import method, { same as methodSame } from "./method.ts";
import nav, { same as navSame } from "./nav.ts";
import recipe, { same as recipeSame } from "./recipe.ts";
import settings, { same as settingsSame } from "./settings.ts";
import unit, { same as unitSame } from "./unit.ts";
import unitName, { same as unitNameSame } from "./unitName.ts";
import unitOf, { same as unitOfSame } from "./unitOf.ts";

export const sv = { add, bar, common, diff, drinks, edit, empty, family, glassGroup, how, ice, item, kind, make, method, nav, recipe, settings, unit, unitName, unitOf };

export const same: Record<string, string[]> = {
  add: addSame,
  bar: barSame,
  common: commonSame,
  diff: diffSame,
  drinks: drinksSame,
  edit: editSame,
  empty: emptySame,
  family: familySame,
  glassGroup: glassGroupSame,
  how: howSame,
  ice: iceSame,
  item: itemSame,
  kind: kindSame,
  make: makeSame,
  method: methodSame,
  nav: navSame,
  recipe: recipeSame,
  settings: settingsSame,
  unit: unitSame,
  unitName: unitNameSame,
  unitOf: unitOfSame,
};
