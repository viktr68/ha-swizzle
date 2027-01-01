// How long things keep, in words (SPEC §6b). Run: npm test.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { Fresh, Item } from "../src/api.ts";
import { ago, beginText, reason } from "../src/freshness.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { Catalog } from "../src/model.ts";
import { builtin } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const catalog = () => new Catalog(builtin, []);
const NOW = new Date(2026, 11, 30, 23, 30);
const item = (more: Partial<Item>): Item => ({ id: "i", ingredient_id: "sweet_vermouth", label: null, status: "have", spares: 0, opened_on: null, bought_on: null, best_before: null, ...more }) as Item;
const fresh = (more: Partial<Fresh> = {}): Fresh => ({ days: 60, from: "opened", until: null, why: null, state: null, ...more });

test("how long ago a day was, in the unit that says something", () => {
  const all = (code: string) => {
    setLanguageCode(code);
    return ["2026-12-30", "2026-12-29", "2026-12-22", "2026-12-09", "2026-08-30", "2023-01-01"].map((day) => ago(day, NOW));
  };
  assert.deepEqual(all("en"), ["today", "yesterday", "8 days ago", "3 weeks ago", "4 months ago", "3 years ago"]);
  assert.deepEqual(all("sv").slice(2, 5), ["för 8 dagar sedan", "för 3 veckor sedan", "för 4 månader sedan"]);
});

test("the reason says what the last good day comes from", () => {
  const say = (of: Partial<Item>, why: Fresh["why"], until = "2026-12-01") => reason(item(of), fresh({ why, until }), catalog(), NOW);
  assert.equal(say({ opened_on: "2026-08-30" }, "opened"), "opened 4 months ago");
  assert.equal(say({ ingredient_id: "simple_syrup", opened_on: "2026-08-30" }, "opened"), "opened or made 4 months ago");
  assert.equal(say({ ingredient_id: "simple_syrup", opened_on: "2026-08-30", homemade: true }, "opened"), "made 4 months ago");
  assert.equal(say({ ingredient_id: "lime", bought_on: "2026-12-22" }, "bought"), "bought 8 days ago");
  assert.match(say({ best_before: "2026-12-01" }, "best_before"), /^best before .*2026/);
});

test("one tap is offered when the day isn't known, and for a new one when this one is old", () => {
  const say = (of: Partial<Item>, how?: Partial<Fresh>) => beginText(item(of), how && fresh(how), catalog());
  assert.equal(say({}, {}), "Opened today");
  assert.equal(say({ opened_on: "2026-12-20" }, {}), undefined);
  assert.equal(say({ opened_on: "2026-08-30" }, { state: "past" }), "Opened today");
  assert.equal(say({ opened_on: "2026-08-30", spares: 2 }, { state: "close" }), "Opened a new one");
  assert.equal(say({ ingredient_id: "lime_juice" }, {}), "Opened or made today");
  assert.equal(say({ opened_on: "2026-08-30", homemade: true }, { state: "past" }), "Made today");
  assert.equal(say({ ingredient_id: "lime" }, { from: "bought" }), "Bought today");
  assert.equal(say({ status: "out" }, {}), undefined);
  assert.equal(say({}, { days: null, state: "past", why: "best_before" }), undefined); // a beer: nothing is counted from a day
  assert.equal(say({}), undefined);
});
