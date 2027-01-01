import access, { same as accessSame } from "./access.ts";
import add, { same as addSame } from "./add.ts";
import amount, { same as amountSame } from "./amount.ts";
import bar, { same as barSame } from "./bar.ts";
import batch, { same as batchSame } from "./batch.ts";
import blind, { same as blindSame } from "./blind.ts";
import card, { same as cardSame } from "./card.ts";
import collections, { same as collectionsSame } from "./collections.ts";
import common, { same as commonSame } from "./common.ts";
import diff, { same as diffSame } from "./diff.ts";
import drinks, { same as drinksSame } from "./drinks.ts";
import edit, { same as editSame } from "./edit.ts";
import evening, { same as eveningSame } from "./evening.ts";
import family, { same as familySame } from "./family.ts";
import files, { same as filesSame } from "./files.ts";
import fresh, { same as freshSame } from "./fresh.ts";
import glassGroup, { same as glassGroupSame } from "./glassGroup.ts";
import guest, { same as guestSame } from "./guest.ts";
import guestHost, { same as guestHostSame } from "./guestHost.ts";
import guestMenu, { same as guestMenuSame } from "./guestMenu.ts";
import homemade, { same as homemadeSame } from "./homemade.ts";
import how, { same as howSame } from "./how.ts";
import howto, { same as howtoSame } from "./howto.ts";
import ice, { same as iceSame } from "./ice.ts";
import ingredients, { same as ingredientsSame } from "./ingredients.ts";
import item, { same as itemSame } from "./item.ts";
import kind, { same as kindSame } from "./kind.ts";
import labels, { same as labelsSame } from "./labels.ts";
import like, { same as likeSame } from "./like.ts";
import log, { same as logSame } from "./log.ts";
import made, { same as madeSame } from "./made.ts";
import make, { same as makeSame } from "./make.ts";
import menus, { same as menusSame } from "./menus.ts";
import method, { same as methodSame } from "./method.ts";
import nav, { same as navSame } from "./nav.ts";
import occasion, { same as occasionSame } from "./occasion.ts";
import orders, { same as ordersSame } from "./orders.ts";
import photos, { same as photosSame } from "./photos.ts";
import plan, { same as planSame } from "./plan.ts";
import print, { same as printSame } from "./print.ts";
import ready, { same as readySame } from "./ready.ts";
import recipe, { same as recipeSame } from "./recipe.ts";
import served, { same as servedSame } from "./served.ts";
import settings, { same as settingsSame } from "./settings.ts";
import shopping, { same as shoppingSame } from "./shopping.ts";
import stats, { same as statsSame } from "./stats.ts";
import swap, { same as swapSame } from "./swap.ts";
import taste, { same as tasteSame } from "./taste.ts";
import tool, { same as toolSame } from "./tool.ts";
import temperature, { same as temperatureSame } from "./temperature.ts";
import tonight, { same as tonightSame } from "./tonight.ts";
import unit, { same as unitSame } from "./unit.ts";
import unitName, { same as unitNameSame } from "./unitName.ts";
import unitOf, { same as unitOfSame } from "./unitOf.ts";
import want, { same as wantSame } from "./want.ts";
import year, { same as yearSame } from "./year.ts";

export const de = { access, add, amount, bar, batch, blind, card, collections, common, diff, drinks, edit, evening, family, files, fresh, glassGroup, guest, guestHost, guestMenu, homemade, how, howto, ice, ingredients, item, kind, labels, like, log, made, make, menus, method, nav, occasion, orders, photos, plan, print, ready, recipe, served, settings, shopping, stats, swap, taste, temperature, tonight, tool, unit, unitName, unitOf, want, year };

export const same: Record<string, string[]> = {
  howto: howtoSame,
  homemade: homemadeSame,
  access: accessSame,
  add: addSame,
  amount: amountSame,
  bar: barSame,
  batch: batchSame,
  blind: blindSame,
  card: cardSame,
  collections: collectionsSame,
  common: commonSame,
  diff: diffSame,
  drinks: drinksSame,
  edit: editSame,
  evening: eveningSame,
  family: familySame,
  files: filesSame,
  fresh: freshSame,
  glassGroup: glassGroupSame,
  guest: guestSame,
  guestHost: guestHostSame,
  guestMenu: guestMenuSame,
  how: howSame,
  ice: iceSame,
  ingredients: ingredientsSame,
  item: itemSame,
  kind: kindSame,
  labels: labelsSame,
  like: likeSame,
  log: logSame,
  made: madeSame,
  make: makeSame,
  menus: menusSame,
  method: methodSame,
  nav: navSame,
  occasion: occasionSame,
  orders: ordersSame,
  photos: photosSame,
  plan: planSame,
  print: printSame,
  ready: readySame,
  recipe: recipeSame,
  served: servedSame,
  settings: settingsSame,
  shopping: shoppingSame,
  stats: statsSame,
  swap: swapSame,
  taste: tasteSame,
  temperature: temperatureSame,
  tonight: tonightSame,
  tool: toolSame,
  unit: unitSame,
  unitName: unitNameSame,
  unitOf: unitOfSame,
  want: wantSame,
  year: yearSame,
};
