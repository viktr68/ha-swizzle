// The dashboard cards (SPEC §7a). Home Assistant loads this file on every page, so it stays small, and
// nothing is asked of the server until a card is shown.

import "./ready.ts";
import "./i18n/panel.ts";
import { setLanguageCode } from "./i18n/index.ts";
import "./card-tonight";
import "./card-bar";
import "./card-first";
import "./card-drink";
import "./card-menu";
import "./card-evening";
import "./card-next";
import "./card-freezer";
import "./card-want";
import "./card-last";

// The card picker reads the cards' names at once when it opens, so the language has to be here before.
const page = document.documentElement;
const fetch = () => void setLanguageCode(page.lang);
new MutationObserver(fetch).observe(page, { attributeFilter: ["lang"] });
fetch();
