// Swizzle's guest page (SPEC §7b): the drinks and its picker, in the shared frame (guest/frame.ts). A bundle of its
// own that guest.py writes into the page, so it fetches nothing but the menu and its pictures.

import "./i18n/guest.ts";
import { type Answers, type Pick, type Question, startGuestPage } from "./guest/frame.ts";
import { ENTRY_CSS, entryText, strengthLine } from "./guest-entry.ts";
import { choose, isKind, KINDS, type MenuData, type MenuEntry, offered, STRENGTHS, surprise } from "./guest-picker.ts";
import { t } from "./i18n/index.ts";

/** One line of why: what the guest asked for first, else what there is to say. */
function why(entry: MenuEntry, answers: Answers): string {
  const kind = KINDS.filter((one) => isKind(entry, one)).filter((one) => !answers.kind || one === answers.kind)[0];
  const strength = strengthLine(entry);
  return [kind ? t(`guestMenu.kind_${kind}`) : "", strength].filter(Boolean).join(" · ") || entry.name;
}

// Between those that fit equally well, a different order on every phone rather than always the same first.
const seed = Math.floor(Math.random() * 9973) + 1;
const order = (id: string): number => id.split("").reduce((n, ch) => (n * 31 + ch.charCodeAt(0) * seed) % 1000003, seed);

const pick = (entry: MenuEntry, answers: Answers): Pick<MenuEntry> => ({ entry, why: why(entry, answers) });

startGuestPage<MenuEntry, MenuData>({
  css: ENTRY_CSS,
  entry: entryText,
  questions: (data) => {
    const { alcohol, kinds } = offered(data.entries);
    const with_or_without: Question = {
      id: "alcohol",
      label: t("guestMenu.alcohol"),
      groups: [{ choices: (["with", "without"] as const).map((id) => ({ id, label: t(`guestMenu.${id}`) })) }],
    };
    return [
      ...(alcohol ? [with_or_without] : []),
      { id: "strength", label: t("guestMenu.strong"), groups: [{ choices: STRENGTHS.map((id) => ({ id, label: t(`guestMenu.${id}`) })) }] },
      { id: "kind", label: t("guestMenu.what"), groups: [{ choices: kinds.map((id) => ({ id, label: t(`guestMenu.kind_${id}`) })) }] },
    ];
  },
  choose: (data, answers) => {
    const { list, near } = choose(data.entries, answers, order);
    return { picks: list.map((entry) => pick(entry, answers)), near };
  },
  surprise: (data, answers, last) => {
    const entry = surprise(data.entries, answers, last);
    return entry && pick(entry, answers);
  },
});
