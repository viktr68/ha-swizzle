// The blind taste test on the guest page (SPEC §7b, §7c): scoring the numbers on a phone, and the reveal, which is
// what the large view is for. Plain elements and no inline `style`, as in guest-entry.ts.

import { html, nothing, type TemplateResult } from "lit/html.js";
import type { Page } from "./guest/frame.ts";
import { refusal } from "./guest-orders.ts";
import type { MenuData } from "./guest-picker.ts";
import { language, t } from "./i18n/index.ts";
import { drawStars, starsAt } from "./star-shape.ts";

type Scores = (number | null)[];

/** The test, as guests are told of it (blinds.py, `for_guests`). */
export interface BlindTest {
  id: string;
  name: string | null;
  count: number;
  scored: number;
  revealed: boolean;
  /** From here on nothing until the reveal. Whose versions they were. */
  drink: string | null;
  numbers: { name: string; average: number | null; scores: number }[];
  /** This phone's own. */
  yours: Scores | null;
}

/** A finger seldom lands on the right star at once. */
const SETTLE_MS = 800;

export const BLIND_CSS = `
.numbers { list-style: none; }
.numbers li { display: flex; flex-wrap: wrap; align-items: center; padding: .6rem 0; }
.numbers li + li { border-top: 1px solid var(--line); }
.no { font: 700 1.3rem/1 system-ui, sans-serif; color: var(--gold); min-width: 2.8rem; }
.numbers .text { flex: 1; min-width: 8rem; margin-right: .8rem; }
.numbers .best { font-weight: 700; }
.about { color: var(--soft); font-size: .95rem; }
.stars { position: relative; display: inline-block; line-height: 0; padding: .4rem 0; cursor: pointer; border-radius: .4rem; }
.stars input { position: absolute; left: 0; top: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
.stars.focused { outline: 3px solid var(--gold); }
.none { min-width: 2.75rem; padding: 0; margin-left: .5rem; border: 0; background: none; color: var(--soft); }
.average { display: flex; align-items: center; }
.average span { font: 700 1.1rem/1 system-ui, sans-serif; margin-left: .5rem; }
.large .box { padding: 1.4rem 1.8rem; margin: 0 2rem 1.5rem 0; }
.large .box h2 { font-size: 1.9rem; }
.large .box .numbers li { font-size: 1.5rem; padding: .8rem 0; }
.large .box .no { font-size: 2.2rem; min-width: 4.5rem; }
.large .box .about { font-size: 1.15rem; }
.large .box .average > svg { width: 12rem; height: 2.4rem; }
.large .box .average span { font-size: 2rem; min-width: 3.2rem; margin-left: 1rem; }
.large .waiting { margin: .8rem 0; }
.large .waiting .no { display: inline-block; font-size: 3.4rem; min-width: 0; margin-right: 2.2rem; }
`;

const said = (stars: number): string => stars.toLocaleString(language(), { maximumFractionDigits: 1 });

/** The highest average there is, for "Liked best"; nothing when nobody scored, or all did the same. */
export function best(numbers: { average: number | null }[]): number | null {
  const all = numbers.map((one) => one.average).filter((one): one is number => one !== null);
  const top = Math.max(...all);
  return all.length > 1 && all.some((one) => one < top) ? top : null;
}

