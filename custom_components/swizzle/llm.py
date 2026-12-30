"""Swizzle's intents as tools for the household's own LLM agent, if they have one (SPEC §8b).

Home Assistant's llm integration loads this file, and nothing else does. A tool's name has to begin
with `swizzle__`. Swizzle calls no AI itself: the agent calls these.
"""

from __future__ import annotations

from homeassistant.components.llm import LLMTools
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import intent
from homeassistant.helpers.llm import LLM_API_ASSIST, IntentTool, LLMContext, ToolAnnotations

from .const import DOMAIN
from .intent import INTENT_CAN_MAKE, INTENT_HAVE, INTENT_HOW, INTENT_MADE, INTENT_OUT

_READ = ToolAnnotations(read_only=True, destructive=False, idempotent=True, open_world=False)
# Out is out, however many times it is said.
_OUT = ToolAnnotations(read_only=False, destructive=False, idempotent=True, open_world=False)
# Each call is one more drink in the log.
_MADE = ToolAnnotations(read_only=False, destructive=False, idempotent=False, open_world=False)

TOOLS = {
    INTENT_CAN_MAKE: ("What can be made", _READ),
    INTENT_HOW: ("How to make a drink", _READ),
    INTENT_HAVE: ("What is in the bar", _READ),
    INTENT_OUT: ("Mark something as out", _OUT),
    INTENT_MADE: ("Log a drink", _MADE),
}

PROMPT = (
    "The swizzle__ tools answer questions about the user's home bar and drinks. Pass names as the user said "
    f"them. Call {DOMAIN}__{INTENT_OUT} only when the user says something has run out, and {DOMAIN}__{INTENT_MADE} "
    "only when they say they made a drink, once for each. If a tool answers with choices, ask the user; never "
    "pick one."
)


@callback
def async_get_tools(hass: HomeAssistant, llm_context: LLMContext, api_id: str) -> LLMTools | None:
    """Offer the intents to the Assist API while Swizzle is set up."""
    if api_id != LLM_API_ASSIST or not hass.config_entries.async_loaded_entries(DOMAIN):
        return None
    handlers = {one.intent_type: one for one in intent.async_get(hass)}
    tools = [
        IntentTool(f"{DOMAIN}__{name}", handlers[name], title=title, integration=DOMAIN, annotations=annotations)
        for name, (title, annotations) in TOOLS.items()
        if name in handlers
    ]
    return LLMTools(tools=tools, prompt=PROMPT) if tools else None
