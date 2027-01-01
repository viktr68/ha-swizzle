import { css } from "lit";

// Everything follows the user's HA theme through its CSS variables.
export const shared = css`
  :host {
    display: block;
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif));
  }
  .card {
    background: var(--ha-card-background, var(--card-background-color));
    border-radius: var(--ha-card-border-radius, 12px);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color));
    box-shadow: var(--ha-card-box-shadow, none);
    padding: 16px;
    margin-bottom: 12px;
  }
  h2 {
    font-size: 20px;
    font-weight: 500;
    margin: 0 0 4px;
  }
  .muted {
    color: var(--secondary-text-color);
    font-size: 14px;
  }
  .error-box {
    background: rgba(219, 68, 55, 0.12);
    color: var(--error-color, #db4437);
    border-radius: 8px;
    padding: 10px 12px;
    margin: 8px 0;
  }
  button,
  .button {
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-sizing: border-box;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid var(--divider-color);
    border-radius: 20px;
    background: none;
    color: var(--primary-color);
    text-decoration: none;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button.primary,
  .button.primary {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: var(--text-primary-color);
  }
  button.danger {
    color: var(--error-color, #db4437);
  }
  button:focus-visible,
  a:focus-visible,
  summary:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .choices button {
    min-height: 36px;
    color: var(--primary-text-color);
  }
  .choices button[aria-pressed="true"] {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: var(--text-primary-color);
  }
  label,
  .field {
    display: block;
    font-size: 14px;
    color: var(--secondary-text-color);
    margin: 0 0 14px;
  }
  input:not([type="checkbox"]),
  select,
  textarea {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    margin-top: 4px;
    padding: 8px 12px;
    font: inherit;
    font-size: 16px; /* smaller, and iPhones zoom in on a tap */
    color: var(--primary-text-color);
    background: var(--input-fill-color, var(--secondary-background-color));
    border: 1px solid var(--divider-color);
    border-radius: 8px;
  }
  input:focus,
  select:focus,
  textarea:focus {
    outline: 2px solid var(--primary-color);
    outline-offset: -1px;
  }
  .pill {
    display: inline-block;
    margin: 4px 0;
    padding: 6px 14px;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;
    color: var(--primary-color);
    border: 1px solid var(--divider-color);
    border-radius: 18px;
  }
  .check {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--primary-text-color);
  }
  .check input {
    flex: none;
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--primary-color);
  }
  .hint {
    display: block;
    font-size: 13px;
    color: var(--secondary-text-color);
  }
  .keeps {
    margin: 0 0 14px;
  }
  .keeps summary {
    min-height: 32px;
    line-height: 32px;
    font-size: 14px;
    color: var(--secondary-text-color);
    cursor: pointer;
  }
  .keeps .pair {
    margin-top: 4px;
  }
  .keeps .hint {
    margin: 0;
  }
  [hidden] {
    display: none !important;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    column-gap: 12px;
  }
`;

/** A recipe on a drink's page and on the Make screen. */
export const recipeStyles = css`
  h2,
  h3 {
    overflow-wrap: anywhere;
  }
  h3 {
    font-size: 17px;
    font-weight: 500;
    margin: 0 0 4px;
  }
  h4 {
    font-size: 14px;
    font-weight: 500;
    color: var(--secondary-text-color);
    margin: 12px 0 0;
  }
  .about {
    font-size: 14px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .lines {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
  }
  .lines li {
    display: flex;
    gap: 12px;
    padding: 4px 0;
  }
  .lines .amount {
    flex: 0 0 84px;
    font-weight: 500;
  }
  .lines .what {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  /* The amount and the name stand beside the middle of the picture, with what is missing after the name and the rest below it. */
  .lines .pictured {
    align-items: flex-start;
  }
  .lines .pictured .amount,
  .lines .pictured .what {
    padding-top: calc((var(--side, 36px) - 1lh) / 2);
  }
  .lines .atbar {
    display: block;
    font-size: 14px;
    color: var(--secondary-text-color);
  }
  .lines .atbar a {
    color: inherit;
    text-underline-offset: 3px;
  }
  .lines .what .pill {
    display: block;
    width: fit-content;
  }
  .lines .atbar.missing,
  .lines .atbar.not_enough {
    display: inline-block;
    color: var(--error-color, #db4437);
  }
  .steps {
    margin: 0;
    padding-inline-start: 24px;
  }
  .steps li {
    padding: 3px 0;
  }
  .needs h4 {
    margin-top: 4px;
  }
  .needs ul {
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 6px 0 12px;
    padding: 0;
  }
  .needs li {
    padding: 2px 10px;
    border: 1px solid var(--divider-color);
    border-radius: 999px;
    font-size: 14px;
  }
  .glassblock {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    max-width: 120px;
    text-align: center;
    font-size: 15px;
  }
`;
