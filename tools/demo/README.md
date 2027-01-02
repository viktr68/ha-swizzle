# Demo instance and screenshots

One command builds a throwaway Home Assistant with a made-up bar and retakes every screenshot in `docs/screenshots`:

```bash
.venv/bin/python tools/demo/make_screenshots.py
```

It takes about a minute and a half. It needs the test venv (`requirements_test.txt`), Node 22 or newer, and Google Chrome.

What it does:

1. Starts Home Assistant from the venv on `127.0.0.1:8126`, with its config in `tools/demo/.work` (git-ignored, wiped on every run).
2. Adds Swizzle from this checkout and fills it: a bar, half a year of drinks in the log, a version of its own, a menu, a prepared evening and a guest page.
3. Makes a dashboard with two pages: six of the cards, and the newer ones.
4. Starts an evening with two guests' orders waiting, for the last two screens.
5. Captures the screens with headless Chrome: eleven phone-sized (750×1624), the two pages of the dashboard (2880×1720), and the first of them in dark mode.
6. Stops Home Assistant.

Options: `--out DIR` saves somewhere else, `--language CODE` shows everything in another language to check a translation (use it with `--out`, so the readme's screenshots stay English), `--port N` uses another port, `--keep` leaves the demo running until Ctrl+C.

To add or change a screen, edit the lists of shots at the end of `make_screenshots.py`. To change the bar, edit the tables at the top. Every brand and person in the demo is invented.
