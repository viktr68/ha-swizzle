import common, { same as commonSame } from "./common.ts";
import empty, { same as emptySame } from "./empty.ts";
import nav, { same as navSame } from "./nav.ts";

export const sv = { common, empty, nav };

export const same: Record<string, string[]> = { common: commonSame, empty: emptySame, nav: navSame };
