// The guest page (SPEC §7b): the picker, how an entry is written, the frame's rules and the built bundle.
// What the server lets out is tested in tests/test_guest*.py. Run: npm test.
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fullLink, isLarge, spaced, visitorId } from "../src/guest/frame.ts";
import { guestHostApi } from "../src/guest/host-api.ts";
import { facts, strengthLine } from "../src/guest-entry.ts";
import { choose, type MenuEntry, offered, surprise } from "../src/guest-picker.ts";
import { CODES } from "../src/i18n/languages.ts";
import { setLanguageCode } from "../src/i18n/index.ts";
import { capacity, encodeQr } from "../src/qr.ts";
import { builtin } from "./fixtures.ts";

beforeEach(() => void setLanguageCode("en"));

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
// UK English has none of its own.
const LANGS = ["en", ...CODES].filter((lang) => lang !== "en-GB");

const thing = (id: string, more: Partial<MenuEntry> = {}): MenuEntry => ({
  id, name: id, photo_id: null, group: "drink", glass: "coupe", glass_name: "Coupe", ingredients: [], abv: 18, alcohol: true, families: [],
  occasions: [], producer: null, style: null, vintage: null, ways: [], ...more,
});
const MENU = [
  thing("sour", { families: ["sour"] }),
  thing("stirred", { families: ["stirred_strong"], abv: 30 }),
  thing("spritz", { families: ["spritz"], occasions: ["welcome"], abv: 9 }),
  thing("virgin", { families: ["sour", "non_alcoholic"], alcohol: false, abv: 0 }),
  thing("beer", { group: "beer", abv: 6.4 }),
  thing("whisky", { group: "other", abv: 46 }),
];
const ids = (list: MenuEntry[]) => list.map((one) => one.id);

test("each question narrows the menu, and any can be skipped", () => {
  assert.deepEqual(ids(choose(MENU, { kind: "sour" }).list), ["sour", "virgin"]);
  assert.deepEqual(ids(choose(MENU, { kind: "sour", alcohol: "with" }).list), ["sour"]);
  assert.deepEqual(ids(choose(MENU, { strength: "full" }).list), ["stirred", "whisky"]);
  assert.deepEqual(ids(choose(MENU, { kind: "welcome" }).list), ["spritz"]);
  assert.deepEqual(ids(choose([...MENU, thing("late", { occasions: ["after_dinner"] })], { kind: "after_dinner" }).list), ["late"]);
  assert.deepEqual(ids(choose(MENU, { kind: "beer" }).list), ["beer"]);
  assert.deepEqual(ids(choose(MENU, { kind: "soft" }).list), ["virgin"]);
  assert.equal(choose(MENU, {}).list.length, 3);
});

test("when nothing fits every answer, the closest are shown and said to be", () => {
  const { list, near } = choose(MENU, { strength: "full", kind: "fizzy" });
  assert.equal(near, true);
  assert.equal(list.length, 3);
  assert.deepEqual(choose([], { kind: "sour" }), { list: [], near: true });
});

test("somebody who asked for none is never offered alcohol, however close it comes", () => {
  const { list, near } = choose(MENU, { alcohol: "without", kind: "fizzy" });
  assert.deepEqual([ids(list), near], [["virgin"], true]);
  // How strong says nothing about what has none.
  assert.deepEqual(choose(MENU, { alcohol: "without", strength: "full" }), { list: [MENU[3]], near: false });
  for (let i = 0; i < 40; i++) assert.equal(surprise(MENU, { alcohol: "without" })!.alcohol, false);
  assert.deepEqual(choose([MENU[0]], { alcohol: "without" }).list, []);
});

test("never more than three, and what ran out is never one of them", () => {
  const many = Array.from({ length: 9 }, (_, i) => thing(`d${i}`, { families: ["sour"], unavailable: i < 5 }));
  assert.equal(choose(many, { kind: "sour" }).list.length, 3);
  assert.ok(choose(many, { kind: "sour" }).list.every((one) => !one.unavailable));
  for (let i = 0; i < 40; i++) assert.ok(!surprise(many, {})!.unavailable);
});

