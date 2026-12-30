// The blind taste test and guests' orders as the panel and the guest page draw them (SPEC §7b, §7c). What the server
// tells, and to whom, is tested in tests/test_blinds.py and tests/test_orders.py. Run: npm test.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import type { BlindTest, Item, SwizzleData } from "../src/api.ts";
import { averages, blindDrink, blindsOf, numberName, toScore, whoScored } from "../src/blind-parts.ts";
import { visitorId } from "../src/guest/frame.ts";
import { best, blindNews } from "../src/guest-blind.ts";
import { refusal, shownOrders, type Order } from "../src/guest-orders.ts";
import type { MenuData } from "../src/guest-picker.ts";
import "../src/i18n/guest.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { Catalog } from "../src/model.ts";
import { Cookbook } from "../src/recipes.ts";
import { starsAt } from "../src/star-shape.ts";
import { builtin, dataWith } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const order = (id: string, state: Order["state"]): Order => ({ id, entry_id: "negroni", state });

test("a phone sees all that waits, and only the last of what is done with", () => {
  const all = [order("a", "ready"), order("b", "declined"), order("c", "waiting"), order("d", "ready"), order("e", "ready"), order("f", "waiting")];
  assert.deepEqual(shownOrders(all).map((one) => one.id), ["b", "c", "d", "e", "f"]);
  assert.deepEqual(shownOrders([]), []);
});

test("why not is said in words, whatever the server's word for it", () => {
  assert.match(refusal("order_out"), /run out/);
  assert.equal(refusal("something new"), refusal("failed"));
  assert.equal(refusal("saved"), refusal("failed"), "only what says no is a refusal");
});

test("liked best is the highest average, when there is anything to be better than", () => {
  const of = (...all: (number | null)[]) => best(all.map((average) => ({ average })));
  assert.equal(of(3, 4.5, 4), 4.5);
  assert.equal(of(4, 4), null);
  assert.equal(of(4, null), null);
  assert.equal(of(null, null), null);
});

test("the large view goes to a test that is new, and to the reveal", () => {
  const data = (blind: object | null) => ({ blind }) as unknown as MenuData;
  const on = { id: "x", revealed: false };
  assert.equal(blindNews(undefined, data(on)), false, "it is at the top already when the page opens");
  assert.equal(blindNews(data(null), data(on)), true);
  assert.equal(blindNews(data(on), data({ ...on, scored: 3 })), false);
  assert.equal(blindNews(data(on), data({ ...on, revealed: true })), true);
  assert.equal(blindNews(data(on), data(null)), false);
});

test("a phone keeps one id for a page, and has another for the next", () => {
  const kept = new Map<string, string>();
  const store = () => ({ getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) });
  const first = visitorId("/guest/one", store);
  assert.match(first, /^[0-9a-f]{32}$/);
  assert.equal(visitorId("/guest/one", store), first);
  const second = visitorId("/guest/two", store);
  assert.notEqual(second, first);
  assert.equal(kept.size, 1, "nothing is left of the page before");
  const refused = () => {
    throw new Error("not allowed");
  };
  assert.match(visitorId("/guest/one", refused), /^[0-9a-f]{32}$/);
});

test("a finger on the stars means a half or a whole one", () => {
  const stars = { getBoundingClientRect: () => ({ left: 100, width: 200 }) } as unknown as Element;
  assert.deepEqual([90, 105, 135, 261, 299, 400].map((x) => starsAt(x, stars)), [0.5, 0.5, 1, 4.5, 5, 5]);
});

const blind = (values: Partial<BlindTest>): BlindTest => ({
  id: "t", name: null, created_by: "other", created_at: "2026-12-30T18:00:00+00:00", revealed_at: null, count: 2, scored: 0, yours: null, numbers: null, scores: null, guests: [], ...values,
});

test("a test waits for the score of everybody but whoever set it up, until the reveal", () => {
  const tests = [blind({ id: "old", created_at: "2026-12-29T18:00:00+00:00" }), blind({ id: "mine", created_by: "me" }), blind({ id: "over", revealed_at: "2026-12-30T20:00:00+00:00", created_at: "2026-12-30T19:00:00+00:00" }), blind({ id: "new" })];
  const data = dataWith({ blind_tests: tests });
  assert.deepEqual(toScore(data).map((one) => one.id), ["new", "old"]);
  assert.deepEqual(blindsOf(data).map((one) => one.id), ["mine", "new", "old", "over"]);
});

test("who gave what: guests without a name are numbered, and who gave nothing isn't there", () => {
  const guest = (name: string | null, scores: (number | null)[]) => ({ id: String(name), name, scores, phone: !name });
  const test = blind({ scores: { anna: [4, 3], kim: [null, null] }, guests: [guest(null, [5, null]), guest("Robin", [1, 1]), guest(null, [2, 2])] });
  const all = whoScored(test, (id) => id.toUpperCase());
  assert.deepEqual(all.map((one) => one.name), ["ANNA", "Guest 1", "Robin", "Guest 2"]);
  assert.deepEqual(averages(2, all.map((one) => one.scores)), [{ average: 3, scores: 4 }, { average: 2, scores: 3 }]);
  assert.deepEqual(averages(2, []), [{ average: null, scores: 0 }, { average: null, scores: 0 }]);
});

test("a number is called what it is called now, or was when it was deleted", () => {
  const items = [{ id: "fog", ingredient_id: "ipa", label: "Fog" } as Item];
  const data = dataWith({ items });
  const catalog = new Catalog(builtin, [], []);
  const book = new Cookbook(builtin, data, catalog);
  const of = (values: object) => numberName({ data, catalog, book }, { version_id: null, drink_id: null, item_id: null, gone: null, ...values });
  const version = builtin.versions.find((one) => one.drink_id === "negroni")!;
  assert.equal(of({ item_id: "fog" }), "Fog");
  assert.equal(of({ version_id: version.id }), book.version(version.id)!.name);
  assert.equal(of({ gone: { version: "Smoky", drink: "Mine" } }), "Smoky");
  assert.equal(of({ gone: { label: "Haze", ingredient_id: "ipa" } }), "Haze");
  assert.equal(of({ gone: { ingredient_id: "ipa" } }), "IPA");
  assert.equal(blindDrink({ book }, blind({ numbers: [{ version_id: version.id, drink_id: "negroni", item_id: null, gone: null }] })), "Negroni");
  assert.equal(blindDrink({ book }, blind({})), "", "nothing to go by until the reveal");
});
