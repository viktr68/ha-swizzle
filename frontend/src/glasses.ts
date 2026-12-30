// The shapes of the glasses (SPEC §4b): Swizzle's own drawings, all to one scale. Every number is in
// millimetres, so a shot glass is as small beside a pint as it is on the shelf. Only the right half is
// written down; the left is its mirror. No drawing here: that is glass-view.ts.

/** A point on the outside of the glass: how far from the middle, how far from the table. */
export type Point = readonly [r: number, y: number];

export interface Shape {
  /** From the rim down to where the bowl ends: on the table, or on a stem when `foot` is given. */
  bowl: Point[];
  /** Curved through the points; straight between them without it. */
  round?: boolean;
  /** How wide the foot is, for a glass on a stem. */
  foot?: number;
  /** A handle: where it leaves the glass, where it comes back, and how far out it goes. */
  handle?: readonly [top: number, bottom: number, out: number];
  /** How high the drink stands. */
  level: number;
  /** A line around the glass, at these heights. */
  bands?: number[];
}

/** What every glass is drawn within: the tallest and the widest fit. */
export const BOX = { half: 75, height: 245 };

export const SHAPES: Record<string, Shape> = {
  // Mixed drinks and spirits
  rocks: { bowl: [[40, 85], [36, 0]], level: 52 },
  double_rocks: { bowl: [[46, 98], [41, 0]], level: 62 },
  highball: { bowl: [[34, 142], [31, 0]], level: 116 },
  collins: { bowl: [[30, 165], [29, 0]], level: 138 },
  coupe: { bowl: [[49, 142], [47, 124], [34, 106], [15, 98], [3, 94]], round: true, foot: 36, level: 128 },
  nick_nora: { bowl: [[31, 150], [34, 128], [31, 106], [17, 90], [3, 84]], round: true, foot: 33, level: 132 },
  cocktail: { bowl: [[56, 165], [3, 106]], foot: 38, level: 152 },
  shot: { bowl: [[24, 62], [18, 0]], level: 48 },
  julep_cup: { bowl: [[42, 105], [33, 0]], level: 92, bands: [99, 6] },
  copper_mug: { bowl: [[41, 98], [44, 60], [42, 12], [36, 0]], round: true, handle: [82, 22, 28], level: 84 },
  hurricane: { bowl: [[38, 205], [32, 172], [27, 140], [35, 96], [30, 52], [9, 30], [5, 20]], round: true, foot: 34, level: 176 },
  tiki_mug: { bowl: [[36, 160], [38, 120], [35, 80], [38, 40], [35, 0]], round: true, level: 145, bands: [122, 82, 40] },
  punch_cup: { bowl: [[42, 68], [42, 40], [32, 12], [22, 0]], round: true, handle: [56, 20, 22], level: 52 },
  heatproof: { bowl: [[38, 150], [38, 100], [32, 62], [14, 42], [6, 34]], round: true, foot: 33, handle: [126, 66, 26], level: 128 },
  coffee_mug: { bowl: [[41, 96], [40, 0]], handle: [80, 20, 28], level: 80 },
  snifter: { bowl: [[29, 135], [41, 104], [50, 70], [38, 40], [14, 26], [4, 22]], round: true, foot: 34, level: 66 },
  whisky_nosing: { bowl: [[22, 118], [24, 92], [33, 56], [28, 32], [12, 20], [9, 14]], round: true, foot: 24, level: 50 },
  // Beer
  pint: { bowl: [[44, 150], [31, 0]], level: 134 },
  pilsner: { bowl: [[36, 215], [31, 150], [24, 80], [14, 26], [10, 14]], round: true, foot: 32, level: 188 },
  lager: { bowl: [[35, 170], [31, 60], [29, 0]], round: true, level: 150 },
  mug: { bowl: [[44, 145], [46, 0]], handle: [120, 30, 28], level: 122, bands: [16] },
  wheat_beer: { bowl: [[38, 238], [41, 200], [35, 130], [27, 62], [29, 20], [33, 0]], round: true, level: 206 },
  tulip: { bowl: [[41, 175], [35, 152], [44, 110], [36, 74], [13, 56], [4, 50]], round: true, foot: 36, level: 142 },
  goblet: { bowl: [[50, 175], [54, 140], [46, 100], [22, 76], [6, 68]], round: true, foot: 39, level: 156 },
  stange: { bowl: [[25, 172], [24, 0]], level: 152 },
  ipa: { bowl: [[31, 192], [41, 150], [36, 108], [24, 78], [26, 60], [23, 44], [25, 26], [28, 0]], round: true, level: 158, bands: [60, 26] },
  // Wine
  all_purpose: { bowl: [[33, 212], [42, 168], [39, 132], [20, 106], [3, 98]], round: true, foot: 36, level: 146 },
  large_red: { bowl: [[35, 238], [47, 180], [45, 140], [24, 110], [3, 100]], round: true, foot: 40, level: 150 },
  wide_red: { bowl: [[36, 228], [50, 186], [57, 152], [38, 114], [3, 98]], round: true, foot: 41, level: 142 },
  small_white: { bowl: [[29, 200], [36, 160], [32, 126], [16, 106], [3, 98]], round: true, foot: 33, level: 142 },
  wide_white: { bowl: [[41, 202], [49, 164], [45, 130], [24, 106], [3, 98]], round: true, foot: 38, level: 142 },
  flute: { bowl: [[25, 232], [28, 180], [23, 128], [10, 100], [3, 92]], round: true, foot: 32, level: 208 },
  sparkling_tulip: { bowl: [[24, 238], [35, 190], [30, 140], [12, 106], [3, 96]], round: true, foot: 34, level: 194 },
  dessert_wine: { bowl: [[25, 165], [32, 134], [28, 106], [13, 90], [3, 84]], round: true, foot: 30, level: 122 },
  port: { bowl: [[22, 155], [30, 122], [27, 98], [13, 82], [3, 76]], round: true, foot: 29, level: 112 },
  sherry: { bowl: [[18, 162], [26, 118], [23, 94], [11, 78], [3, 72]], round: true, foot: 27, level: 114 },
};

