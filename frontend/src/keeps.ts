// How many days an ingredient keeps (SPEC §6b): part of an item's form, and of the form for one of the
// user's own ingredients. It is said of the ingredient, so it holds for every bottle of it.

import { html, nothing } from "lit";
import { colon, t } from "./i18n/index.ts";
import type { Catalog } from "./model";

const daysText = (days: number | null): string => (days ? t("fresh.days", { count: days }) : t("fresh.itKeeps"));

const DAYS = "days";

/** Fields named `keeps` and `keeps_days`, folded away: few need to look. `homemade`: for a bottle of what was made at
 *  home (SPEC §6d). When the household's own recipe says how long that keeps, this is said there and not here. */
export function keepsFields(catalog: Catalog, id: string, homemade = false) {
  const days = homemade ? catalog.get(id)?.homemade?.fresh_days : undefined;
  if (days != null && catalog.ownHomemade(id)) return nothing;
  const said = catalog.saidKeeps(id);
  const now = homemade ? catalog.homemadeKeeps(id) : catalog.keeps(id);
  const usual = days != null ? days || null : catalog.usuallyKeeps(id);
  const pick = (ev: Event) => {
    const select = ev.target as HTMLSelectElement;
    const days = select.closest("details")!.querySelector<HTMLElement>(".days")!;
    days.hidden = select.value !== DAYS;
    const input = days.querySelector("input")!;
    input.disabled = days.hidden;
    if (!days.hidden) input.focus();
  };
  return html`<details class="keeps">
    <summary>${t("fresh.keeps")}${colon()} ${daysText(now)}</summary>
    <div class="pair">
      <label>${t("fresh.keepsFor", { name: catalog.name(id) })}
        <select name="keeps" @change=${pick}>
          <option value="" ?selected=${said === undefined}>${t("fresh.usual", { days: daysText(usual) })}</option>
          <option value="0" ?selected=${said === 0}>${t("fresh.itKeeps")}</option>
          <option value=${DAYS} ?selected=${!!said}>${t("fresh.ownDays")}</option>
        </select>
      </label>
      <label class="days" ?hidden=${!said}>${t("fresh.howMany")}
        <input type="number" inputmode="numeric" name="keeps_days" min="1" max="3650" required ?disabled=${!said} .defaultValue=${String(said || usual || 30)} />
      </label>
    </div>
    <p class="hint">${t("fresh.hint")}</p>
  </details>`;
}

/** What to save from them; undefined: it is as it was. */
export function keepsFrom(form: FormData, catalog: Catalog, id: string): number | null | undefined {
  if (!form.has("keeps")) return undefined;
  const picked = String(form.get("keeps"));
  const wanted = picked === DAYS ? Number(form.get("keeps_days")) : picked === "" ? null : 0;
  return wanted === (catalog.saidKeeps(id) ?? null) ? undefined : wanted;
}
