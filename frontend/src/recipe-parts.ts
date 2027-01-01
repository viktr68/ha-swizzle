// Pieces of a recipe that more than one screen shows.

import { html, nothing } from "lit";
import type { Hass, Item, LineMatch, Measure } from "./api";
import { showGlass } from "./glass-view";
import { howtoLink } from "./howto-parts";
import { colon, t, type Key } from "./i18n/index.ts";
import { ingredientPic } from "./ingredient-pic";
import { itemName } from "./model";
import { follow, ingredientPath, toPath } from "./nav";
import type { Readiness } from "./readiness";
import { amountText, lineName, OTHER, tools, type Cookbook, type Version } from "./recipes";
import { shown } from "./units";
import type { Line } from "./api";

/** Every glass, under its headings, and "something else". */
export function glassOptions(book: Cookbook, selected: string) {
  return html`${(["mixed", "beer", "wine"] as const).map(
      (group) => html`<optgroup label=${t(`glassGroup.${group}`)}>
        ${book.lists.glasses.filter((glass) => glass.group === group).map((glass) => html`<option value=${glass.id} ?selected=${glass.id === selected}>${book.glassName(glass.id)}</option>`)}
      </optgroup>`,
    )}
    <option value=${OTHER} ?selected=${selected === OTHER}>${t("recipe.other")}</option>`;
}

/** What there is at the bar for each line: the matches of `lines` or `garnish`, in the same order. */
export interface AtBar {
  ready: Readiness;
  found: (LineMatch | null)[];
  /** The bar it is about, to name the bottles there. */
  bar: string;
  /** The bar to say that something missing is there after all, for who may. */
  have?: string;
}

/** Something counted as missing is there after all: opens its form, filled in as far as is known. */
export function haveLink(ingredient_id: string, name: string, bar_id?: string) {
  const path = toPath("bar", "new", ingredient_id, ...(bar_id ? [bar_id] : []));
  return html`<a class="pill" href=${path} aria-label=${`${t("ready.haveIt")}: ${name}`} @click=${(ev: MouseEvent) => follow(ev, path)}>${t("ready.haveIt")}</a>`;
}

/** The ingredients with their pictures; `links`: a name and its picture lead to the ingredient's page. */
export interface Pictured {
  hass: Hass;
  side: number;
  links?: boolean;
}

/** Some bottles by name, each leading to its page where names do. */
function bottleNames(items: Item[], book: Cookbook, links?: boolean) {
  return items.map((item, i) => {
    const path = toPath("bar", "item", item.id);
    const name = itemName(item, book.catalog);
    return html`${i ? ", " : ""}${links ? html`<a href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${name}</a>` : name}`;
  });
}

/** The ingredients as rows: how much, and of what, and what to know about it at the bar. */
export function lineRows(lines: Line[], book: Cookbook, measure: Measure, times = 1, at?: AtBar, pictured?: Pictured) {
  return lines.map((line, i) => {
    const found = at?.found[i];
    const bottles = at?.ready.bottles(line, found ?? null, at.bar) ?? [];
    const kept = at?.ready.keptOut(line, found ?? null, at.bar) ?? [];
    const amount = shown(line, measure, times);
    const about = [line.how ? t(`how.${line.how}` as Key) : "", book.bottle(line), line.note, line.optional ? t("recipe.optional") : ""].filter(Boolean);
    const name = lineName(line, book.catalog, amount.amount);
    const path = ingredientPath(line.ingredient_id);
    const pic = pictured ? ingredientPic(pictured.hass, book.catalog, line.ingredient_id, pictured.side) : nothing;
    return html`<li class=${pictured ? "pictured" : ""}>
      ${pictured?.links ? html`<a class="tap" href=${path} aria-hidden="true" tabindex="-1" @click=${(ev: MouseEvent) => follow(ev, path)}>${pic}</a>` : pic}
      <span class="amount">${amountText(amount)}</span>
      <span class="what">${pictured?.links ? html`<a class="ingredient" href=${path} @click=${(ev: MouseEvent) => follow(ev, path)}>${name}</a>` : name}${about.length ? html` <span class="about">${about.join(" · ")}</span>` : nothing}
        ${found && found.how !== "there" ? html`<span class="atbar ${found.how}">${at!.ready.line(found, line.ingredient_id)}</span>` : nothing}
        ${bottles.length ? html`<span class="atbar">${t("ready.youHave")}${colon()} ${bottleNames(bottles, book, pictured?.links)}</span>` : nothing}
        ${kept.length ? html`<span class="atbar">${t("ready.keptOut")}${colon()} ${bottleNames(kept, book, pictured?.links)}</span>` : nothing}
        ${found?.how === "missing" && at!.have ? haveLink(found.buy, book.catalog.name(found.buy), at!.have) : nothing}
        ${found?.past ? html`<span class="atbar">${at!.ready.past(found.past)}</span>` : nothing}</span>
    </li>`;
  });
}

/** "You need", and the tools the version takes (SPEC §4). Nothing when it takes none: a beer with a shot beside it. */
export function toolsBlock(version: Version, book: Cookbook) {
  const need = tools(version, book);
  if (!need.length) return nothing;
  return html`<div class="needs">
    <h4>${t("recipe.tools")}</h4>
    <ul>${need.map((one) => html`<li>${t(`tool.${one}`)}${one === "bar_measure" ? html` ${howtoLink("measuring")}` : nothing}</li>`)}</ul>
  </div>`;
}

/** The glass, shown and named, with what to use when there is none at home. */
export function glassBlock(version: Version, book: Cookbook, side: number) {
  const standIn = book.standIn(version.glass);
  return html`<div class="glassblock">
    ${showGlass(version.glass, side)}
    <span>${book.glassName(version.glass, version.glass_text)}</span>
    ${standIn ? html`<span class="about">${t("recipe.standIn", { glass: book.glassName(standIn) })}</span>` : nothing}
  </div>`;
}
