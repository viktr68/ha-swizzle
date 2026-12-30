"""Assist intents (SPEC §8b).

Home Assistant's intent integration sets this up when it loads, which it does with `conversation`.
Swizzle doesn't depend on it: without Assist these intents aren't there, and nothing else changes.
LLM agents get them as tools through llm.py.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable
import inspect
from typing import Any

import voluptuous as vol

from homeassistant.auth.models import User
from homeassistant.core import HomeAssistant
from homeassistant.helpers import intent

from . import access, assist, spoken
from .const import DOMAIN
from .messages import SwizzleError
from .storage import SwizzleData

INTENT_CAN_MAKE = "SwizzleWhatCanIMake"
INTENT_HOW = "SwizzleHowToMake"
INTENT_HAVE = "SwizzleDoWeHave"
INTENT_OUT = "SwizzleOutOf"
INTENT_MADE = "SwizzleMade"

_BAR = "A bar's name as the user said it, only when they named one. Leave it out otherwise."
_THING = "An ingredient, a drink bought ready to serve, or a bottle's label, as the user said it, e.g. 'limes', 'beer' or 'Campari'."
_DRINK = "A drink's name as the user said it, e.g. 'Negroni'."

type Values = dict[str, str]
type Answer = Callable[[SwizzleData, spoken.Texts, Values, User | None, intent.Intent], assist.Reply | Awaitable[assist.Reply]]


async def async_setup_intents(hass: HomeAssistant) -> None:
    """Register Swizzle's intents."""
    await spoken.async_load(hass)
    for handler in HANDLERS:
        intent.async_register(hass, handler)


def _slot(name: str, description: str, required: bool = False) -> dict[Any, Any]:
    key = vol.Required if required else vol.Optional
    return {key(name, description=description): intent.non_empty_string}


class SwizzleIntentHandler(intent.IntentHandler):
    """Find the store, get one answer, say it."""

    def __init__(self, intent_type: str, description: str, slots: dict[Any, Any], answer: Answer) -> None:
        self.intent_type = intent_type
        self.description = description
        self._slots = slots
        self._answer = answer

    @property
    def slot_schema(self) -> dict | None:
        return self._slots

    async def async_handle(self, intent_obj: intent.Intent) -> intent.IntentResponse:
        hass = intent_obj.hass
        slots = self.async_validate_slots(intent_obj.slots)
        values = {
            key: str(slot["value"]).strip()
            for key, slot in slots.items()
            if isinstance(slot, dict) and str(slot.get("value") or "").strip()
        }
        t = spoken.texts(hass, intent_obj.language)
        response = intent_obj.create_response()
        if not (entries := hass.config_entries.async_loaded_entries(DOMAIN)):
            response.async_set_error(intent.IntentResponseErrorCode.FAILED_TO_HANDLE, t("not_loaded"))
            return response
        user = await access.async_user(hass, intent_obj.context)
        try:
            reply = self._answer(entries[0].runtime_data.store, t, values, user, intent_obj)
            if inspect.isawaitable(reply):
                reply = await reply
        except assist.Ask as ask:
            reply = assist.Reply(ask.speech)
        except SwizzleError as err:
            reply = assist.Reply(t("refused", why=t.error(err)))
        # What was refused or asked about changed nothing: that is an answer, not something done.
        response.response_type = (
            intent.IntentResponseType.ACTION_DONE if reply.changed else intent.IntentResponseType.QUERY_ANSWER
        )
        response.async_set_speech(reply.speech)
        return response


HANDLERS = [
    SwizzleIntentHandler(
        INTENT_CAN_MAKE,
        "Tells which cocktails and other mixed drinks can be made right now from what is in the user's home bar, "
        "optionally only those with one ingredient ('what can I make with gin') or at one of the bars.",
        _slot("ingredient", _THING) | _slot("bar", _BAR),
        lambda store, t, v, user, i: assist.what_can_i_make(store, t, v.get("ingredient"), v.get("bar")),
    ),
    SwizzleIntentHandler(
        INTENT_HOW,
        "Reads the household's own recipe for a drink: amounts, method, glass and garnish.",
        _slot("drink", _DRINK, required=True),
        lambda store, t, v, user, i: assist.how_to_make(store, t, v["drink"]),
    ),
    SwizzleIntentHandler(
        INTENT_HAVE,
        "Tells whether something is in the user's home bar, and what there is of a kind: "
        "'do we have Campari', 'what beer do we have'.",
        _slot("thing", _THING, required=True) | _slot("bar", _BAR),
        lambda store, t, v, user, i: assist.do_we_have(store, t, v["thing"], v.get("bar")),
    ),
    SwizzleIntentHandler(
        INTENT_OUT,
        "Marks something in the user's home bar as used up, and puts it on their shopping list when they have "
        "set one. It never guesses: if the name fits several things or several bars it changes nothing and "
        "answers with the choices; then ask the user, and call it again with their answer.",
        _slot("thing", _THING, required=True) | _slot("bar", _BAR),
        lambda store, t, v, user, i: assist.out_of(store, t, v["thing"], v.get("bar"), user, i.context),
    ),
    SwizzleIntentHandler(
        INTENT_MADE,
        "Logs that a drink was made, by the household's own recipe. It never guesses: if it could have been at "
        "several bars it logs nothing and answers with the choices; then ask the user, and call it again.",
        _slot("drink", _DRINK, required=True) | _slot("bar", _BAR),
        lambda store, t, v, user, i: assist.made(store, t, v["drink"], v.get("bar"), user),
    ),
]
