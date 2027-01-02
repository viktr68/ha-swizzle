// The tools and the techniques: each has a picture (SPEC §4e). Run: npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { HOWTOS, TOOLS_FOR } from "../src/howto.ts";
import { TOOLS } from "../src/recipes.ts";

const FOLDER = new URL("../../custom_components/swizzle/frontend/", import.meta.url);
const files = (folder: string) => readdirSync(new URL(folder, FOLDER)).filter((file) => file !== "small").sort();
const named = (ids: readonly string[]) => ids.map((id) => `${id}.webp`).sort();
const light = (folder: string, most: number) => {
  for (const file of files(folder)) assert.ok(statSync(new URL(folder + file, FOLDER)).size < most, `${folder}${file} is large for what it shows`);
};

test("every tool and every technique has a picture, and there is none to spare", () => {
  assert.deepEqual(files("tools/"), named(TOOLS));
  assert.deepEqual(files("howto/"), named(HOWTOS));
  assert.deepEqual(files("howto/small/"), named(HOWTOS));
  light("tools/", 6_000);
  light("howto/", 40_000);
  light("howto/small/", 6_000);
});

test("the tools of a technique are in the order of every list of tools", () => {
  for (const id of HOWTOS) {
    assert.ok(TOOLS_FOR[id].length);
    assert.deepEqual(TOOLS_FOR[id], TOOLS.filter((one) => TOOLS_FOR[id].includes(one)));
  }
});
