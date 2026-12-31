// "How many", with what it is of in front of it: for a menu's guests and for an evening that is prepared.

import { css, html } from "lit";
import { live } from "lit/directives/live.js";

/** `label` is what a screen reader says; `shown` what stands in front. */
export function numberField(label: string, value: number, set: (n: number) => void, { shown, min = 0, max = 200 }: { shown?: unknown; min?: number; max?: number } = {}) {
  return html`<label class="number">
    ${shown === undefined ? "" : html`<span>${shown}</span>`}
    <input type="number" inputmode="numeric" min=${min} max=${max} aria-label=${label} .value=${live(String(value))}
      @change=${(ev: Event) => {
        const input = ev.target as HTMLInputElement;
        // Emptied by mistake is no answer.
        const n = input.value.trim() ? Math.min(max, Math.max(min, Math.round(Number(input.value)) || min)) : value;
        input.value = String(n);
        if (n !== value) set(n);
      }} />
  </label>`;
}

export const numberStyles = css`
  .number {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
    color: var(--primary-text-color);
    font-size: 15px;
  }
  .number span {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .number input:not([type="checkbox"]) {
    flex: none;
    width: 84px;
    margin: 0;
  }
`;
