// The tabs and their addresses. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromPath, pageOf, TABS, toPath } from "../src/nav.ts";

test("every tab has an address that leads back to it", () => {
  assert.equal(toPath("tonight"), "/swizzle");
  assert.equal(toPath("bar"), "/swizzle/bar");
  for (const tab of TABS) assert.equal(fromPath(toPath(tab).slice("/swizzle".length)), tab);
});

test("an address the panel doesn't know opens the first tab", () => {
  assert.equal(fromPath("/nope"), "tonight");
  assert.equal(fromPath(""), "tonight");
});

test("a tab can have pages below it", () => {
  assert.equal(toPath("bar", "item", "a/b"), "/swizzle/bar/item/a%2Fb");
  assert.equal(fromPath("/bar/item/a%2Fb"), "bar");
  assert.deepEqual(pageOf("/bar/item/a%2Fb"), ["item", "a/b"]);
  assert.deepEqual(pageOf("/bar"), []);
  assert.deepEqual(pageOf("/bar/%"), []);
});
