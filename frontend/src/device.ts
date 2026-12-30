// What is remembered on this device. Without storage (a private window) it is forgotten, and nothing breaks.

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not remembered */
  }
};

const BAR = "swizzle-bar";
const GROUP = "swizzle-bar-group";
const CLOSED = "swizzle-tonight-closed";

/** The bar looked at, the same for the Bar tab, Tonight and the drinks: a bar's id, or "all". */
export const rememberedBar = (): string | null => read(BAR);
export const rememberBar = (choice: string): void => write(BAR, choice);

export const rememberedGroup = (): "kind" | "place" => (read(GROUP) === "place" ? "place" : "kind");
export const rememberGroup = (by: "kind" | "place"): void => write(GROUP, by);

/** The groups in Tonight that are folded away. */
export const rememberedClosed = (): Set<string> => new Set((read(CLOSED) ?? "").split(",").filter(Boolean));
export const rememberClosed = (groups: Set<string>): void => write(CLOSED, [...groups].join(","));

/** How labels were made last (SPEC §7c). */
export interface LabelChoices {
  opens: "app" | "web";
  /** The web address, when that is what the code opens. "" for the one open now. */
  base: string;
  size: "small" | "medium" | "large";
}
const LABELS = "swizzle-labels";
export function rememberedLabels(): LabelChoices {
  const usual: LabelChoices = { opens: "app", base: "", size: "medium" };
  try {
    const kept = JSON.parse(read(LABELS) ?? "{}") as Partial<LabelChoices>;
    return {
      opens: kept.opens === "web" ? "web" : usual.opens,
      base: typeof kept.base === "string" ? kept.base : usual.base,
      size: kept.size === "small" || kept.size === "large" ? kept.size : usual.size,
    };
  } catch {
    return usual;
  }
}
export const rememberLabels = (choices: LabelChoices): void => write(LABELS, JSON.stringify(choices));
