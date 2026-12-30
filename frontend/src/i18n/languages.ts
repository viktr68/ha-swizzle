// The languages besides English. Each is a file of its own that the panel fetches when a user needs it
// (load.ts, build.mjs). Imports nothing: the panel, the build and the tests all read it.
//
// To add one: its code here, src/i18n/<code>/ with every area, a line in translated.ts, and
// custom_components/swizzle/translations/<code>.json.

export const CODES: readonly string[] = ["sv"];
