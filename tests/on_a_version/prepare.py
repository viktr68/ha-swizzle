"""Makes a folder for a Home Assistant that checks Swizzle's triggers and conditions by itself.

    python tests/on_a_version/prepare.py FOLDER
    hass --config FOLDER

Home Assistant changes this part often, and the test package follows a version or more behind. So this is a real Home
Assistant, of whichever version is installed, with automations that are to react. `swizzle_check`, beside this file,
sets Swizzle up, makes things happen, says what went wrong and stops; the exit code is 0 when all is well. CI runs it
on the lowest version `hacs.json` allows and on the newest.
"""

from __future__ import annotations

from pathlib import Path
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
    return {"http": {"server_host": "127.0.0.1", "server_port": port}, "automation": automations, "swizzle_check": {}}


def prepare(folder: Path) -> None:
    with socket.socket() as free:
        free.bind(("127.0.0.1", 0))
        port = free.getsockname()[1]
    (folder / "custom_components").mkdir(parents=True)
    (folder / "configuration.yaml").write_text(yaml.safe_dump(configuration(port)), encoding="utf-8")
    for name, there in (("swizzle", ROOT / "custom_components/swizzle"), ("swizzle_check", Path(__file__).parent / "swizzle_check")):
        (folder / "custom_components" / name).symlink_to(there)


if __name__ == "__main__":
    prepare(Path(sys.argv[1]))
