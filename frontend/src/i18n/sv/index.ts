import add, { same as addSame } from "./add.ts";
import bar, { same as barSame } from "./bar.ts";
import common, { same as commonSame } from "./common.ts";
import empty, { same as emptySame } from "./empty.ts";
import item, { same as itemSame } from "./item.ts";
import kind, { same as kindSame } from "./kind.ts";
import nav, { same as navSame } from "./nav.ts";
import settings, { same as settingsSame } from "./settings.ts";

export const sv = { add, bar, common, empty, item, kind, nav, settings };

export const same: Record<string, string[]> = {
  add: addSame,
  bar: barSame,
  common: commonSame,
  empty: emptySame,
  item: itemSame,
  kind: kindSame,
  nav: navSame,
  settings: settingsSame,
};