test("a drink nobody knows the strength of comes after one that fits, before one that doesn't", () => {
  const unknown = thing("unknown", { abv: null });
  assert.deepEqual(ids(choose([MENU[1], unknown, MENU[2]], { strength: "light", kind: "sour" }).list), ["spritz", "unknown", "stirred"]);
});

test("a surprise fits the answers so far, and the next one is another", () => {
  for (let i = 0; i < 40; i++) {
    const first = surprise(MENU, { strength: "full" })!;
    assert.ok(["stirred", "whisky"].includes(first.id));
    assert.notEqual(surprise(MENU, { strength: "full" }, first.id)!.id, first.id);
  }
  assert.equal(surprise([MENU[0]], {}, "sour")!.id, "sour");
  assert.equal(surprise([], {}), null);
});

test("only what something on the menu answers is asked", () => {
  assert.deepEqual(offered(MENU).kinds, ["sour", "fizzy", "strong", "welcome", "beer", "soft", "other"]);
  assert.equal(offered(MENU).alcohol, true);
  assert.equal(offered([MENU[0]]).alcohol, false);
  assert.deepEqual(offered([{ ...MENU[0], unavailable: true }]).kinds, []);
});

test("every family can be asked for, but for those that say how or how much", () => {
  const kinds = (family: string) => offered([thing("x", { families: [family] })]).kinds;
  const without = builtin.lists.families.filter((family) => !kinds(family).length);
  assert.deepEqual(without.sort(), ["non_alcoholic", "shot"]);
});

test("a guest can ask for a welcome drink, and for before and after dinner; the other occasions are the host's", () => {
  const asked = builtin.lists.occasions.filter((one) => offered([thing("x", { occasions: [one] })]).kinds.length);
  assert.deepEqual(asked, ["welcome", "before_dinner", "after_dinner"]);
});

test("strength and facts, as a guest reads them", () => {
  assert.equal(strengthLine(thing("x", { abv: 24 })), "about 24%");
  assert.equal(strengthLine(MENU[4]), "6.4%");
  assert.equal(strengthLine(MENU[3]), "Alcohol-free");
  assert.equal(strengthLine(thing("x", { abv: null })), "");
  assert.equal(facts(thing("red", { group: "wine", style: "Red wine", vintage: 2019, abv: 13 })), "Red wine · 2019 · 13% · Coupe");
  assert.equal(facts(thing("cola", { group: "soft", alcohol: false, abv: null })), "Coupe");
  const dram = (ways: string[]) => facts(thing("dram", { group: "other", style: "Bourbon", abv: 45, glass_name: null, ways }));
  assert.equal(dram(["neat", "water", "rocks"]), "Bourbon · 45% · Neat, with water, or on the rocks");
  assert.equal(dram(["neat"]), "Bourbon · 45% · Neat");
  void setLanguageCode("sv");
  assert.equal(strengthLine(MENU[4]), "6,4\u00a0%");
});

test("the layout goes by the screen, or by what the link asks for", () => {
  assert.equal(isLarge("", 390, 844), false);
  assert.equal(isLarge("", 844, 390), false, "a phone on its side is still a phone");
  assert.equal(isLarge("", 1920, 1080), true);
  assert.equal(isLarge("", 768, 1024), true);
  assert.equal(isLarge("?view=large", 390, 844), true);
  assert.equal(isLarge("?view=larger", 390, 844), false);
});

test("the QR code holds the whole link, and stays coarse enough for a TV", () => {
  const code = "A".repeat(22);
  assert.equal(fullLink(`/api/swizzle/guest/${code}`, "http://ha.local"), `http://ha.local/api/swizzle/guest/${code}`);
  assert.equal(fullLink(`https://ha.example/api/swizzle/guest/${code}`, "http://ha.local"), `https://ha.example/api/swizzle/guest/${code}`);
  const link = `http://homeassistant.local:8123/api/swizzle/guest/${code}`;
  const qr = encodeQr(link);
  assert.ok(qr.version <= 5 && qr.size <= 37, `version ${qr.version}`);
  assert.ok(link.length <= capacity(qr.version, qr.ecc));
  assert.equal(spaced("482913"), "482 913");
});

