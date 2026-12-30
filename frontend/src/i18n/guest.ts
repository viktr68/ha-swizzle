// The guest page's texts: its two areas in every language, since the page fetches nothing (SPEC §7b). Import first.
// Names of drinks and ingredients come with the data. UK English has nothing of its own here and falls back to English.

import guest_en from "./en/guest.ts";
import menu_en from "./en/guestMenu.ts";
import guest_sv from "./sv/guest.ts";
import menu_sv from "./sv/guestMenu.ts";
import { register } from "./store.ts";
import type { Area } from "./types.ts";

const add = (lang: string, guest: Area, guestMenu: Area) => register(lang, { areas: { guest, guestMenu }, exceptions: {} });
add("en", guest_en, menu_en);
add("sv", guest_sv, menu_sv);
