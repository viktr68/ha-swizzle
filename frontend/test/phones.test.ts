import { test } from "node:test";
import assert from "node:assert/strict";
import { pickPhone } from "../src/phones.ts";

test("a phone is picked once, and put back", () => {
  assert.deepEqual(pickPhone([], ["a", "b"], "a", true), ["a"]);
  assert.deepEqual(pickPhone(["a"], ["a", "b"], "a", true), ["a"]);
  assert.deepEqual(pickPhone(["a", "b"], ["a", "b"], "a", false), ["b"]);
});

test("a phone that is gone goes from the setting with the next change", () => {
  assert.deepEqual(pickPhone(["gone", "a"], ["a", "b"], "b", true), ["a", "b"]);
  assert.deepEqual(pickPhone(["gone"], ["a"], "a", false), []);
});