test("the frame knows nothing about drinks, so it can be copied as it is", () => {
  for (const file of ["frame.ts", "style.ts", "host-api.ts"]) {
    const code = read(`../src/guest/${file}`).replace('export const DOMAIN = "swizzle";', "");
    assert.doesNotMatch(code, /drink|swizzle|bottle|recipe|cocktail/i, file);
  }
  for (const lang of LANGS) assert.doesNotMatch(read(`../src/i18n/${lang}/guest.ts`), /drink|cocktail|bebida|getränk|boisson|bevanda/i, lang);
});

test("the built page can be written into a script tag, and names no other address", () => {
  const code = read("../../custom_components/swizzle/frontend/swizzle-guest.js");
  assert.ok(code.length > 20000 && code.length < 80000, String(code.length));
  assert.doesNotMatch(code, /<\/script/i);
  const addresses = [...code.matchAll(/https?:\/\/[^"'`\s)]+/g)].map((m) => m[0]);
  assert.deepEqual(addresses.filter((one) => !one.startsWith("http://www.w3.org/")), []);
  assert.doesNotMatch(code, /globalThis|replaceAll|\bimport\(|\.at\(|\.flat\(|\.flatMap\(|fromEntries/, "nothing an older TV's browser lacks");
  const said = code.replace(/\\x([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  for (const lang of LANGS) {
    const help = /help: "([^"]+)"/.exec(read(`../src/i18n/${lang}/guest.ts`))![1];
    assert.ok(said.includes(help), help);
  }
});

test("a phone is known by another id on each page, and finds each again", () => {
  let kept: string | null = null;
  const store = () => ({ getItem: () => kept, setItem: (_: string, value: string) => void (kept = value) });
  const at = (page: string) => visitorId(`/api/swizzle/guest/${page}`, store);
  const [up, down] = [at("up"), at("down")];
  assert.match(up, /^[0-9a-f]{32}$/);
  assert.notEqual(up, down);
  // Back to the first, and to the second again.
  assert.deepEqual([at("up"), at("down"), at("up")], [up, down, up]);
  // One page's address that begins like another's is another page.
  assert.notEqual(at("u"), up);
  // Only so many are kept, and those that were kept before there could be several still are.
  for (const page of ["1", "2", "3", "4", "5"]) at(page);
  assert.equal(kept!.split("\n").length, 5);
  assert.notEqual(at("up"), up);
  kept = `/api/swizzle/guest/old ${"a".repeat(32)}`;
  assert.equal(at("old"), "a".repeat(32));
  // Something else there, or nothing may be kept: it still gets one.
  kept = "/api/swizzle/guest/old <b>";
  assert.match(at("old"), /^[0-9a-f]{32}$/);
  assert.match(visitorId("x", () => { throw new Error("private"); }), /^[0-9a-f]{32}$/);
});

test("the host asks for the link of one bar, over HTTP", async () => {
  const asked: string[] = [];
  const answer = { link: "/api/swizzle/guest/abc", large: "/api/swizzle/guest/abc?view=large", tv: "/api/swizzle/tv" };
  const hass = {
    auth: { data: { hassUrl: "http://home.test:8123/" } },
    fetchWithAuth: async (path: string) => (asked.push(path), { ok: true, status: 200, json: async () => answer }),
  } as unknown as Parameters<typeof guestHostApi.links>[0];
  assert.equal((await guestHostApi.links(hass, "a&b"))!.link, "http://home.test:8123/api/swizzle/guest/abc");
  assert.deepEqual(asked, ["/api/swizzle/guest_link?place=a%26b"]);
});
