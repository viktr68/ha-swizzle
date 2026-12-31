// Which phones are told of orders (SPEC §8d).

/** What is picked once one of them is ticked or not. Phones that are gone from Home Assistant go from it too. */
export function pickPhone(picked: string[], there: string[], id: string, on: boolean): string[] {
  const others = picked.filter((one) => one !== id && there.includes(one));
  return on ? [...others, id] : others;
}