const n = (value: number) => Math.round(value * 10) / 10;
const STEPS = 10;

/**
 * The bowl's outline as points close enough to look like the curve: a cubic through those given, with
 * the slope at each weighed by how far off its neighbours are, so uneven spacing makes no kinks.
 */
export function outline({ bowl, round }: Shape): Point[] {
  if (!round) return [...bowl];
  const gaps = bowl.slice(1).map(([r, y], i) => Math.hypot(r - bowl[i][0], y - bowl[i][1]));
  const slopes = gaps.map((gap, i) => [0, 1].map((k) => (bowl[i + 1][k] - bowl[i][k]) / gap));
  const slopeAt = bowl.map((_, i) => {
    const [before, after] = [slopes[i - 1], slopes[i]];
    if (!before || !after) return before ?? after;
    return [0, 1].map((k) => (before[k] * gaps[i] + after[k] * gaps[i - 1]) / (gaps[i - 1] + gaps[i]));
  });
  const out: Point[] = [bowl[0]];
  gaps.forEach((gap, i) => {
    for (let step = 1; step <= STEPS; step++) {
      const s = step / STEPS;
      const at = (k: 0 | 1) =>
        (2 * s ** 3 - 3 * s ** 2 + 1) * bowl[i][k] + (s ** 3 - 2 * s ** 2 + s) * gap * slopeAt[i][k] + (3 * s ** 2 - 2 * s ** 3) * bowl[i + 1][k] + (s ** 3 - s ** 2) * gap * slopeAt[i + 1][k];
      out.push([Math.max(0, at(0)), at(1)]);
    }
  });
  return out;
}

/** The part of an outline below a height, starting exactly at it. */
export function below(points: Point[], level: number): Point[] {
  const first = points.findIndex(([, y]) => y <= level);
  if (first <= 0) return points;
  const [[r1, y1], [r2, y2]] = [points[first - 1], points[first]];
  return [[r1 + ((r2 - r1) * (y1 - level)) / (y1 - y2 || 1), level], ...points.slice(first)];
}

/** Down the right side and up the left. SVG counts from the top, so heights are turned over. */
const both = (points: Point[]): string =>
  [...points, ...points.slice().reverse().map(([r, y]): Point => [-r, y])].map(([r, y], i) => `${i ? "L" : "M"}${n(r)} ${n(BOX.height - y)}`).join("");

/** The paths to draw: the drink, and the lines of the glass. */
export function paths(shape: Shape): { drink: string; glass: string } {
  const side = outline(shape);
  const y = (height: number) => n(BOX.height - height);
  const [rim] = side[0];
  const end = side[side.length - 1];
  let glass = `${both(side)}M${-rim} ${y(side[0][1])}H${rim}`;
  if (shape.foot) glass += `M0 ${y(end[1])}V${y(5)}M${-shape.foot} ${y(1)}Q0 ${y(8)} ${shape.foot} ${y(1)}Z`;
  if (shape.handle) {
    const [top, bottom, out] = shape.handle;
    const at = (height: number) => n(below(side, height)[0][0]);
    glass += `M${at(top)} ${y(top)}C${at(top) + out * 1.3} ${y(top)} ${at(bottom) + out * 1.3} ${y(bottom)} ${at(bottom)} ${y(bottom)}`;
  }
  for (const band of shape.bands ?? []) {
    const r = n(below(side, band)[0][0]);
    glass += `M${-r} ${y(band)}H${r}`;
  }
  return { drink: `${both(below(side, shape.level))}Z`, glass };
}
