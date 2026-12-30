// Holds the cards until Home Assistant has started. Import first: nothing after it runs before then.
//
// Home Assistant loads the cards at the same time as itself, and while it starts it replaces
// window.customElements and HTMLElement (its scoped registry polyfill). A card defined before that is
// unknown to the new registry and shows "Configuration error" until the page is loaded again. Its own
// <home-assistant> element is defined after the replacement, so that is the sign to wait for.

/** For pages without that element, such as a cast screen. */
const PATIENCE_MS = 10000;

await Promise.race([customElements.whenDefined("home-assistant"), new Promise((done) => setTimeout(done, PATIENCE_MS))]);

export {};
