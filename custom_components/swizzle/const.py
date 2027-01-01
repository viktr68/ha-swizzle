"""Constants for Swizzle."""

from __future__ import annotations

from typing import Final

DOMAIN: Final = "swizzle"
NAME: Final = "Swizzle"

# Storage: one JSON file at .storage/swizzle.data (SPEC §3).
STORAGE_KEY: Final = "swizzle.data"
STORAGE_VERSION: Final = 1
# 2: bars; 3: glasses, and what is changed on built-ins; 4: wants; 5: a drink's occasions;
# 6: the log, amounts and photos; 7: how long things keep, swaps, flavoured ingredients, and photos of a
# version; 8: menus, evenings, the guest page, and what is kept off the guest menu; 9: blind tests, and what
# guests may do on the guest page; 10: what Home Assistant's tags are on; 11: a guest page for each bar, and
# the bar of a menu and of a blind test; 12: photos of the user's own ingredients;
# 13: collections; 14: batches; 15: evenings that are prepared, and what an evening serves beside its menu;
# 16: a sensor on a place, and how cold an ingredient is served; 17: what Swizzle put on the to-do list;
# 18: favourites by version; 19: where a drink is from; 20: what is kept out of drinks, and how something is
# served as it is; 21: how things are made at home, and which were
STORAGE_MINOR_VERSION: Final = 21

# Record collections kept in the store (SPEC §4). Each is a dict keyed by UUID.
# Only what the user wrote: built-in ingredients and recipes ship as files (SPEC §3).
COLLECTIONS: Final = (
    "bars",
    "ingredients",
    "ingredient_overrides",  # what the user changed on a built-in one, by its id
    "items",
    "drinks",
    "drink_overrides",
    "versions",
    "version_overrides",  # the photos of a built-in one, by its id
    "pours",
    "batches",  # drinks mixed ahead by the bottle
    "menus",
    "collections",  # the household's own groups of drinks
    "evenings",
    "plans",  # evenings that are prepared
    "blind_tests",
    "wants",  # the Want to make list
    "photos",
    "bottles",  # what a bottle of a brand and size weighs, for the next one
)
# What the panel doesn't get as it is kept: photos and bottles are for the server's own use, and what the
# numbers of a blind test are is only told once it is revealed (blinds.py).
UNSENT: Final = ("photos", "bottles", "blind_tests")

# Sidebar panel (SPEC §3, §7).
PANEL_URL_PATH: Final = "swizzle"
PANEL_TITLE: Final = "Swizzle"
PANEL_ICON: Final = "mdi:glass-cocktail"
PANEL_COMPONENT: Final = "swizzle-panel"
PANEL_STATIC_URL: Final = "/swizzle_static"
PANEL_FILENAME: Final = "swizzle-panel.js"
# The dashboard cards (SPEC §7a), which Home Assistant loads on every page.
CARD_FILENAME: Final = "swizzle-card.js"

# Sent after every change, so every open panel follows along.
SIGNAL_CHANGED: Final = f"{DOMAIN}_changed"

# What guests have asked for changed (SPEC §7b).
SIGNAL_ORDERS: Final = f"{DOMAIN}_orders"

# Wait for the bar to settle before telling: a slip of the thumb and its undo (which the panel offers for 6
# seconds), or a bag of shopping put in one by one, are one change.
SETTLE: Final = 10  # seconds

# Something happened that Swizzle's own triggers tell of (SPEC §8d); one for each kind.
SIGNAL_HAPPENED: Final = f"{DOMAIN}_happened_{{}}"

# What is in the store came from a file (SPEC §11a).
SIGNAL_REPLACED: Final = f"{DOMAIN}_replaced"

# It is warmer or colder where things stand (SPEC §6c).
SIGNAL_TEMPERATURES: Final = f"{DOMAIN}_temperatures"

# Something on the Want to make list can be made now (SPEC §7c, §8).
EVENT_WANT_READY: Final = f"{DOMAIN}_want_ready"

# A drink was made, or something served as it is (SPEC §4, §8).
EVENT_POUR_LOGGED: Final = f"{DOMAIN}_pour_logged"
