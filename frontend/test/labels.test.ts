// What a label opens, and how many fit. The codes themselves are read back in qr.test.ts and by hand. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Bar, Hass, Item } from "../src/api.ts";
import { labelFor, labelPath, layout, linkTo, makePath, sheetDocument, targetFrom, targetKey, webAddresses, written, type Target } from "../src/labels.ts";
import { Catalog } from "../src/model.ts";
import { fromPath, pageOf } from "../src/nav.ts";
import { builtin, dataWith } from "./fixtures.ts";

const bar = (id: string, name: string) => ({ id, name, icon: "", away: false, notes: null }) as unknown as Bar;
const gin = { id: "g1", bar_id: "b1", ingredient_id: "gin", label: "Harbour <Dry>", producer: "Lind", vintage: null } as unknown as Item;
const homeWith = (bars: Bar[]) => {
  const data = dataWith({ bars, items: [gin] });
  return { data, catalog: new Catalog(builtin, data.ingredients) };
};
const home = homeWith([bar("b1", "Bar"), bar("b2", "Patio")]);
const item: Target = { kind: "item", id: "g1" };

test("a label opens the page the server's tags open", () => {
  // The same three as in tests/test_tags.py.
  assert.equal(labelPath(item), "/swizzle/bar/item/g1");
  assert.equal(labelPath({ kind: "place", id: "shelf" }), "/swizzle/bar/place/shelf");
  assert.equal(labelPath({ kind: "bar", id: "b1" }), "/swizzle/tonight/at/b1");
  const inPanel = labelPath({ kind: "bar", id: "b1" }).slice("/swizzle".length);
  assert.deepEqual([fromPath(inPanel), pageOf(inPanel)], ["tonight", ["at", "b1"]]);
});

test("the page to make one has the thing in its address", () => {
  assert.deepEqual(pageOf(makePath(item).slice("/swizzle".length)), ["labels", "item", "g1"]);
  assert.deepEqual(targetFrom(targetKey({ kind: "place", id: "a/b" })), { kind: "place", id: "a/b" });
});

test("the link opens the app, or a web address", () => {
  assert.equal(linkTo(item, "app", "http://ha.test"), "homeassistant://navigate/swizzle/bar/item/g1");
  assert.equal(linkTo(item, "web", "http://ha.test:8123"), "http://ha.test:8123/swizzle/bar/item/g1");
});

test("web addresses are those there are, each once, and never anything but http", () => {
  const hass = (here: string, internal_url: string | null, external_url: string | null) => ({ auth: { data: { hassUrl: here } }, config: { internal_url, external_url } }) as unknown as Hass;
  assert.deepEqual(webAddresses(hass("http://ha.test:8123", "http://ha.test:8123/", "https://out.test/")), [
    { name: "here", url: "http://ha.test:8123" },
    { name: "away", url: "https://out.test" },
  ]);
  assert.deepEqual(webAddresses(hass("http://ha.test", null, "javascript:alert(1)")), [{ name: "here", url: "http://ha.test" }]);
});

test("a label says what it is on, and at which bar when there are more", () => {
  assert.deepEqual(written(home, item), { name: "Harbour <Dry>", detail: "Gin\u00a0· Lind\u00a0· Bar" });
  assert.equal(written(homeWith([bar("b1", "Bar")]), item)!.detail, "Gin\u00a0· Lind");
  assert.deepEqual(written(home, { kind: "bar", id: "b2" }), { name: "Patio", detail: "Tonight" });
  assert.equal(written(home, { kind: "place", id: "gone" }), undefined);
  assert.equal(labelFor(home, { kind: "item", id: "gone" }, "app", ""), undefined);
});

test("what somebody has named something can't be anything but text on the sheet", () => {
  const page = sheetDocument([labelFor(home, item, "app", "")!], "medium");
  assert.ok(!page.includes("<Dry>"));
  assert.ok(page.includes("&#60;Dry&#62;"));
  assert.ok(!/<script|src=|href=|url\(/.test(page));
});

test("labels stand side by side in an image as on paper, until there are too many", () => {
  assert.deepEqual(layout(1, "medium"), { across: 1, width: 720, height: 420 });
  assert.deepEqual(layout(4, "medium"), { across: 3, width: 2160, height: 840 });
  assert.equal(layout(0, "small"), undefined);
  assert.ok(layout(24, "small"));
  assert.equal(layout(200, "large"), undefined);
});
