"""Errors Swizzle sends as keys, so the panel shows them in the user's language.

The texts are where Home Assistant keeps them: `translations/<lang>.json` ->
`exceptions.<key>.message`. The panel's build copies them from the same files
(frontend/scripts/backend-texts.mjs), so there is one copy of each.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .const import DOMAIN

# Read once, when the module is imported (in HA's import executor), so nothing
# reads files in the event loop.
_ENGLISH: dict[str, dict[str, str]] = json.loads(
    (Path(__file__).parent / "translations" / "en.json").read_text(encoding="utf-8")
)["exceptions"]


class SwizzleError(Exception):
    """A change Swizzle refuses, by the key of its text and what its {placeholders} are."""

    def __init__(self, key: str, **placeholders: str) -> None:
        super().__init__(_ENGLISH[key]["message"].format(**placeholders))
        self.key = key
        self.placeholders = placeholders


def error_body(key: str) -> dict[str, str]:
    """The same for an answer over HTTP."""
    return {"message": _ENGLISH[key]["message"], "translation_key": key}


def send_error(connection: Any, msg_id: int, code: str, key: str, **placeholders: str) -> None:
    """A websocket error the panel translates: English message, plus its key."""
    connection.send_error(
        msg_id,
        code,
        _ENGLISH[key]["message"].format(**placeholders),
        translation_key=key,
        translation_domain=DOMAIN,
        translation_placeholders=placeholders,
    )
