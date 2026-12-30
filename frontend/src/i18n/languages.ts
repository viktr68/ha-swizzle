// The languages besides English, the same as Vitola's. Each is a file of its own that the panel fetches when a
// user needs it (load.ts, build.mjs). Imports nothing: the panel, the build and the tests all read it. A code is
// written as Home Assistant writes it ("en-GB"), and so are its folder and files.
//
// To add one: its code here, src/i18n/<code>/ with every area, a line in translated.ts, all.ts and guest.ts,
// custom_components/swizzle/translations/<code>.json and custom_components/swizzle/data/names/<code>.json.
// One that only differs from English here and there holds just that, and needs neither JSON file when they have
// nothing of it (translated.ts, `partial`).

export const CODES: readonly string[] = ["sv", "es", "de", "fr", "nl", "it", "en-GB"];

/** A code as a name in the source, for what its files export: "en-GB" -> "enGB". */
export const identifier = (code: string): string => code.replaceAll("-", "");
