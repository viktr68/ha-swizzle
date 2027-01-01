# Test start only: skip service lists that need packages this environment doesn't have.
import os
import sys
from homeassistant.helpers import service
real = service._load_services_file
def tolerant(integration):
    try: return real(integration)
    except Exception: return {}
service._load_services_file = tolerant
from homeassistant.__main__ import main
code = main()
# Home Assistant has stopped and saved by now. Python 3.14.5 then crashes in its own cleanup, and macOS shows
# "Python quit unexpectedly" every time. So leave without that cleanup. Never start a test home without this.
sys.stdout.flush()
sys.stderr.flush()
os._exit(code)
