// The glasses: each has a drawing and a picture (SPEC §4b). Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { SHAPES } from "../src/glasses.ts";
import { builtin } from "./fixtures.ts";

const FOLDER = new URL("../../custom_components/swizzle/frontend/glasses/", import.meta.url);

test("every glass is drawn and has a picture, and there is none to spare", () => {
  const glasses = builtin.lists.glasses.map((one) => one.id).sort();
  const files = readdirSync(FOLDER).filter((file) => file !== "small").sort();
  assert.deepEqual(Object.keys(SHAPES).sort(), glasses);
  assert.deepEqual(files, glasses.map((id) => `${id}.webp`));
  assert.deepEqual(readdirSync(new URL("small/", FOLDER)).sort(), files);
  for (const file of files) assert.ok(statSync(new URL(file, FOLDER)).size < 20_000, `${file} is large for what it shows`);
});
