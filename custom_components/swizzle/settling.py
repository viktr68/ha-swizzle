"""What becomes of something a guest asked for (SPEC §7b), from the panel or from a phone's notification."""

from __future__ import annotations

from homeassistant.core import callback

from . import bars, orders, pour_logged, records
from .matching import bottle
from .messages import SwizzleError
from .records import Record
from .storage import SwizzleData


@callback
def made(
    store: SwizzleData,
    order_id: str,
    user_id: str | None,
    user_name: str | None,
    *,
    serving: str | None = None,
    batch_id: str | None = None,
) -> Record | None:
    """It was made, or handed over: logged as any other pour, without the guest's name. Tap water isn't
    logged (SPEC §4a). With a `batch_id` it was poured from that bottle (SPEC §7d)."""
    order, pour = store.orders.get(order_id), None
    if order.key != "ingredient_id":
        what = {order.key: order.entry_id}
        if batch_id is not None:
            batch = records.get(store.data["batches"], batch_id)
            # Of what was asked for, and standing where it was asked for.
            if order.key != "version_id" or batch["version_id"] != order.entry_id or batch["bar_id"] not in (order.bar_id, None):
                raise SwizzleError("not_found")
            what = {"batch_id": batch_id}
        values = {**what, "bar_id": order.bar_id, **({"serving": serving} if serving is not None else {})}
        pour = pour_logged.async_log(store, values, user_id, user_name)
        store.async_changed()
    store.orders.settle(order, orders.READY)
    store.async_orders_changed()
    return pour


@callback
def declined(store: SwizzleData, order_id: str) -> None:
    """Not this one. Nothing is logged."""
    store.orders.settle(store.orders.get(order_id), orders.DECLINED)
    store.async_orders_changed()


def as_on_tonight(store: SwizzleData, order_id: str) -> Record:
    """What one tap on Tonight sends along (made, in frontend/src/order-parts.ts): the bottle it stands in when it was
    mixed ahead, and how something is usually served."""
    order = store.orders.get(order_id)
    if order.key == "version_id":
        mixed = bottle(store.matches, order.bar_id, version_id=order.entry_id) if order.bar_id in store.matches["bars"] else None
        return {"batch_id": mixed["batch_id"]} if mixed else {}
    if order.key == "item_id":
        item = records.get(store.data["items"], order.entry_id)
        by_the_bottle = item["count"] is not None or bars.ingredient(store.data, item["ingredient_id"])["kind"] == "beer_cider"
        return {"serving": "bottle" if by_the_bottle else "glass"}
    return {}
