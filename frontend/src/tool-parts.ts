// The pictures of the tools and the techniques (SPEC §4e), and the tools as a list. Which pictures there are is written
// in here at build time, so one that isn't made yet is never asked for. What they are of is always written beside them.

import { css, html, nothing } from "lit";
import { HOWTO_OF_TOOL, type Howto } from "./howto.ts";
import { howtoLink } from "./howto-parts";
import { t } from "./i18n/index.ts";
import type { Tool } from "./recipes";

declare const __TOOL_FILES__: Record<string, string>;
declare const __HOWTO_FILES__: Record<string, string>;

const picture = (file: string, version: string, side: number) =>
  html`<img alt="" loading="lazy" src=${new URL(`./${file}.webp?v=${version}`, import.meta.url).href} width=${side} height=${side} />`;

/** A technique, large for its own page or small for a list. */
export const howtoPic = (id: Howto, side: number, small = false) =>
  __HOWTO_FILES__[id] ? picture(`howto/${small ? "small/" : ""}${id}`, __HOWTO_FILES__[id], side) : nothing;

/** Tools with their pictures, `side` in CSS pixels. `on`: the technique whose page it is, which needs no link to itself. */
export const toolList = (tools: readonly Tool[], side: number, on?: Howto) => html`<ul class="tools">
  ${tools.map((one) => {
    const howto = HOWTO_OF_TOOL[one];
    return html`<li>${__TOOL_FILES__[one] ? picture(`tools/${one}`, __TOOL_FILES__[one], side) : nothing}<span>${t(`tool.${one}`)}${howto && howto !== on ? html` ${howtoLink(howto)}` : nothing}</span></li>`;
  })}
</ul>`;

export const toolStyles = css`
  .tools {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr));
    gap: 8px 12px;
    margin: 6px 0 12px;
    padding: 0;
  }
  .tools li {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    font-size: 14px;
    line-height: 1.3;
  }
  .tools span {
    min-width: 0;
    overflow-wrap: break-word;
  }
  .tools img {
    flex: none;
    display: block;
    border-radius: 8px;
  }
`;
