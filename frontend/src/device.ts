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
