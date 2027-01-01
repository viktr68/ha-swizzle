# Releasing Swizzle

## Every release

1. When a screen in the readme has changed, take the screenshots again: [`tools/demo`](../tools/demo/README.md).
2. Set `version` in `custom_components/swizzle/manifest.json`, and give `CHANGELOG.md` a section with that number.
3. Run `npm run build` in `frontend/` and commit the built files with the source.
4. If the stored data has a new minor version, set up a copy of a real `.storage/swizzle.data` in a test Home Assistant first and look through it. Delete the copy afterwards.
5. Run `pytest` and, in `frontend/`, `npm test`. Check that every job is green on `main`: HACS, Hassfest, Tests, Triggers on the lowest and on the newest Home Assistant, and Panel build is current.
6. Create a GitHub **release**; a tag alone is not enough for the Marketplace. The tag equals the manifest's `version`, such as `0.5.0`, without a `v`. Paste the changelog section as the notes. The `Release` workflow fails if the tag and the manifest differ.

From the first release on, these can't be renamed or given a new meaning (SPEC §8c): the domain, the fields `swizzle.what_can_i_make` answers with, the keys of the drink families, and the ids of the built-in ingredients.

## First public release (once)

Done:

- [x] `hacs.json`, the manifest's keys, `brand/icon.png`, the readme and the MIT license are in place.
- [x] The repository has a description, and issues are turned on.
- [x] The version is **0.5.0**, in the manifest and the changelog: phases 0 to 5 are built, and 1.0 is kept for Phase 7 (SPEC §13).
- [x] The version checks itself against the tag (`.github/workflows/release.yaml`).

To do, in this order:

- [ ] Try it on a Home Assistant 2026.11 or later, the lowest version `hacs.json` allows. The tests run on the version pinned in `requirements_test.txt`; raise that when a newer test package is out.
- [ ] Try the buttons of an order's notification on a real iPhone and a real Android phone: Made it logs the drink as that phone's user, and the notification goes from the other phone (SPEC §8d).
- [x] Take screenshots for the readme, from a made-up bar: Tonight, a drink, the Bar and the cards.
- [x] Remove "and not released yet" from the readme's status line, and "Not published yet." from the changelog.
- [x] Look through the whole history for anything private before it becomes public. Making the repository public shows every commit, not just the latest.
- [ ] Add topics: `home-assistant`, `hacs`, `homeassistant-integration`, `cocktails`, `bar`. The HACS check asks for at least one.
- [ ] Make the repository public. The HACS job, skipped while it is private, runs from then on.
- [ ] Run Validate by hand and see that the HACS job is green, with nothing ignored.
- [ ] Follow "Every release" above.
- [ ] Install it through **Settings → Marketplace → Add from link** on a real Home Assistant, set it up, and open the panel, a card and one of the voice sentences.

## The Marketplace's own list (`hacs/default`)

Not needed for people to install Swizzle from the link. The pull request has to come from the repository owner's account, and only after the first release.

1. Fork `hacs/default`.
2. Add `viktr68/ha-swizzle` to the file `integration`, in alphabetical order.
3. Open the pull request and fill in its checklist: links to the repository, the release, and a run of the HACS action and Hassfest that is green with nothing ignored.

Suggested text:

> Adds Swizzle: home bar, recipes and drink log. It knows what is in the bar and tells what can be made now and what to buy next. It ships its own sidebar panel and dashboard cards, and keeps all data local.

Review can take months.
