// A recipe card (SPEC §7c): one version as an image. What could say something about people is on it only when it is
// ticked, each time.

import { css, html, nothing, type PropertyValues } from "lit";
import { define } from "./define";
import { t, type Key } from "./i18n/index.ts";
import { imageStyles, ImageView } from "./image-view";
import { photoUrl } from "./photo";
import { drawRecipe, LOOKS, type CardContent, type Look } from "./recipe-card";
import { amountText, lineName, steps, strengthText, type Version } from "./recipes";
import { isStudio } from "./studio.ts";
import { shared } from "./styles";
import { shown } from "./units";
import type { Hass, Line } from "./api";

/** Kept while the panel is open. */
let lastLook: Look = "light";
const TIMES = [1, 2, 4, 6];
/** Off each time, but for the name of the version: it can be somebody's, and usually isn't. */
const TICKS = { version: true, notes: false, source: false, rating: false };

const pictures = new Map<string, Promise<ImageBitmap | HTMLImageElement>>();
/** A photo by its signed address: from Home Assistant itself, so the canvas can be saved. */
function loadPhoto(hass: Hass, id: string): Promise<ImageBitmap | HTMLImageElement> {
  let photo = pictures.get(id);
  if (!photo) {
    photo = photoUrl(hass, id, false).then(async (url) => {
      const answer = await fetch(url, { credentials: "same-origin" });
      if (!answer.ok) throw new Error(answer.statusText);
      return createImageBitmap(await answer.blob());
    });
    photo.catch(() => pictures.delete(id));
    pictures.set(id, photo);
  }
  return photo;
}

class CardView extends ImageView {
  static properties = { versionId: { attribute: false }, _look: { state: true }, _photo: { state: true }, _times: { state: true }, _ticks: { state: true } };
  versionId = "";
  _look = lastLook;
  _photo = true;
  _times = 1;
  _ticks = { ...TICKS };

  private get version(): Version | undefined {
    return this.app.book.version(this.versionId);
  }

  protected willUpdate(changed: PropertyValues) {
    if (!changed.has("versionId")) return;
    this._photo = true;
    this._times = 1;
    this._ticks = { ...TICKS };
  }

  private get photoId(): string | undefined {
    const { book } = this.app;
    const { version } = this;
    return version && book.cover(book.drink(version.drink_id)!, version);
  }

  /** What is on the card, but for the photo itself. */
  private content(version: Version): CardContent {
    const { book, catalog, data, log } = this.app;
    const units = data.settings.units;
    const drink = book.drink(version.drink_id)!;
    const ticks = this._ticks;
    const row = (line: Line, optional: boolean): [string, string] => {
      const amount = shown(line, units, this._times);
      const about = [line.how ? t(`how.${line.how}` as Key) : "", ticks.notes ? line.note : "", optional && line.optional ? t("recipe.optional") : ""].filter(Boolean).join(", ");
      const name = lineName(line, catalog, amount.amount);
      return [amountText(amount), about ? `${name} (${about})` : name];
    };
    const rated = ticks.rating ? log.rated(data.pours.filter((pour) => pour.version_id === version.id)) : undefined;
    const makes = version.serves * this._times;
    return {
      name: drink.name,
      version: ticks.version && this.named(version) ? version.name : "",
      facts: [t(`method.${version.method}` as Key), t(`ice.${version.ice}` as Key), strengthText(version, book)].filter(Boolean).join(" · "),
      makes: makes > 1 ? t("make.total", { count: makes }) : "",
      lines: version.lines.map((line) => row(line, true)),
      garnish: { title: t("recipe.garnish"), lines: version.garnish.map((line) => row(line, false)) },
      steps: { title: t("recipe.steps"), lines: steps(version, book, units, this._times) },
      notes: { title: t("recipe.notes"), text: ticks.notes ? (version.notes ?? "") : "" },
      source: ticks.source && version.source ? version.source : "",
      rating: rated ? { stars: rated.stars, text: t("log.ratings", { count: rated.count }) } : null,
      glass: version.glass,
      glassName: book.glassName(version.glass, version.glass_text),
      photo: null,
      studio: false,
    };
  }

  /** Whether its name says anything: the only version there is needs none. */
  private named(version: Version): boolean {
    return this.app.book.drink(version.drink_id)!.versions.length > 1;
  }

  protected get what(): string {
    const { version } = this;
    return version ? JSON.stringify([this.content(version), this._photo && this.photoId, this._look]) : "";
  }
  protected async draw(canvas: HTMLCanvasElement) {
    const content = this.content(this.version!);
    const look = this._look;
    const id = this._photo && this.photoId;
    if (id) [content.photo, content.studio] = [await loadPhoto(this.app.hass, id).catch(() => null), isStudio(id)];
    drawRecipe(canvas, content, look);
    return [content.name, content.version].filter(Boolean).join(" ");
  }

  render() {
    const { version } = this;
    if (!version) return html`<div class="card"><p class="muted">${t("drinks.gone")}</p></div>`;
    const { book, data, log } = this.app;
    const drink = book.drink(version.drink_id)!;
    const there: [keyof typeof TICKS, Key, boolean][] = [
      ["version", "print.tickVersion", this.named(version)],
      ["notes", "files.shareNotes", !!version.notes || [...version.lines, ...version.garnish].some((line) => line.note)],
      ["source", "files.shareSource", !!version.source],
      ["rating", "files.shareRating", !!log.rated(data.pours.filter((pour) => pour.version_id === version.id))],
    ];
    const ticks = there.filter(([, , has]) => has);
    const choices = <T,>(label: string, all: readonly T[], chosen: T, name: (one: T) => string, set: (one: T) => void) => html`<div class="field">${label}
      <div class="choices" role="group" aria-label=${label}>${all.map((one) => html`<button aria-pressed=${one === chosen} @click=${() => set(one)}>${name(one)}</button>`)}</div>
    </div>`;
    return html`
      <div class="card">
        <h2>${t("print.card")}</h2>
        ${choices(t("print.look"), LOOKS, this._look, (look) => t(`print.${look}`), (look) => (this._look = lastLook = look))}
        ${this.photoId ? choices(t("print.picture"), [true, false], this._photo, (photo) => t(!photo ? "print.drawn" : isStudio(this.photoId!) ? "print.studio" : "print.photo"), (photo) => (this._photo = photo)) : nothing}
        ${choices(t("make.times"), TIMES, this._times, (times) => `×${times}`, (times) => (this._times = times))}
        ${ticks.length
          ? html`<div class="field">${t("print.also")}</div>
              ${ticks.map(
                ([key, text]) => html`<label class="check"><input type="checkbox" .checked=${this._ticks[key]} @change=${(ev: Event) => (this._ticks = { ...this._ticks, [key]: (ev.target as HTMLInputElement).checked })} /><span>${t(text)}</span></label>`,
              )}`
          : nothing}
        ${this.actions()}
      </div>
      ${this.image(drink.name)}
    `;
  }

  static styles = [
    shared,
    imageStyles,
    css`
      h2 {
        margin-bottom: 12px;
      }
      .choices {
        margin-top: 6px;
      }
      .made {
        max-width: 480px;
      }
    `,
  ];
}
define("swizzle-card-view", CardView);
