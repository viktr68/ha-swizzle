"""The integration's translation files: every language has what English has."""

from __future__ import annotations

import json
from pathlib import Path
import re
from typing import Any

import pytest

TRANSLATIONS = Path(__file__).parents[1] / "custom_components/swizzle/translations"
LANGUAGES = sorted(path.stem for path in TRANSLATIONS.glob("*.json") if path.stem != "en")
# The same word in both languages.
SAME = {"sv": {"Drink", "Version", "Bar", "Status"}}
PLACEHOLDER = re.compile(r"\{(\w+)\}")


def _flat(tree: dict[str, Any], prefix: str = "") -> dict[str, str]:
    out: dict[str, str] = {}
    for key, value in tree.items():
        if isinstance(value, dict):
            out |= _flat(value, f"{prefix}{key}.")
        else:
            out[f"{prefix}{key}"] = value
    return out


def _load(lang: str) -> dict[str, str]:
    return _flat(json.loads((TRANSLATIONS / f"{lang}.json").read_text(encoding="utf-8")))


def test_languages() -> None:
    assert LANGUAGES == ["sv"]


@pytest.mark.parametrize("lang", LANGUAGES)
def test_same_keys_and_placeholders(lang: str) -> None:
    en, other = _load("en"), _load(lang)
    assert set(other) == set(en)
    for key, text in en.items():
        assert set(PLACEHOLDER.findall(text)) == set(PLACEHOLDER.findall(other[key])), key
        assert other[key] != text or text in SAME[lang], f"{key} is left in English"
