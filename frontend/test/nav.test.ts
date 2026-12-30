// The tabs and their addresses. Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromPath, TABS, toPath } from "../src/nav.ts";

test("every tab has an address that leads back to it", () => {
  assert.equal(toPath("tonight"), "/swizzle");
  assert.equal(toPath("bar"), "/swizzle/bar");
  for (const tab of TABS) assert.equal(fromPath(toPath(tab).slice("/swizzle".length)), tab);
});

test("an address the panel doesn't know opens the first tab", () => {
  assert.equal(fromPath("/nope"), "tonight");
  assert.equal(fromPath(""), "tonight");
});
