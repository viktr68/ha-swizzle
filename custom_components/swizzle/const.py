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
# version; 8: menus, evenings, the guest page, and what is kept off the guest menu
STORAGE_MINOR_VERSION: Final = 8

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
    "menus",
    "evenings",
    "wants",  # the Want to make list
    "photos",
    "bottles",  # what a bottle of a brand and size weighs, for the next one
)
# Kept for the server's own use: the panel gets none of it.
UNSENT: Final = ("photos", "bottles")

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

# Something on the Want to make list can be made now (SPEC §7c, §8).
EVENT_WANT_READY: Final = f"{DOMAIN}_want_ready"

# A drink was made, or something served as it is (SPEC §4, §8).
EVENT_POUR_LOGGED: Final = f"{DOMAIN}_pour_logged"
