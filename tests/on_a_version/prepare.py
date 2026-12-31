"""Makes a folder for a Home Assistant that checks Swizzle's triggers, conditions and blueprints by itself.

    python tests/on_a_version/prepare.py FOLDER
    hass --config FOLDER

Home Assistant changes this part often, and the test package follows a version or more behind. So this is a real Home
Assistant, of whichever version is installed, with automations that are to react. Some are made from the ready-made
ones (SPEC §8e), for one bar, with a lamp and a phone of `swizzle_check`'s own. `swizzle_check`, beside this file,
sets Swizzle up, makes things happen, says what went wrong and stops; the exit code is 0 when all is well. CI runs it
on the lowest version `hacs.json` allows and on the newest.
"""

from __future__ import annotations

from pathlib import Path
import shutil
import socket
import sys
from typing import Any

import yaml

ROOT = Path(__file__).parents[2]
TRIGGERS = ("order_received", "drink_made", "evening_started", "evening_ended", "ran_out", "close_to_best_before", "want_ready")
CONDITIONS = {
    "evening_is_on": {},
    "can_be_made": {"drink": "Negroni"},
    "in_stock": {"item": "Gin", "bar": "Bar"},
}
LAMP, PHONE, EVENING = "light.lamp", "notify.blue", "switch.swizzle_bar_evening"
# `swizzle_check` sets them, so that nothing has to wait for an hour of the day.
SINCE, SOON = "input_datetime.since", "input_datetime.soon"
# Each blueprint, with what is filled in. What has a default and isn't about waiting is left alone.
BLUEPRINTS: dict[str, dict[str, Any]] = {
    "swizzle_order_light": {"lights": [LAMP], "times": 2, "bar": "Bar"},
    "swizzle_evening": {
        "at_the_start": [{"action": "light.turn_on", "target": {"entity_id": LAMP}, "data": {"brightness": 10}}],
        "lights": [LAMP],
        "at_the_end": [{"event": "it_ran", "event_data": {"name": "blueprint_evening", "bar": ""}}],
        "bar": "Bar",
    },
    "swizzle_use_first": {"tell": [PHONE], "time": SOON, "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]},
    "swizzle_want_ready": {"tell": [PHONE], "quiet_enabled": True, "quiet_start": SINCE, "quiet_end": SOON},
    "swizzle_too_warm": {"tell": [PHONE], "how_long": {"seconds": 1}},
    "swizzle_still_on": {"look_at": [EVENING], "tell": [PHONE], "time": SOON},
}


def configuration(port: int) -> dict[str, Any]:
    ran = lambda name: [{"event": "it_ran", "event_data": {"name": name, "bar": "{{ trigger.get('bar') }}"}}]  # noqa: E731
    narrowed = lambda one: {} if one == "want_ready" else {"options": {"bar": "Bar"}}  # noqa: E731
    automations = [
        {"alias": one, "triggers": [{"trigger": f"swizzle.{one}", **narrowed(one)}], "actions": ran(one)} for one in TRIGGERS
    ]
    automations += [
        {
            "alias": f"if {one}",
            "triggers": [{"trigger": "event", "event_type": "ask"}],
            "conditions": [{"condition": f"swizzle.{one}", "options": options}],
            "actions": [{"event": "it_ran", "event_data": {"name": one, "bar": ""}}],
        }
        for one, options in CONDITIONS.items()
    ]
    automations += [
        {"alias": name, "use_blueprint": {"path": f"viktr68/{name}.yaml", "input": filled_in}} for name, filled_in in BLUEPRINTS.items()
    ]
    return {
        "http": {"server_host": "127.0.0.1", "server_port": port},
        "input_datetime": {one: {"has_date": True, "has_time": True} for one in ("since", "soon")},
        "scene": [],
        "automation": automations,
        "swizzle_check": {},
    }


def prepare(folder: Path) -> None:
    with socket.socket() as free:
        free.bind(("127.0.0.1", 0))
        port = free.getsockname()[1]
    (folder / "custom_components").mkdir(parents=True)
    (folder / "configuration.yaml").write_text(yaml.safe_dump(configuration(port)), encoding="utf-8")
    # Copied: Home Assistant doesn't look for blueprints behind a link.
    shutil.copytree(ROOT / "blueprints/automation", folder / "blueprints/automation/viktr68")
    for name, there in (("swizzle", ROOT / "custom_components/swizzle"), ("swizzle_check", Path(__file__).parent / "swizzle_check")):
        (folder / "custom_components" / name).symlink_to(there)


if __name__ == "__main__":
    prepare(Path(sys.argv[1]))
