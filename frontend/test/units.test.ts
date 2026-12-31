// Amounts: as entered, and converted only to be shown (SPEC §9). Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Measure } from "../src/api.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { converted, entered, entry, parseAmount, roughMl, sameAmount, showNumber, shown, withUnit } from "../src/units.ts";
import "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const to = (amount: number, unit: string, measure: Measure, times = 1) => {
  const { amount: n, unit: u } = shown({ amount, unit }, measure, times);
  return `${n} ${u}`;
};

test("in the unit it was written in, an amount is exactly as written", () => {
  assert.equal(to(22, "ml", "ml"), "22 ml");
  assert.equal(to(0.33, "oz", "oz"), "0.33 oz");
  assert.equal(to(22.5, "ml", "ml", 3), "67.5 ml");
  assert.equal(to(0.1, "cl", "cl", 3), "0.3 cl");
});

test("cl and ml are one measure written in two ways", () => {
  assert.equal(to(22.5, "ml", "cl"), "2.25 cl");
  assert.equal(to(4.5, "cl", "ml"), "45 ml");
});

test("an ounce is 30 ml, rounded to what a bar measure shows", () => {
  assert.equal(to(1, "oz", "ml"), "30 ml");
  assert.equal(to(1.5, "oz", "cl"), "4.5 cl");
  assert.equal(to(0.25, "oz", "ml"), "7.5 ml");
  assert.equal(to(0.75, "oz", "ml"), "22.5 ml");
  assert.equal(to(0.75, "oz", "cl"), "2.25 cl");
  assert.equal(to(1.25, "oz", "ml"), "37.5 ml");
  assert.equal(to(0.4, "oz", "ml"), "12.5 ml");
  assert.equal(to(0.67, "oz", "ml"), "20 ml");
  assert.equal(to(50, "ml", "oz"), "1.75 oz");
  assert.equal(to(45, "ml", "oz"), "1.5 oz");
  assert.equal(to(2, "cl", "oz"), "0.75 oz");
});

test("rounding comes after the servings, and never leaves nothing", () => {
  assert.equal(to(10, "ml", "oz"), "0.25 oz");
  assert.equal(to(10, "ml", "oz", 3), "1 oz");
  assert.equal(to(2, "ml", "oz"), "0.25 oz");
  assert.equal(to(0.02, "oz", "ml"), "2.5 ml");
});

test("dashes, spoons and pieces are never converted", () => {
  for (const unit of ["dash", "barspoon", "tsp", "tbsp", "piece", "leaf"]) for (const measure of ["ml", "oz"] as const) assert.equal(to(2, unit, measure, 2), `4 ${unit}`);
  assert.deepEqual(shown({ amount: null, unit: "top_up" }, "oz", 4), { amount: null, unit: "top_up" });
});

test("the same amount in another unit is no difference", () => {
  assert.ok(sameAmount({ amount: 1, unit: "oz" }, { amount: 30, unit: "ml" }));
  assert.ok(sameAmount({ amount: 3, unit: "cl" }, { amount: 30, unit: "ml" }));
  assert.ok(!sameAmount({ amount: 1, unit: "dash" }, { amount: 1, unit: "ml" }));
  assert.ok(!sameAmount({ amount: 22, unit: "ml" }, { amount: 22.5, unit: "ml" }));
});

test("numbers are written for the measure and the language", () => {
  assert.equal(showNumber(0.75, "oz"), "¾");
  assert.equal(showNumber(1.5, "oz"), "1½");
  assert.equal(showNumber(0.5, "slice"), "½");
  assert.equal(showNumber(22.5, "ml"), "22.5");
  setLanguageCode("sv");
  assert.equal(showNumber(22.5, "ml"), "22,5");
  assert.equal(showNumber(1200, "ml"), "1200");
});

test("what is typed as an amount", () => {
  const typed: [string, number | undefined][] = [
    ["22.5", 22.5], ["22,5", 22.5], [" 30 ", 30], [".5", 0.5], ["3/4", 0.75], ["1 1/2", 1.5], ["1½", 1.5], ["½", 0.5], ["1 ¾", 1.75], ["⅓", 0.3333],
    ["", undefined], ["0", undefined], ["-1", undefined], ["a few", undefined], ["1 5", undefined], ["1/0", undefined], ["1.2.3", undefined],
  ];
  for (const [text, amount] of typed) assert.equal(parseAmount(text), amount, JSON.stringify(text));
  // What is shown can be read back.
  for (const n of [0.25, 0.75, 1.5, 2.3333, 22.5]) assert.ok(Math.abs(parseAmount(showNumber(n, "oz"))! - n) < 0.005);
});

test("a rough volume counts liquids only", () => {
  assert.deepEqual([roughMl({ amount: 2, unit: "oz" }), roughMl({ amount: 3, unit: "slice" }), roughMl({ amount: null, unit: "top_up" })], [60, 0, 60]);
});

test("a recipe form opens in the household's unit, and saves what isn't typed over as it was written", () => {
  const line = entry({ amount: 20, unit: "ml" }, "oz");
  assert.deepEqual([line.text, line.unit], ["¾", "oz"]);
  assert.deepEqual(entered(line), { amount: 20, unit: "ml" });
  const back = entry({ amount: 0.75, unit: "oz" }, "ml");
  assert.deepEqual([parseAmount(back.text), back.unit], [22.5, "ml"]);
  // Back and forth ends where it began.
  assert.equal(converted(converted(line, "cl"), "ml").text, "20");
  assert.deepEqual(entered(converted(converted(line, "cl"), "ml")), { amount: 20, unit: "ml" });
  // Not measured: as it is.
  assert.deepEqual(entered(entry({ amount: 2, unit: "dash" }, "oz")), { amount: 2, unit: "dash" });
  assert.equal(entry({ amount: 2, unit: "dash" }, "oz").text, "2");
  assert.deepEqual(entered(entry({ amount: null, unit: "top_up" }, "oz")), { amount: null, unit: "top_up" });
});

test("another unit converts a line, but not a number just typed", () => {
  const line = withUnit(entry({ amount: 60, unit: "ml" }, "ml"), "oz");
  assert.deepEqual([line.text, line.unit], ["2", "oz"]);
  const typed = withUnit({ text: "1.5", unit: "ml" }, "oz");
  assert.deepEqual(entered(typed), { amount: 1.5, unit: "oz" });
  // The switch for the whole recipe does convert it.
  assert.equal(parseAmount(converted(typed, "ml").text), 45);
  // Nothing typed yet, or nothing that can be read: only the unit changes.
  assert.deepEqual(converted({ text: "", unit: "ml" }, "oz"), { text: "", unit: "oz" });
  assert.deepEqual(converted({ text: "1/", unit: "ml" }, "oz"), { text: "1/", unit: "oz" });
  // To and from what isn't measured, the number stays.
  assert.deepEqual(entered(withUnit(entry({ amount: 2, unit: "dash" }, "ml"), "ml")), { amount: 2, unit: "ml" });
  assert.deepEqual(entered(withUnit(line, "dash")), { amount: 2, unit: "dash" });
  assert.deepEqual(entered(withUnit(line, "top_up")), { amount: null, unit: "top_up" });
});
