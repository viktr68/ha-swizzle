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


def send_error(connection: Any, msg_id: int, code: str, key: str) -> None:
    """A websocket error the panel translates: English message, plus its key."""
    connection.send_error(
        msg_id,
        code,
        _ENGLISH[key]["message"],
        translation_key=key,
        translation_domain=DOMAIN,
        translation_placeholders={},
    )
