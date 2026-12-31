"""Sets Swizzle up in an empty Home Assistant, makes things happen, and stops. See ../prepare.py."""

from __future__ import annotations

import asyncio
import logging
import traceback

from homeassistant import const
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import Event, HomeAssistant
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

SWITCH = "switch.swizzle_bar_evening"
CONDITIONS = ("evening_is_on", "can_be_made", "in_stock")


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    kept = _Kept()
    logging.getLogger().addHandler(kept)

    async def check(_event: Event) -> None:
        try:
            async with asyncio.timeout(120):
                await _check(hass)
        except Exception:  # noqa: BLE001  # whatever it is, it is what this is for
            kept.said.append(traceback.format_exc())
        for one in kept.said:
            print(one)  # noqa: T201
        print(f"Home Assistant {const.__version__}: {'something went wrong' if kept.said else 'fine'}", flush=True)  # noqa: T201
        hass.async_create_task(hass.async_stop(1 if kept.said else 0))

    async def started(event: Event) -> None:
        hass.async_create_background_task(check(event), "swizzle_check")

    hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, started)
    return True


class _Kept(logging.Handler):
    """What went wrong, in Swizzle or in the automations that use it."""

    def __init__(self) -> None:
        super().__init__(logging.WARNING)
        self.said: list[str] = []

    def emit(self, record: logging.LogRecord) -> None:
        # Home Assistant warns about every custom integration there is.
        if record.name != "homeassistant.loader" and ("swizzle" in (text := record.getMessage()).lower() or "automation" in record.name):
            self.said.append(f"{record.levelname} {record.name}: {text}")


async def _check(hass: HomeAssistant) -> None:
    # Not at the top: only Home Assistant knows where custom integrations are.
    from custom_components.swizzle import bars, happenings, pour_logged, wants  # noqa: PLC0415
    from custom_components.swizzle.const import DOMAIN, SETTLE  # noqa: PLC0415

    ran: list[tuple[str, str]] = []
    hass.bus.async_listen("it_ran", lambda event: ran.append((event.data["name"], event.data["bar"])))

    async def now_ran(*names: str, wait: float = 0) -> None:
        await asyncio.sleep(wait)
        await hass.async_block_till_done()
        found = sorted(name for name, _ in ran)
        assert found == sorted(names), (found, names)
        ran.clear()

    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    if result["type"] == "form":
        result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] == "create_entry", result
    await hass.async_block_till_done()
    store = result["result"].runtime_data.store
    home = next(iter(store.data["bars"]))
    add = lambda one, **more: bars.add_item(store.data, {"bar_id": home, "ingredient_id": one, **more}, None)["id"]  # noqa: E731

    hass.bus.async_fire("ask")
    await now_ran()
    await hass.services.async_call("switch", "turn_on", {"entity_id": SWITCH}, blocking=True)
    await now_ran("evening_started")
    assert hass.states.get(SWITCH).state == "on"

    wants.add(store.data, {"drink_id": "negroni"}, None)
    gin = add("gin")
    for one in ("sweet_vermouth", "campari"):
        add(one)
    add("orange_juice", best_before=dt_util.now().date().isoformat())
    store.async_changed()
    await now_ran("want_ready", "close_to_best_before", wait=SETTLE + 1)
    hass.bus.async_fire("ask")
    await now_ran(*CONDITIONS)
    pour_logged.async_log(store, {"version_id": "negroni.classic", "bar_id": home}, None, None)
    await now_ran("drink_made")
    happenings.order_received(store, store.orders.add(home, "v" * 22, "water", "ingredient_id", "Zebedee"))
    await now_ran("order_received")
    bars.save_item(store.data, {"status": "out"}, gin, None)
    store.async_changed()
    await now_ran("ran_out", wait=SETTLE + 1)
    hass.bus.async_fire("ask")
    await now_ran("evening_is_on")
    await hass.services.async_call("switch", "turn_off", {"entity_id": SWITCH}, blocking=True)
    await now_ran("evening_ended")