export function blindTest() {
  /** What this phone said, which is ahead of what the server has had. */
  let mine: { id: string; scores: Scores } = { id: "", scores: [] };
  let status = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  const save = async (page: Page) => {
    const { id, scores } = mine;
    const refused = await page.send({ blind: id, scores });
    // Changed again meanwhile: that is on its way too.
    if (mine.id !== id || mine.scores !== scores) return;
    status = refused ? refusal(refused) : t("guestMenu.saved");
    page.draw();
  };

  const set = (at: number, stars: number | null, page: Page) => {
    mine = { id: mine.id, scores: mine.scores.map((one, i) => (i === at ? stars : one)) };
    status = "";
    page.draw();
    clearTimeout(timer);
    timer = setTimeout(() => void save(page), SETTLE_MS);
  };

  const stars = (at: number, page: Page) => {
    const value = mine.scores[at];
    const label = `#${at + 1}`;
    const focused = (ev: Event, on: boolean) => ((ev.target as Element).parentElement!.className = on ? "stars focused" : "stars");
    return html`<li>
      <span class="no">${label}</span>
      <span class="stars" @click=${(ev: MouseEvent) => (ev.target as Element).tagName !== "INPUT" && set(at, starsAt(ev.clientX, ev.currentTarget as Element), page)}>
        <input type="range" min="0" max="5" step="0.5" aria-label=${label} aria-valuetext=${value ? t("guestMenu.stars", { n: said(value) }) : t("guestMenu.notScored")} .value=${String(value ?? 0)}
          @change=${(ev: Event) => set(at, Number((ev.target as HTMLInputElement).value) || null, page)} @focus=${(ev: Event) => focused(ev, true)} @blur=${(ev: Event) => focused(ev, false)} />
        ${drawStars(value ?? 0, 36, "var(--line)", "var(--gold)")}
      </span>
      ${value ? html`<button class="none" aria-label=${`${t("guestMenu.unscore")} ${label}`} @click=${() => set(at, null, page)}>✕</button>` : nothing}
    </li>`;
  };

  const scoring = (test: BlindTest, page: Page) => {
    if (mine.id !== test.id) {
      clearTimeout(timer);
      status = "";
      mine = { id: test.id, scores: test.yours ?? Array.from({ length: test.count }, () => null) };
    }
    return html`<p class="about">${t("guestMenu.blindText")}</p>
      <ul class="numbers">${mine.scores.map((_, at) => stars(at, page))}</ul>
      <p class="said" role="status">${status}</p>`;
  };

  const waiting = (test: BlindTest) => html`<p class="waiting">${Array.from({ length: test.count }, (_, at) => html`<span class="no">#${at + 1}</span>`)}</p>
    <p class="about">${t("guestMenu.blindScan")}</p>`;

  const reveal = (test: BlindTest) => {
    const top = best(test.numbers);
    const yours = (at: number) => (test.yours && test.yours[at] ? t("guestMenu.yourScore", { n: said(test.yours[at]!) }) : "");
    return html`<ul class="numbers">
      ${test.numbers.map(
        (one, at) => html`<li>
          <span class="no">#${at + 1}</span>
          <span class="text"><span class=${top !== null && one.average === top ? "best" : ""}>${one.name}</span>
            <br /><span class="about">${[top !== null && one.average === top ? t("guestMenu.best") : "", one.scores ? t("guestMenu.scores", { count: one.scores }) : t("guestMenu.notScored"), yours(at)].filter(Boolean).join(" · ")}</span></span>
          ${one.average === null ? nothing : html`<span class="average" role="img" aria-label=${t("guestMenu.stars", { n: said(one.average) })}>${drawStars(one.average, 24, "var(--line)", "var(--gold)")}<span aria-hidden="true">${said(one.average)}</span></span>`}
        </li>`,
      )}
    </ul>`;
  };

  return (data: MenuData, page: Page): TemplateResult | typeof nothing => {
    const test = data.blind;
    if (!test) return nothing;
    const title = test.name ?? t("guestMenu.blind");
    return html`<section class="box">
      <h2>${test.drink ? `${title}: ${test.drink}` : title}</h2>
      ${test.revealed ? reveal(test) : page.large ? waiting(test) : scoring(test, page)}
      ${!test.revealed && test.scored ? html`<p class="about">${t("guestMenu.scored", { count: test.scored })}</p>` : nothing}
    </section>`;
  };
}

/** The reveal, and a new test: what everybody in the room should see. */
export const blindNews = (before: MenuData | undefined, now: MenuData): boolean =>
  !!before && !!now.blind && (before.blind?.id !== now.blind.id || before.blind.revealed !== now.blind.revealed);
