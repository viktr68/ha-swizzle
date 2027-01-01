// "Help me choose" on the guest page (SPEC §7b): which things on the menu fit the guest's answers. Pure, and
// worked out on the guest's phone from the menu's own data; nothing is sent back.

import type { Answers, GuestData, GuestEntry } from "./guest/frame.ts";
import type { BlindTest } from "./guest-blind.ts";
import type { Order } from "./guest-orders.ts";

/** One thing on the menu as the server sends it (guest_menu.py, where the list of fields is kept). */
export interface MenuEntry extends GuestEntry {
  /** "drink" is one that is mixed; the rest is served as it is. */
  group: "drink" | "beer" | "wine" | "soft" | "other";
  /** One of the glasses, "other", or null; its name is in the guest's language. */
  glass: string | null;
  glass_name: string | null;
  ingredients: string[];
  /** In percent. An estimate for a drink; null when it isn't known. */
  abv: number | null;
  alcohol: boolean;
  families: string[];
  occasions: string[];
  producer: string | null;
  style: string | null;
  vintage: number | null;
  /** How it can be served: neat, with water, on the rocks (ways.ts). */
  ways: string[];
  /** How cold it is, as the server writes it: "4 °C". Only when the host shows it and it is just right (SPEC §6c). */
  temperature: string | null;
}

export interface MenuData extends GuestData<MenuEntry> {
  /** Guests may ask for what is on it. */
  ordering: boolean;
  /** What this phone asked for. */
  orders: Order[];
  blind: BlindTest | null;
}

export const STRENGTHS = ["light", "medium", "full"] as const;
/** What a guest can feel like: families put together as somebody who doesn't mix drinks would. */
const FAMILIES: Record<string, string[]> = {
  sour: ["sour"],
  fizzy: ["fizz", "highball", "spritz"],
  strong: ["stirred_strong"],
  fruity: ["tiki", "punch", "frozen"],
  creamy: ["creamy", "flip"],
  hot: ["hot"],
};
export const KINDS = ["sour", "fizzy", "strong", "fruity", "creamy", "hot", "welcome", "before_dinner", "after_dinner", "beer", "wine", "soft", "other"] as const;
/** The occasions a guest can ask for. The others are the host's to think of, when the menu is made. */
const OCCASIONS = ["welcome", "before_dinner", "after_dinner"];
export type Kind = (typeof KINDS)[number];

const SHOWN = 3;
/** From this something fits an answer. */
const FITS = 0.75;
/** What something gets for an answer it says nothing about: behind one that fits, ahead of one that doesn't. */
const UNKNOWN = 0.4;

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** Whether an entry is of a kind. */
export function isKind(entry: MenuEntry, kind: string): boolean {
  if (OCCASIONS.indexOf(kind) >= 0) return entry.occasions.indexOf(kind) >= 0;
  // One made without alcohol is a soft drink too, to somebody who asks for one.
  if (kind === "soft") return entry.group === "soft" || !entry.alcohol;
  if (entry.group !== "drink") return entry.group === kind;
  return (FAMILIES[kind] ?? []).some((family) => entry.families.indexOf(family) >= 0);
}

/** 1 inside what was asked for, falling to 0 eight percent outside it. */
function strengthFit(entry: MenuEntry, wanted: string): number {
  if (!entry.alcohol) return wanted === "light" ? 1 : 0;
  if (entry.abv == null) return UNKNOWN;
  const outside = wanted === "light" ? entry.abv - 13 : wanted === "full" ? 22 - entry.abv : Math.abs(entry.abv - 17.5) - 5;
  return outside <= 0 ? 1 : clamp(1 - outside / 8);
}

const there = (entries: MenuEntry[]) => entries.filter((entry) => !entry.unavailable);

/** The answers worth offering: those something on the menu fits. */
export function offered(entries: MenuEntry[]): { alcohol: boolean; kinds: Kind[] } {
  const now = there(entries);
  return {
    alcohol: now.some((one) => one.alcohol) && now.some((one) => !one.alcohol),
    kinds: KINDS.filter((kind) => now.some((one) => isKind(one, kind))),
  };
}

/** With or without alcohol is never a matter of coming close; how strong says nothing about what has none. */
const allowed = (entry: MenuEntry, answers: Answers): boolean => !answers.alcohol || entry.alcohol === (answers.alcohol === "with");

function parts(entry: MenuEntry, answers: Answers): number[] {
  const out: number[] = [];
  if (answers.strength && answers.alcohol !== "without") out.push(strengthFit(entry, answers.strength));
  if (answers.kind) out.push(isKind(entry, answers.kind) ? 1 : 0);
  return out;
}

/** Everything that can be had, best first, and how many of them fit every answer. `order` settles ties. */
function ranked(entries: MenuEntry[], answers: Answers, order: (id: string) => number): { list: MenuEntry[]; fitting: number } {
  const scored = there(entries)
    .filter((entry) => allowed(entry, answers))
    .map((entry) => {
      const p = parts(entry, answers);
      return { entry, fits: p.every((x) => x >= FITS), total: p.reduce((a, b) => a + b, 0) };
    })
    .sort((a, b) => Number(b.fits) - Number(a.fits) || b.total - a.total || order(a.entry.id) - order(b.entry.id));
  return { list: scored.map((s) => s.entry), fitting: scored.filter((s) => s.fits).length };
}

/** Up to three that fit every answer; when none does, the three that come closest. */
export function choose(entries: MenuEntry[], answers: Answers, order: (id: string) => number = () => 0): { list: MenuEntry[]; near: boolean } {
  const { list, fitting } = ranked(entries, answers, order);
  return { list: list.slice(0, fitting ? Math.min(fitting, SHOWN) : SHOWN), near: !fitting };
}

/** One by chance: of those that fit the answers so far, else of the closest. Another than `last` when there is one. */
export function surprise(entries: MenuEntry[], answers: Answers, last?: string, random: () => number = Math.random): MenuEntry | null {
  const { list, fitting } = ranked(entries, answers, () => 0);
  const pool = list.slice(0, fitting || SHOWN);
  const others = pool.filter((e) => e.id !== last);
  const from = others.length ? others : pool;
  return from[Math.floor(random() * from.length)] ?? null;
}
