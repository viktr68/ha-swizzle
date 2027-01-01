// Syrups and the like made at home (SPEC §6d). Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Homemade } from "../src/api.ts";
import { homemadeAmount, homemadeSteps } from "../src/homemade.ts";
import { en } from "../src/i18n/en/index.ts";
import { CODES } from "../src/i18n/languages.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { Catalog } from "../src/model.ts";
import { builtin } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const OWN: Homemade = { lines: [{ ingredient_id: "honey", amount: 300, unit: "g" }], makes_ml: 250, fresh_days: null, steps: ["Stir."] };
const made = builtin.ingredients.filter((one) => one.homemade);

test("every step of a built-in recipe has a text, and every text a step", () => {
  const steps = new Set(made.flatMap((one) => one.homemade!.steps.map((step) => `do_${(step as { do: string }).do}`)));
  assert.deepEqual([...steps].sort(), Object.keys(en.homemade).filter((key) => key.startsWith("do_")).sort());
});

test("a built-in recipe reads as a recipe, in every language", () => {
  const catalog = () => new Catalog(builtin, []);
  const of = (id: string, times = 1) => homemadeSteps(catalog().get(id)!.homemade!, catalog(), times);
  assert.deepEqual(of("simple_syrup"), ["Warm sugar and water gently and stir until the sugar has dissolved.", "Let it cool, pour it into a clean bottle and keep it in the fridge."]);
  assert.equal(of("cinnamon_syrup")[1], "Break cinnamon sticks into pieces and add to the syrup.");
  assert.equal(of("cinnamon_syrup")[3], "Let it stand off the heat for 1 hour.");
  for (const code of CODES) {
    setLanguageCode(code);
    for (const { id, homemade } of made) for (const step of homemadeSteps(homemade!, catalog())) assert.doesNotMatch(step, /[{}]|undefined|homemade\./, `${code} ${id}: ${step}`);
  }
});

test("grams stay grams, with the scale's ounces after them, and the rest follows the household", () => {
  const sugar = { ingredient_id: "sugar", amount: 200, unit: "g" };
  assert.equal(homemadeAmount(sugar, "oz", "g"), "200 g");
  assert.equal(homemadeAmount(sugar, "ml", "oz", 0.5), "100 g (3½ oz)");
  assert.equal(homemadeAmount({ ingredient_id: "water", amount: 200, unit: "ml" }, "cl", "g", 2), "40 cl");
});

test("how long it keeps: the household's recipe, then what it said, then Swizzle's recipe", () => {
  const keeps = (over?: object) => {
    const catalog = new Catalog(builtin, [], over ? [{ id: "grenadine", ...over }] : []);
    return [catalog.homemadeKeeps("grenadine"), catalog.ownHomemade("grenadine"), catalog.swizzlesHomemade("grenadine")];
  };
  assert.deepEqual(keeps(), [14, false, false]);
  assert.deepEqual(keeps({ fresh_days: 9 }), [9, false, false]);
  assert.deepEqual(keeps({ fresh_days: 9, homemade: OWN }), [9, true, true]);
  assert.deepEqual(keeps({ fresh_days: 9, homemade: { ...OWN, fresh_days: 20 } }), [20, true, true]);
  assert.deepEqual(keeps({ homemade: { ...OWN, fresh_days: 0 } }), [null, true, true]);
  const mine = new Catalog(builtin, [{ id: "mine", name: "Mine", kind: "syrup", homemade: OWN }]);
  assert.deepEqual([mine.ownHomemade("mine"), mine.swizzlesHomemade("mine"), mine.ownHomemade("gin")], [true, false, false]);
});
