"""How cold something is best served, whether where it stands suits it, and when it freezes (SPEC §6c, §7d).

The same sums as frontend/src/serving.ts. A test on each side holds them together: tests/fixtures/serving.json
is what both must give. Everything is in °C, and nothing here knows of Home Assistant: the sensors are read in
thermometers.py.
"""

from __future__ import annotations

from itertools import pairwise

from . import bars
from .records import Data

RIGHT, BIT_COLD, COLD, BIT_WARM, WARM = "right", "bit_cold", "cold", "bit_warm", "warm"
NEAR = 1  # °C outside the range that is still just right
A_BIT = 5  # °C outside it that is only a little

# Where a mixture of water and alcohol begins to freeze: °C by % (Engineering ToolBox). A straight line between.
FREEZES = ((0, 0), (10, -4), (20, -9), (30, -15), (40, -23), (50, -32), (60, -37), (70, -48), (80, -59))
FREEZER = -18  # °C, for a freezer without a sensor


def best(data: Data, ingredient_id: str) -> tuple[float, float] | None:
    """From and to: what the household said or what is built in, as near in the tree as can be."""
    for one in bars.line_up(data, ingredient_id):
        said = data["ingredient_overrides"].get(one, {}).get("serve_c") or bars.ingredient(data, one).get("serve_c")
        if said:
            return said[0], said[1]
    return None


def suits(within: tuple[float, float], at: float) -> str:
    """What to say of something that stands at a temperature."""
    low, high = within
    if at < low - NEAR:
        return BIT_COLD if at >= low - A_BIT else COLD
    if at > high + NEAR:
        return BIT_WARM if at <= high + A_BIT else WARM
    return RIGHT


def too_warm(within: tuple[float, float], at: float) -> bool:
    return suits(within, at) in (BIT_WARM, WARM)


def freezes_at(abv: float) -> float:
    """Where it begins to freeze. Sugar lowers it a little, and isn't counted."""
    for (weak, first), (strong, last) in pairwise(FREEZES):
        if abv <= strong:
            return first + (abv - weak) / (strong - weak) * (last - first)
    return FREEZES[-1][1]
