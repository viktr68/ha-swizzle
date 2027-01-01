// A recipe for making an ingredient at home, in words (SPEC §6d). No drawing here.

import type { Homemade, HomemadeLine, Line, Measure, Weight } from "./api.ts";
import { t, type Key } from "./i18n/index.ts";
import type { Catalog } from "./model.ts";
import { amountText, lineName, listOf } from "./recipes.ts";
import { fromGrams, shown } from "./units.ts";

/** How many times over it can be made. */
export const PARTS = [0.5, 1, 2, 3] as const;

const asLine = (line: HomemadeLine): Line => ({ ...line, how: null, optional: false, item_id: null, note: null });

/** "200 g", and where the household weighs in ounces "200 g (7.1 oz)": an ounce alone would be taken for the bar's. */
export function homemadeAmount(line: HomemadeLine, measure: Measure, weights: Weight, times = 1): string {
  const text = amountText(shown(line, measure, times));
  if (line.unit !== "g" || weights !== "oz") return text;
  return `${text} (${amountText({ amount: Math.round(fromGrams(line.amount * times, "oz") * 10) / 10, unit: "oz" })})`;
}

export const homemadeName = (line: HomemadeLine, catalog: Catalog, times = 1): string => lineName(asLine(line), catalog, line.amount * times);

/** The steps as text: the household's own as they were written, the built-in ones in the user's language. */
export function homemadeSteps({ lines, steps }: Homemade, catalog: Catalog, times = 1): string[] {
  return steps.map((step) => {
    if (typeof step === "string") return step;
    const names = (step.with ?? []).map((id) => {
      const line = lines.find((one) => one.ingredient_id === id);
      return catalog.inline(id, line && homemadeName(line, catalog, times));
    });
    return t(`homemade.do_${step.do}` as Key, { list: listOf(names), count: step.count ?? 0 });
  });
}
