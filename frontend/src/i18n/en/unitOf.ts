// Pieces of something, as one phrase in a sentence: "1 lemon twist".

export default {
  slice: { one: "{n} {name} slice", other: "{n} {name} slices" },
  wedge: { one: "{n} {name} wedge", other: "{n} {name} wedges" },
  twist: { one: "{n} {name} twist", other: "{n} {name} twists" },
  leaf: { one: "{n} {name} leaf", other: "{n} {name} leaves" },
  sprig: { one: "{n} {name} sprig", other: "{n} {name} sprigs" },
  // Any other amount: "2 dashes orange bitters".
  measure: "{amount} {name}",
};
