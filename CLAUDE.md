# CLAUDE.md — Swizzle

**Swizzle: home bar, recipes and drink log for Home Assistant.** A public HA integration (domain `swizzle`) with its own sidebar panel, meant for the HA Marketplace catalog. Sibling of Vitola (`ha-vitola`), the maintainer's cigar integration: common code was copied from it once and now lives its own life here. There is no shared library.

- **The spec is [`SPEC.md`](SPEC.md)** — scope, data model, phases, settled questions. Change the spec before changing direction in code.
- **The maintainer decides; Claude proposes and builds.** Push back honestly. One clarifying question max, then proceed.
- **This is a public product, not the maintainer's house config.** Nothing specific to the maintainer's house (entity ids, area names, IPs, people) goes in this repo, and never the maintainer's real name or email. The public identity is the GitHub user `viktr68`.
- **Catalog-ready from the first commit:** `hacs.json`, `manifest.json` (`domain`, `name`, `version`, `documentation`, `issue_tracker`, `codeowners`), `brand/icon.png`, CI with `hacs/action` + `hassfest` + pytest, GitHub releases with tag == manifest `version`.
- **Built-in data stays apart from user data** (SPEC §3): built-in ingredients and recipes are read-only files in the integration; `.storage/swizzle.data` holds only what the user wrote.
- **Every websocket command carries an access mark** (`access.py`, SPEC §10). A test fails when one is missing.
- **Photos never under `www/`** (`/local` has no auth). Serve through an auth-required view with signed paths.
- **No scraping** of recipe sites or shops, and no AI or cloud calls from the integration.
- **Words:** the measuring tool is called a "bar measure".
- After changing `frontend/` or an error text in `translations/`, run `npm run build` in `frontend/` and keep the built files with the source; CI compares them.
- Never put secrets or tokens in this repo. Commit or push only when the maintainer asks.
- Machine-specific notes (test install target, credentials paths) live in `CLAUDE.local.md`, which is git-ignored. Never commit them.
