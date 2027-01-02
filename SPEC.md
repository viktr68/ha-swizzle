# Swizzle — spec

**Swizzle: home bar, recipes and drink log for Home Assistant.**
Status: v0.1 draft, 2026-12-29. Owner: viktr68. Phases 0 to 9 (§13), the skeleton, the Bar, the Drinks, matching, the log with amounts, Home Assistant (shopping list, actions, Assist, dashboard cards), freshness, swaps, read-only users and export and import, and menus, evenings, the guest page, print, More like this and all of Vitola's languages, guests' orders, blind tastings and the link to Vitola's guest page, stats, your taste, your year and labels, and the Ingredients page with pictures (§4c, §7), are built and not yet reviewed. Phase 11, batches (§7d), collections (§4) and preparing an evening (§7e), temperatures (§6c), and Phase 10, the evening in Home Assistant (§8d), are built. The buttons in a notification are still to be tried on a real iPhone and a real Android phone. Nothing is released; how to is in `docs/RELEASING.md`. No questions are open: the name and nine others in §12 were settled on 2026-12-29, and several bars in one home (Q11), weighing bottles (Q12), the guest page (Q6, changed), beer and wine served as they are (Q13, changing Q4), nine ideas from Vitola (Q14), glasses (Q15), every language Vitola has by 1.0 (Q9, firmed up) soft drinks and water served as they are (Q13, widened) and pictures of the ingredients with a page for them (Q16) on 2026-12-30. This file is still the thing to mark up.

---

## 1. What it is

One Home Assistant integration that does three jobs:

1. **Recipe book** — drinks, each with one or more **versions** (the classic, your own, a friend's), one of them marked as the house version.
2. **Bar** — what you have: bottles, bitters, syrups, mixers, and fresh things like lemons, limes, mint and eggs. A home can have more than one bar, each with its own inventory.
3. **Log** — what you made, which version, for whom, how it was, and photos.

The three meet in one question the panel answers at a glance: **what can I make right now, and what one purchase would open up the most?**

### Why in Home Assistant

A drinks app has no sensor to lean on, the way a humidor app has humidity. What Home Assistant adds here:

- **Shopping list.** What you ran out of goes to the to-do list the household already uses.
- **Voice.** "What can I make?", "How do I make a Negroni?", "We're out of limes", through Assist.
- **A menu on a tablet.** A dashboard card at the bar showing only what can be made tonight.
- **No extra server.** It installs like any integration, is backed up with HA, and has no account.

### What already exists (checked 2026-12-29)

- **Bar Assistant** — a self-hosted web app for recipes and bar inventory, mature, over 500 recipes. It needs its own server (Docker). No Home Assistant integration for it turned up.
- **ha-spiritueux** — a Home Assistant integration for a spirits *collection*: bottles, shelf positions, oxidation alerts, bottle recognition and an "AI bartender" through Gemini. Bottle-first, and it needs an AI key for its headline features.
- Swizzle is **recipe-first** and makes no AI or cloud calls. That is the gap.

### Non-goals (v1)

- Not a collection tracker: no bottle values, tasting notes per whisky, or cellar positions. Beer and wine can be served, logged and rated (§4a), but Swizzle is not a cellar: no years to drink from or by, rack positions, cellar climate or prices.
- No consumption tracking: no units per week, no blood-alcohol estimates. The log records drinks made, not what anyone drank, and Stats (§7c) never adds up drinks per person.
- No scraping of recipe sites, and no import from a web address.
- No AI calls from Swizzle itself. (Its actions are offered to Assist's LLM agents as tools, as Vitola's are.)
- No social features, sharing or cloud sync. (The guest page, §7b, is served by the user's own Home Assistant. A printed menu or a recipe card, §7c, is a file the user saves and hands on.)
- No control of drink machines or pumps.

---

## 2. Distribution

Same shape as Vitola, in its own repository.

- **Marketplace type: Integration.** One repo, one install, its own sidebar panel, dashboard cards shipped in the same integration.
- Domain `swizzle`, repo `ha-swizzle` (public GitHub, personal account). The domain can't change after the first release; the name was decided on 2026-12-29 (Q1).
- Catalog-ready from the first commit: `hacs.json`, `manifest.json` (`domain`, `name`, `version`, `documentation`, `issue_tracker`, `codeowners`, `config_flow`, `single_config_entry`, `iot_class: "calculated"`), `brand/icon.png`, CI with `hacs/action` + `hassfest` + pytest, GitHub releases with tag == manifest `version`.
- Minimum HA version: the same as Vitola's at the time of the first release (Q10).
- **Not a shared library with Vitola.** The Marketplace installs one repo at a time, so common code (panel shell, storage and migrations, photo views, access rules, one-file-per-language loading) is copied in at Phase 0 and then lives its own life.

---

## 3. Architecture

| Layer | What | Notes |
|---|---|---|
| User data | `helpers.storage.Store` JSON at `.storage/swizzle.data`, schema-versioned with migrations | Bars, items, the user's drinks and versions, pours, menus, collections, the Want to make list, evenings, blind tests, settings, what each of Home Assistant's tags is on (§7c), which entries on the household's to-do list Swizzle put there (§8a), and the guest pages while they are on. |
| Built-in data | JSON files shipped inside the integration: ingredients and recipes | **Read-only and separate from user data**, so a release can add or correct recipes without touching anything the user wrote. Built-in records have fixed ids. The names of built-in drinks, versions, sources and glasses are translated like the ingredients' names. |
| Photos | `/config/swizzle/photos/<uuid>.jpg` + thumbnails, served by an auth-required view with signed paths | Never under `www/`. JPEG, PNG or WebP of at most 15 MB goes in; it is checked by its content, made at most 2048 px (480 px for the thumbnail), re-encoded as JPEG, and EXIF is removed. A photo belongs to one drink, version, item, pour, evening or ingredient of the household's own, at most 20 on each. Those of a built-in drink or version are kept in user data, as an override. It is deleted when nothing refers to it any more; an upload that was never put anywhere, after a day. One exception to the login: the guest page serves the photos of what is on its menu through its own view, while its link lives (§7b). |
| API for the panel | Websocket commands `swizzle/*` | Any HA user; an admin can make chosen users read-only (§10). |
| Guest page | One page for each bar outside HA's login, each behind a random link that ends (§7b) | Off until a user starts it. The only thing Swizzle serves without a login, apart from the panel's own code files. Guests only look, unless the host lets them ask for a drink or score a blind test. |
| Actions | `swizzle.what_can_i_make`, `swizzle.get_recipe`, `swizzle.log_pour`, `swizzle.set_item_status`, `swizzle.add_to_shopping_list` — all return response data (§8c) | So automations, scripts and voice can drive it. `suggest` and `add_item` were planned too and wait for a use: `what_can_i_make` already puts the best first, and nothing in §8b adds a new item by name. |
| Assist | Intents (§8b), also offered to LLM agents as `swizzle__*` tools | The sentences are files the user copies, in `docs/assist/`: Home Assistant has no way for a custom integration to bring its own. |
| Entities | §8; a device for each bar with three of its own, §8d | |
| Triggers and conditions | `trigger.py` and `condition.py`, §8d | Swizzle's own, picked by name in the automation editor. |
| Ready-made automations | `blueprints/automation/`, §8e | Blueprints, outside the integration: the household imports those it wants |
| Frontend | TypeScript + Lit, one JS file, registered with `panel_custom` | Follows the user's theme. |

**Changing a built-in.** A built-in recipe is never edited in place. "Edit" on a built-in version makes a new version of the same drink, based on it (§4). A built-in ingredient can have its name (not built yet), freshness window, substitutes, density, glass and serving temperature (§6c) overridden, and a built-in drink its occasions (§4); the override is stored in user data and survives updates. A built-in drink or ingredient the user doesn't want is hidden, not deleted.

---

## 4. Data model

IDs are UUIDs (built-ins have fixed ones). Every user record has `created_at`, `updated_at`, `created_by`. Dates are ISO-8601, stored in UTC.

### Ingredient (the kind of thing, not a bottle)

`name`, `aliases` (built in: well-known names on the bottle, such as Angostura or Cointreau; searching for one finds the ingredient, and adding by it puts it on the item's label), `parent_id`, `kind`, `abv` (typical, optional), `density` (grams per ml, for weighing, §6a), `from` and `made` (what it can be made from, and how; see §5. Built in; the user's own have a homemade recipe instead, §6d), `homemade` (how it is made at home, §6d), `substitutes` (ingredient ids: what the user lets stand in for it, §5; none are built in), `fresh_days` (how long it keeps once opened or bought, optional; 0 says that it keeps, §6b), `fresh_from` (whether the days count from when it was opened or bought; built in, else from the kind, §6b), `tastes` (sour, sweet, bitter, herbal, fruity, spicy, smoky, creamy, each 0 to 3; built in and passed down the tree, used by §7c; no screen to change them yet), `glass` (what it is served in when served as it is, §4b), `serve_c` (how cold it is best served, from and to, in °C; built in and editable, and passed down the tree, §6c), `serve` (whether an item of it starts out served as it is, §4a; optional, built in and editable, and passed down the tree), `ways` (how it can be served as it is, §4a; built in and passed down the tree), `staple` (assumed on hand unless marked out: water, ice, sugar, salt), `fizzy` and `foams` (built in: whether it is kept out of the shaker, and whether it wants a first shake without ice; both used to write the steps of a recipe), `flavoured` (counts only for a line that asks for it, §5; built in, and a switch on the user's own ingredients that are a kind of something), `mix` (a ready-made mix for one drink, §5 and §11; built in), `picture` (the name of its picture, §4c; built in and passed down the tree), `photo_ids` (the user's own ingredients only, §4c), `builtin`, `hidden`.

An ingredient that a recipe, an item or another ingredient uses can't be deleted.

`kind` is one of: spirit, liqueur, fortified wine, wine, beer and cider, bitters, syrup, juice, mixer, fresh (fruit, herbs), dairy and egg, pantry, other. The kind decides which fields an item's form shows and how it is tracked (§6).

Ingredients form a **tree**, general to specific: *Whiskey › Bourbon*, *Gin › London dry gin*, *Orange liqueur › Triple sec*, *Bitters › Aromatic bitters*. A recipe line can point at any level.

### Bar (a place where drinks are made)

`name`, `icon`, `away` (put away, see below), `notes`.

A bar is any place where drinks are made: a cabinet, a bar cart, a bar on the patio. There are no types of bar, since they would all behave the same; the name and an icon the user picks tell them apart. A cart that only holds some of a bar's bottles is a location in that bar (see Item), not a bar.

A home has one or more bars, and each has its own inventory: the items that belong to it. Swizzle starts with one, so a home with a single bar never has to think about this: with only one in use, the panel shows no bar picker and no bar names (the Bar screen still lists any that are put away).

A bar that still has items can't be deleted; they are moved to another bar, shared or deleted first. The last bar can't be deleted.

**Putting a bar away.** A bar that is out of use for a while, such as an outdoor bar in winter, can be put away and brought back. Its inventory is kept as it was, but until it is back its items count nowhere: not in Tonight, not as something to fetch (§5), not in Shopping's "out" list, and not in the sensors. Bringing it back opens its quick update (§6), to check what is still good. At least one bar stays in use.

### Item (what is actually in a bar)

`bar_id` (empty: shared by all bars), `ingredient_id`, `label` (brand and name as on the bottle, optional), `status` (have / low / out), `size_ml` and `remaining_ml` (both optional, §6; the amount is the open bottle's, `spares` are full), `empty_g` and `full_g` (what the bottle weighs, both optional, §6a), `spares` (unopened extras), `count` (for things counted in pieces: limes, eggs), `opened_on`, `bought_on`, `location` (where it stands within its bar, picked from a short list the user keeps: shelf, fridge, freezer…), `abv` (overrides the ingredient's), `serve` (served as it is, §4a), `glass` (overrides the ingredient's, §4b; "other" with a few words in `glass_text`), `producer`, `vintage` and `best_before` (all three optional), `not_first` (left out of Use these first until it is bought or opened again, §7c), `homemade` (what is in it was made at home, §6d), `off_menu` (not on the guest menu, §7b), `unmixed` (kept out of drinks, §4a), `ways` (how it is served as it is, §4a; empty: as is usual for its style), `photo_ids`, `notes`, `archived`.

One record type for everything, from a bottle of rye to a bag of limes.

The list of places is one for the household, kept in the settings. A place has a name and can have a temperature sensor (`sensor`, §6c). Taking a place off the list takes it off its items.

The fields of an ingredient and an item are added with the phase that uses them (§13), each with a migration.

- **An item belongs to one bar or is shared by all of them.** Shared is for what serves every bar: the limes and eggs in the kitchen fridge.
- The same bottle at two bars is two items, each with its own status. Each can also have its own `spares`.
- **Moving** takes the whole item, or only some of it: one of the `spares`, or part of a `count`. If the other bar already has the same thing (same ingredient, label, producer and vintage), what is moved is added to that item, which goes back to *have* if it was out. Otherwise the other bar gets a new item. Two opened bottles stay two items, since each has its own dates and amount: only an unopened one is counted as a spare. The place is cleared, since it was a place in the other bar.

### Drink

`name`, `aliases`, `families` (from a fixed list: sour, stirred and strong, highball, fizz, spritz, tiki, flip, punch, frozen, creamy and coffee, hot, shot, non-alcoholic), `occasions` (from a fixed list of when a drink is served: welcome drink, before dinner, after dinner, brunch, summer, winter), `origins` (the countries it is from, up to five), `riff_of` (another drink: a Boulevardier is a riff on a Negroni, not a version of it), `house_version_id`, `picture` (the drink whose studio picture it has, when that isn't its own, §4d; built in only), `photo_ids`, `tags` (free), `off_menu` (not on the guest menu, §7b), `builtin`, `hidden`, `archived`.

The families are stored as fixed keys: `sour`, `stirred_strong`, `highball`, `fizz`, `spritz`, `tiki`, `flip`, `punch`, `frozen`, `creamy`, `hot`, `shot`, `non_alcoholic`. More may be added. Those keys, and the ids of the built-in drinks and ingredients, never change once released: Vitola and the user's own data rely on them.

**An occasion is not a family** (added 2026-12-30). A family says what kind of drink it is; an occasion says when it is served. A Bellini is a welcome drink and still a spritz. The occasions are fixed keys kept with the other fixed lists (`data/lists.json`). It started with `welcome` alone; the others were added on 2026-12-31. More may be added, and a key never changes once released.

| Key | What it means | Built-in drinks |
|---|---|---|
| `welcome` | A drink to hand a guest at the door | 36 |
| `before_dinner` | An aperitif: dry, bitter or tart, to open the appetite | 36 |
| `after_dinner` | Rounds off a meal: a digestif, or instead of dessert or coffee | 16 |
| `brunch` | What people have with a late breakfast | 12 |
| `summer` | Known as a drink for hot weather | 43 |
| `winter` | Known as a drink for cold weather and the dark months | 11 |

- **Only what is well established.** A built-in drink is marked when the drink is known for it, not when it might fit. For before and after dinner that starts from the groups the IBA itself once put its cocktails in. A drink can have several, or none. The version without alcohol has what the drink has when that comes from the drink and not from the alcohol: a Virgin Mary is for brunch too.
- **About the drink, not the date.** Nothing is hidden, shown or suggested by the calendar or the clock.
- **Winter, not Christmas** (settled 2026-12-31). The drinks of Christmas (glögg, eggnog, Poinsettia) are under `winter`, which ties them to no holiday. It shares most of its drinks with the family `hot`, but isn't the same: eggnog is served cold, and a Hot Shot is no winter drink.
- **The user decides.** Their own drinks are marked in the form, and a built-in drink on its page. What they say about a built-in drink is an override (§3), `occasions`: the whole list, also an empty one, takes the place of what the drink came with, there and in the filters and on the guest page. When it is the same again, nothing is kept, and the drink follows Swizzle's updates once more. A recipe that is shared (§11a) goes with the occasions the drink came with.
- **Where it shows:** on the drink's page beside its families; as an "Occasion" filter wherever the families filter is (Tonight and Drinks, §7); in the form for a drink and on a built-in drink's page, under "When it is served"; and, for three of them, in the guest page's picker (§7b).

**An origin says where a drink is from** (added 2026-12-31). It is the country where the drink was first made, or the one it belongs to, as the Fernet con Coca does to Argentina. The maintainer's idea, as an occasion called "Around the World"; it is a field of its own because an occasion says when, and nearly every drink is from somewhere.

- **Only what is well established,** as with occasions. Two countries that both have a good claim are both named: a Pisco Sour is from Chile and Peru, a Sidecar from France and the United Kingdom. A drink whose origin is unknown, or only a story, has none, and its page says nothing. 177 of the 255 built-in drinks have one, from 35 countries. The first 152 were compared on 2026-12-31 with what Wikipedia says, for the drinks it has a page on; where it calls the origin unclear, the drink has none, unless every account names the same country (a Dry Martini, a Cosmopolitan). The version without alcohol has what the drink has.
- **Where it was made, not what is in it.** A Moscow Mule is from the United States.
- **Countries are codes** (ISO 3166), kept by part of the world in `data/lists.json`, `countries`, whose keys are the UN's codes for those parts (M49). The browser knows the names of both in every language, so Swizzle has none of its own to translate. A territory with a code of its own is one: Bermuda, Puerto Rico, the British Virgin Islands. A code is never taken away once released.
- **The user decides,** in the same way as for occasions: in the form for a drink of their own, and on a built-in drink's page, where it is kept as an override, `origins`.
- **Where it shows:** on the drink's page, and as a filter wherever the occasion filter is, by country or by part of the world. The filter is called "Around the world" while nothing is picked. A drink without an origin isn't found by it. Guests aren't shown it, and Assist and `swizzle.what_can_i_make` don't say it.

A drink always has at least one version, so the last one can't be deleted on its own. Deleting a drink deletes its versions; its riffs stay and are no longer riffs on anything. The house version is the one the user picked, else the first.

### Version (one way to make a drink)

`drink_id`, `name` ("Classic", "House", "Less sweet"), `based_on` (the version it started from), `source` (free text: a book, a bar, a person), `lines`, `garnish`, `method` (shake / stir / build / blend / muddle / swizzle / throw / heat), `glass` (§4b; "other" with a few words in `glass_text`), `ice` (none / cubes / one large / crushed; the ice in the glass, not in the shaker), `serves` (default 1), `notes` (free text), `photo_ids`, `builtin`.

A **line**: `ingredient_id`, `amount`, `unit`, `how` (optional: muddle, float, rim, drop or beside), `optional`, `item_id` (optional: "this version uses *this* bottle"), `note` ("chilled", "freshly squeezed").

- **Units**: ml, cl, oz, dash, drop, barspoon, tsp, tbsp, piece, slice, wedge, twist (of peel), leaf, sprig, pinch, top up, rinse. The last two have no amount. The amount is stored **as entered**, with its unit; conversion happens only on display (§9), so a recipe never drifts from rounding back and forth.
- **A named bottle that goes away.** When the item a line names is deleted, the line asks for any bottle of its ingredient; when it is merged into another by moving, the line names that one.
- **What is done with a line** (`how`). *Float* is how a layered shot is written: the lines are in the order they are poured, and each one after the first floats (a B-52). Two were added on 2026-12-30 for shots. *Drop*: the line is poured into a shot glass and dropped into the drink, glass and all (a Jägerbomb). *Beside*: the line is served next to the drink, in a glass of its own when it is a liquid (the beer with a Boilermaker, the brine after a Pickleback, the salt and the lime with a tequila). A line served beside still has to be there for the drink to be ready, but it is left out of the estimated strength, which is that of the drink itself: a Boilermaker's is the whiskey's, not the beer's.
- **Heat** (a method, added 2026-12-30) is for what is warmed in a pot: glögg and mulled wine. The steps say to heat it gently without letting it boil, to let whole spices and peel stand in it for a while, and to strain it into the glasses. It needs no ice (§5), and nothing is diluted.
- **For a bowl, a jug or a pot.** A version with `serves` above 1 gives the amounts for the whole batch. Built in the glass, its steps say bowl or jug where one drink's say glass, and what has bubbles goes in just before it is served.
- **Garnish** is a list of lines kept apart from the rest. A garnish never stops a drink from being makeable unless the line is marked required.
- **Built-in versions have no free text.** Their instructions are generated from `method`, `glass`, `ice` and the lines, so they are translated with the rest of the app instead of recipe by recipe. The user's own versions get the same steps, with their `notes` under them.
- **What you need** (added 2026-12-31). A version names the tools it takes, under "You need". They are worked out like the steps, from `method`, `ice`, `serves` and the lines, so no recipe lists them, the user's own versions get them too, and they are translated once as a short list of names. A bar measure for what is measured; in a pot or a bowl, a measuring cup for what is 100 ml or more. A shaker and a strainer for what is shaken or thrown; a mixing glass, a bar spoon and a strainer for what is stirred; a fine strainer as well when fruit, herbs or something that foams went in. A blender, a pot (with a strainer when whole spices stood in it, and a ladle when it serves many), or a bowl or jug. A muddler for what is muddled. A bar spoon for a float, for a line measured in barspoons, and where the steps say to stir in the glass; a swizzle stick for a swizzle. A citrus press for juice that is squeezed (`made`). An ice crusher for crushed ice, except when a blender does it. A saucer or a glass rimmer for a rim, a peeler or a channel knife for a twist, and a fine grater for nutmeg. A knife, a board and a teaspoon are in every kitchen and are not named. The list is shown on a drink's page and in Make, above the steps; not to guests, not in print and not on the recipe card. Each tool has its picture beside its name (§4e). It tells what is needed and asks nothing about what is owned (§12, question 7).
- **Seeing the difference.** A version based on another shows what changed: "lemon juice 22 → 30 ml", "Campari → Aperol", "+ 2 dashes orange bitters". A drink's page can show two versions side by side.
- **Deleting a version** others are based on: they are then based on what it was based on, so the differences still have something to compare with.
- Versions are shared by the household. Each shows who made it.
- **Photos of a version** (added 2026-12-30). Every version can have photos of its own, a built-in one too: the recipe stays read-only, and its photos are an override. They are apart from the drink's own photos, which are of the drink as a whole; nothing was moved when this came. A new version doesn't take over the photos of the one it is based on. A photo is removed the same way everywhere: tap it, then delete.
- **A version without photos borrows one:** the first photo of the drink's **classic**, else the drink's own first photo, else none. The classic is the drink's built-in classic version, and for a drink without one its first version. That goes for the borrowed photo only: in a drink the user added, the first version is changed and deleted like any other, and only the built-in recipes are locked. A borrowed photo says what it is of, isn't stored on the version and can't be removed from there. Adding a photo to the version replaces it, and removing the version's last one brings it back. Where none of these is there, a built-in drink has its studio picture (§4d), which is the classic's.
- **Where one picture stands for the whole drink**, it is the house version's own first photo, else the drink's own, else what that version borrows. (Changed 2027-01-01: the drink's went before the house version's, so a photo added to that version didn't show.) Where a list or a card means another version than the house version, it is that version's, with the fallback. After all the photos comes the studio picture (§4d). Lists, cards and the guest page (§7b) show it in the glass's place, and show the glass (§4b) where there is neither. What is served as it is (beer, wine, soft drinks) shows the bottle's photo, else its ingredient's picture (§4c), and the glass only when there is neither (changed 2026-12-31; before that the glass came right after the photo). In the log a pour without a photo shows the picture of what it is of. (Changed 2026-12-30; before that lists and cards always drew the glass.)
- **Every picture in a list is the same size,** 56 px, whether it is of a drink, an ingredient or a bottle, in the panel and on the cards (2026-12-31). Only the lines of a recipe have smaller ones. There the amount and the name stand beside the middle of the picture, "missing" stands after the name, and other advice and the button below it.
- **On the drink's page that picture is large, above the name** (added 2026-12-30), of the version that is picked: the same one a list shows, so what was tapped is what opens. That holds for the version as well (2027-01-01): a row opens the version it shows, and the card Tonight does the same, with the version in the address (`/swizzle/drinks/drink/<drink>/<version>`). A drink's page reached another way opens on its most ready version, the house version on a tie. It says so when it is borrowed or came with Swizzle. On a wide screen an upright photo is cut no more than on a phone, and fills the sides with itself, blurred. Tapping it shows the whole photo, and one of the household's own is deleted from there. The rest of the version's photos stay small, right under the buttons that pick a version, beside the button that adds one to the version that is picked. Those of the drink as a whole are in a card of their own near the foot of the page, which says that they are for the versions without one; a drink with a single version has that card only when it has such photos. (Changed 2027-01-01: the drink's button stood under the version buttons, where it was taken for the version's.) A drink with neither photo nor studio picture has nothing there: its glass is beside the recipe already.

### Pour (a drink that was made)

`version_id` or `item_id` (a drink that was made, or something served as it is, §4a), `bar_id` (where it was made or served), `made_on`, `made_by`, `servings`, `for` (free text), `rating` (Q5), `notes`, `changes` (lines swapped or adjusted this time), `serving` (glass, or bottle or can; only when served as it is), `evening_id` (§7c, optional), `items_used`, `photo_ids`.

A pour with changes offers **Save as a new version**. That is how most versions will come to exist: make it, tweak it, like it, keep it.

Settled while building it (Phase 4):

- **`servings` is the number of drinks**, not how many times the recipe: a punch for eight made once is 8. For something served as it is, it is how many glasses, bottles or cans.
- **`rating` is stored as `ratings`,** one number per user. `changes` holds the whole list of lines and garnish as they were made, and nothing when they are the recipe's own.
- **Correcting a pour** puts back what it took and takes it again, from the same bottle as long as that still fits. Deleting it puts it back. The exception: when somebody has said since how much is left (typed, weighed or counted), that is right already and is left alone. For the same reason a pour dated before the last weighing lowers nothing.
- **What is deleted stays readable in the log.** When a drink, version, item or bar goes, its pours keep its name.
- **Saved as a new version,** the pour is then a pour of that version, without changes.
- **Logging a drink on the Want to make list ticks it off.** Deleting its only pour puts it back on the list.
- `made_on` can't be in the future.
- **`evening_id`** is the evening that was on at the pour's bar when it was made (§7c). Swizzle sets it, also when the time or the bar is corrected.

### Menu

`name`, `entries` (ordered; each a version, or an item served as it is), `bar_id` (optional: the bar it is for), `only_makeable`, `notes`. For the tablet at the bar and for planning an evening (§7).

Settled while building it (Phase 7):

- **An entry** has one of three ids: `version_id`, `item_id`, or `ingredient_id`, which is only ever tap water (§4a). The same thing is on a menu once. An empty menu is allowed; one without a name isn't.
- **The order** is the user's own. Wherever a menu is shown, the drinks come first in that order, and then what is served as it is, in the groups of Tonight (§7), each in that order.
- **`only_makeable`**: the menu shows guests only what can be made now, on the card (§7a), in print (§7c) and as the first choice for the guest page (§7b). Its own page in the panel always shows everything, with the state of each.
- **What is deleted** leaves the menu. When a version goes and its drink stays, the drink's house version takes its place, unless that is there already. An item that is merged into another by moving is that other one.
- `notes` are for the household and are shown in the panel only.

**A menu can belong to a bar** (added 2026-12-30, for homes with several). `bar_id` is empty unless somebody picks one, and empty means any bar, as every menu was before.

- **It is where things start, not a limit.** The menu's own page and its print, "Guest page" and "Start an evening" from there, and a menu card that is being set up all start with that bar picked. Another can be picked each time, which changes nothing on the menu. Picking the menu where a guest page or an evening is started picks its bar too, unless a bar was picked there already.
- **What can be on it** doesn't depend on its bar: a bottle at another bar is something to fetch, as before.
- **A bar that is put away** stays the menu's, and until it is back the menu starts like one without a bar. **When the bar is deleted** the menu stays and is for any bar. It doesn't keep the bar's name as a pour and an evening do: those say where something was, a menu where it is to be.
- With one bar in use nothing of this is shown.

### Collection (the household's own group of drinks)

`name`, `note` (optional), `drink_ids` (ordered). Such as "Christmas" or "Dad's favourites". (Added 2026-12-31.)

- **It holds drinks,** built in or the household's own: not versions, and not bottles. A drink is in a collection once and can be in several. A collection can be empty; one without a name can't be saved.
- **It is the household's,** shared by all as recipes are. Favourites are the viewer's own (§10); a collection is how the household says the same with a name.
- **It is not a menu.** It isn't for a bar or an evening, and guests are never shown one, nor told that there are any. **Make a menu from this** opens the form for a new menu with the collection's name and the house versions of its drinks, in its order. Nothing is kept until that is saved, and from then on the two have nothing to do with each other.
- **The order** is the household's own, and a drink that is added goes last. It is the order on the collection's page; as a filter, a collection only says which drinks are shown.
- **What goes:** deleting a drink takes it out of every collection. Deleting a collection deletes no drink. A hidden drink stays in it and isn't shown or counted; when it is shown again it is back in its place.

### Blind test

`name` (optional), `bar_id` (where it is held: guests score it on that bar's guest page), `numbers` (ordered, #1 first; each a `version_id` or an `item_id`, and `gone`, its name once that is deleted), `scores` (by user, a rating or none for each number), `guests` (rows without an account: `id`, `name`, `scores`, and `phone` when it came from the guest page), `revealed_at`. Whoever set it up is its `created_by`. Rules in §7c.

### 4a. Beer, wine and other things served as they are

Not everything at a bar is mixed. An item can be marked **served as it is** (`serve`): a beer, a cider, a wine, a neat whisky, an alcohol-free beer, a cola, a tonic, a bottle of sparkling water. It is still an item like any other, and can still go into a drink: the sparkling wine in the fridge is both a glass of its own and part of a French 75, and the tonic is both a drink for whoever is driving and half of a gin and tonic.

- **On by default** for beer and cider, wine and fortified wine, and for **soft drinks and bottled water** (widened 2026-12-30): cola, lemon-lime and other sodas, tonic, ginger beer, ginger ale, root beer, soda water, and still and sparkling water. Off for everything else, including the mixers nobody asks for a glass of from the shelf (coffee, tea, mate, hot chocolate, coconut water) and juice. One tap changes it. The default is the ingredient's own `serve`, passed down the tree, so a soda the user adds under *Cola* is served too; where neither it nor anything above it says, beer and cider, wine and fortified wine are on by their kind.
- **A glass of water is always there.** Tap water is a staple (§5), not an item, and it is served as it is: it has a place in Tonight and on the guest page with the soft drinks, is never out unless the staple is marked out, and can be asked for like anything else (§7b). It is not logged and lowers nothing. The host can take it off the guest menu like any other entry. Bottled water, still or sparkling, is an ordinary item.
- **Kept out of drinks** (`unmixed`, added 2027-01-01): a switch on an item, for the good bottle that is only drunk on its own. No recipe counts it, suggests it or is logged from it, at any bar, also not a recipe that names it, and not as something that is made from it or stands in (§5). It is always served as it is: turning this on turns `serve` on, and turning `serve` off turns this off. It is still at home: in the Bar, in Tonight's last groups, on the guest menu (unless that is switched off too) and when Assist is asked whether there is any. A recipe that lacks something says so when a bottle like that is there ("Kept out of drinks: …"), so that nobody wonders why it isn't counted. What was poured from it before stays as it was logged.
- **How it is served** (`ways`, added 2027-01-01): neat, with water, on the rocks, any of them. Each spirit, and the liqueurs and vermouths this is said of, has what is usual built in (whisky all three, grappa neat, absinthe with water), passed down the tree; an item can say otherwise, also none. It is shown for what is served as it is: in Tonight, on the item's page and on the guest page. It is a suggestion: what a guest asks for and what is logged doesn't say which it was.
- **The style is the ingredient** (*Beer › IPA*, *Red wine › Rioja*), so the tree, search and filters work as they do for everything else. The built-in tree has the common styles; the user adds their own. `label` is the name, and `producer` and `vintage` are there for those who want them.
- **When it can be served.** On hand and not out. At another bar in use, it is "ready if you fetch". It is never "short", and never in "buy next", which is about ingredients.
- **Logging one** is a pour with an `item_id`: a glass, or a bottle or can. It takes the same rating, notes, photos and "for" as any pour. A can or bottle lowers the `count`, when there is one. A glass lowers `remaining_ml`, when that is tracked, by a glass size set once in Settings (wine 150 ml, fortified wine 75 ml, spirits and liqueurs 40 ml, beer and cider 330 ml, soft drinks, juice and water 250 ml, unless changed).
- **Remembered when it is gone.** An item that has run out stays, with its ratings, so "which IPA was it we liked?" has an answer. Bought again, it goes back to *have*. Ratings of the same thing at two bars are shown together (same ingredient, label, producer and vintage).
- **Not a cellar** (§1). This is for what is drunk soon. Wine laid down to age is another app's job.

### 4b. Glasses

Every drink says what to serve it in, with a picture.

- **A fixed list,** each with a translated name and a picture:
  - *Mixed drinks and spirits:* rocks, double rocks, highball, collins, coupe, Nick & Nora, cocktail (martini), shot, julep cup, copper mug, hurricane, tiki mug, punch cup, heatproof glass, coffee mug (the heatproof glass's stand-in), snifter, whisky nosing glass.
  - *Beer:* pint, pilsner, straight lager glass, mug, wheat beer glass, tulip, goblet, small cylinder (stange), IPA glass. The snifter serves strong beers too.
  - *Wine:* all-purpose, large red (Bordeaux), wide red (Burgundy), small white, wide white, flute, sparkling tulip, dessert wine, port, sherry (copita). The coupe serves sparkling wine too.
  - A version or an item the user writes can also say "other" with a few words of its own.
- **Every glass has a picture** (added 2026-12-30, in place of line drawings), shown wherever a glass is in the panel and on the cards. The guest page and what is printed have a line drawing of Swizzle's own instead, all to one scale. For lists there is a small one of each, cropped close with a little more contrast, so the glass can be made out; it stands in the same square as a photo of the drink. Each is empty, in one light and on one grey background, so it says the glass and not what is in it. They are not to one scale. They were made with an AI image generator for Swizzle, which the readme says; they show no brand and are not taken from any shop or site. They ship with the integration, some 5 kB each and 1 kB for a small one, and nothing is fetched from outside.
- **Mixed drinks:** the glass is part of the version, so two versions of a drink can differ, and it counts as a difference between them.
- **Beer, wine and the like:** the glass follows the **style**, not just "beer" or "wine". The built-in styles come with one, below; a style without its own takes it from the nearest one up the tree. The user can change it for a style, or for one item (a brewery's own glass). A change to a built-in style is an override, kept with the user's data (§3), and it holds for the styles below it that have no glass of their own.
- **Spirits and the rest,** served as they are: whisky in a nosing glass, brandy in a snifter, other spirits and liqueurs in a rocks glass, soft drinks, juice and water in a highball, and coffee, tea, mate and hot chocolate in a coffee mug.

  | Style | Glass |
  |---|---|
  | Pilsner | pilsner |
  | Other pale lagers | straight lager glass |
  | Märzen, dark lager | mug |
  | Pale ale, bitter, porter, stout | pint |
  | IPA | IPA glass |
  | Wheat beer | wheat beer glass |
  | Kölsch, Altbier | small cylinder |
  | Saison, Belgian golden and strong ales, sour beer | tulip |
  | Dubbel, tripel, quadrupel | goblet |
  | Imperial stout, barley wine | snifter |
  | Any other beer, cider | pint |
  | Full reds (Cabernet Sauvignon, Merlot, Rioja) | large red |
  | Syrah / Shiraz, Malbec | all-purpose |
  | Light, scented reds (Pinot Noir, Gamay, Nebbiolo) | wide red |
  | Crisp whites (Riesling, Sauvignon Blanc), rosé | small white |
  | Full, oaked whites (Chardonnay) | wide white |
  | Prosecco, cava | flute |
  | Champagne and other bottle-aged sparkling wine | sparkling tulip |
  | Dessert wine | dessert wine |
  | Port | port |
  | Sherry | all-purpose |
  | Any other wine | all-purpose |

  A first draft: customs differ, and it needs checking against good sources before release. Looked at so far (2026-12-30): the IPA glass, the large and wide reds (Cabernet, Pinot Noir), wide white, sparkling tulip and port have support. Three follow a source (settled 2026-12-30): Syrah and Malbec go in an ordinary red wine glass, not the large Bordeaux, and sherry in a white wine glass with a generous bowl, not the copita. For all three that is the all-purpose glass, since the small white is drawn narrow. The copita stays in the list for those who want it. For most beer styles and for cava no good source was found yet.
- **No such glass at home?** Each glass names its nearest stand-in, and few homes have them all: "or an all-purpose wine glass", "or a pint glass", "or a rocks glass". Which glasses the household owns isn't tracked (Q7), and a glass never stops a drink from being ready.
- **Where it shows:** a drink's page and an item's page, large on the Make screen beside the ice and the garnish, on the guest page, on printed menus and recipe cards, and in what Assist reads out.

### 4c. Pictures of ingredients

Agreed on 2026-12-30: ingredients get pictures too, made the way those of the glasses are (§4b).

- **Shared, not one each.** 119 pictures cover the 310 built-in ingredients: every whiskey is the same bottle, while a lemon, its juice and a lemon syrup are not the same thing. `picture` on an ingredient names its picture, and it goes down the tree as `glass` and `tastes` do: one that names none has that of the nearest one above it that does. Every built-in ingredient has one that way, and a test fails when one doesn't.
- **The files** are `frontend/ingredients/<picture>.webp`, 480 px, with one of the same name in `small/`, 144 px and cropped closer, for lists. Like those of the glasses they are made with an AI image generator, show no brand, ship with the integration, and are not taken from any shop or site.
- **All 119 are there:** 117 since 2026-12-30, and those of cilantro and mint syrup, two ingredients of 2027-01-01, since that day. They came in batches, and a new ingredient may come before its picture: what isn't there shows an icon for the ingredient's kind, in the same place and size. Which files there are is written into the panel when it is built, so nothing is asked for that isn't there. Adding a batch is adding the files (`frontend/scripts/ingredient-pictures.py` makes both sizes) and building. A picture whose name no ingredient has fails a test.
- **The household's own ingredients** have the picture of what they are closest to, which is what they stand under; one that stands under a kind alone has the kind's icon. The household can add photos to an ingredient of its own, and the first one goes before the shared picture, also for what stands under it. Built-in ingredients take no photos: they are read-only, and a bottle has photos of its own.
- **Where they show:** on the Ingredients page and an ingredient's own page (§7); at each line of a drink, garnish included, on the drink's page and in Make; in the Bar's list, where a bottle's own photo goes first; in "Missing one ingredient" and "Buy next"; in Shopping; on an item's page; and where something is added to a bar. The name is always written beside it, so a screen reader is told nothing twice.
- **For what is served as it is** they stand in for the glass in every list in the panel and on the dashboard cards, when the bottle has no photo of its own (2026-12-31, §4).
- **Large at the top** of an ingredient's page and an item's page, as on a drink's (2026-12-31): an item's own photo, else that of its ingredient. It says so when it is borrowed or came with Swizzle. Tapping it shows it whole. The rest of the photos stay small, beside the button to add one. What has only an icon for its kind has that beside its name instead.
- **A picture beside a name that is a link** opens the same page as the name.
- **On the guest page** too, for what is served as it is, tap water included (2026-12-31, §7b).
- **Where they don't:** on printed menus and recipe cards.

### 4d. Studio pictures of drinks

Agreed on 2026-12-30: the built-in drinks get pictures too, in the style of those of the ingredients (§4c). They are called studio pictures here, to tell them from the household's photos.

- **Each built-in drink gets one,** its own or one it shares (below). The first 215 have theirs, 197 pictures. Of the 40 added on 2027-01-01 seven share one of those, and thirty-three have their own: 230 pictures for 255 drinks. It shows the drink's classic version in the glass of its recipe. Drinks that the household added have none.
- **The household's own photos always win.** A studio picture only fills in where no photo is found and the glass would be shown. So the order is: the photos as in §4, with all their fallbacks; then the studio picture; then the glass.
- **It is the classic's.** On the drink's page the classic shows it large at the top, and says that it came with Swizzle. Any other version, one of the household's or a second built-in one, borrows it and says that it is the classic's.
- **It isn't stored,** in no record and no export, and can't be removed. Adding a photo takes its place, and removing the last photo brings it back.
- **They came in batches,** and a new drink may come before its picture: one without looks as it did before, with its glass. Which files there are is written into the panel when it is built, and read by the server when it starts, so nothing is asked for that isn't there. Adding a batch is adding the files (`frontend/scripts/drink-pictures.py` makes both sizes and says which are missing) and building.
- **The files** are `frontend/drinks/<drink id>.webp`, 720 px, with one of the same name in `small/`, 240 px and cropped closer to the glass. They are larger than those of the ingredients because they are shown larger: 720 px is the height of the picture on a recipe card, and about twice what the A drink card shows; 240 px is enough for a list on a phone and for the guest page. Measured on the first ten: 15 kB and 4 kB on average, so all 200 come to about 4 MB.
- **Two drinks that look the same** can share one: `picture` on a built-in drink is the id of the drink whose picture it has. It then has no file of its own, and the other drink names none itself. Twenty-five do since 2027-01-01, where glass, ice, garnish and colour are the same: most of the alcohol-free versions (a Virgin Mary has the Bloody Mary's), and those with another clear spirit (a Vodka Tonic has the Gin and Tonic's). A drink that looks different has its own: a Virgin Piña Colada has no cherry. Look for one to share before making a new one.
- **A test fails** when there is a file that no drink has, when one is missing in either size, and when a `picture` names a drink that isn't there or that has another's itself.
- **Where they show:** wherever a photo that stands for the drink does: its page, the lists, Tonight, the log where a pour has no photo, menus, the dashboard cards, the guest page and its large layout, and recipe cards. The glass stays beside the recipe on the drink's page and on the A drink card. Printed menus keep their drawings of the glass.
- **The whole glass is always in it.** Where the place is wider than it is high (the top of a drink's page, the A drink card, a recipe card) a photo is cut to fit, but a studio picture is shown whole and its plain backdrop is carried on to the sides.
- **Made with** an AI image generator, like the others: no brand, not taken from any shop or site, shipped with the integration.

### 4e. Pictures of tools and techniques

Agreed on 2027-01-01: the 18 tools of "You need" (§4) get a picture each, and so do the eight how-to pages (§7.1), in the style of those of the ingredients and the drinks.

- **A tool** is shown small beside its name, under "You need" on a drink's page and in Make, and on the how-to page of a technique that takes it. The name is always there, so a screen reader is told nothing twice. Where a name says two things, such as a peeler or a channel knife, the picture shows both.
- **A technique** has one picture, large on its page and small in the list of them: the moment that is hard to put into words, such as the spoon upside down for a layer. **Not one for each step:** hands and grips have to be right, since people copy what they see, and four pictures of the same hands seldom agree.
- **Not at the steps** in Make, which is read from a distance; the link there leads to the page.
- **The files** are `frontend/tools/<tool>.webp`, 144 px and cropped close, in one size because they are never shown large; and `frontend/howto/<technique>.webp`, 720 px, with a small one of 144 px in `small/`. `frontend/scripts/tool-pictures.py` makes them. What has no picture yet shows its name alone. A test fails when one is missing or is no tool's or technique's.
- **Made with** an AI image generator, like the others, and checked by eye against what the page says.

---

## 5. What counts as having an ingredient

This is the part that makes or breaks the app, so the rules are spelled out.

**Always at one bar.** The question is asked for one bar at a time, and "on hand" below means an item that belongs to that bar or is shared. What stands at another bar doesn't count as on hand, but it isn't missing either (see *At another bar*).

A recipe line is **met** when any of these holds, checked in this order:

1. **The bottle it names.** If the line has an `item_id` and that item is on hand and not out.
2. **The tree.** Any item on hand, and not out, whose ingredient is the line's ingredient or anything below it. A line asking for *Gin* is met by a London dry; a line asking for *London dry gin* is not met by an Old Tom. A **flavoured** spirit (citrus vodka, vanilla vodka, spiced rum) counts only for a line that asks for it: it is in the tree under vodka or rum for its place in the lists, but it is no vodka to a White Russian.
3. **Made from something you have.** An ingredient can list what it comes `from`: lemon juice from lemons, a lemon twist from lemons, egg white from eggs, simple syrup from sugar and water. If everything it comes from is on hand, it is on hand, and the recipe shows the step ("squeeze", "make: equal parts sugar and water"). It also counts for what it is a kind of, and what it is made from may itself be made; nothing is made from itself. The built-in list only has what takes a minute or two while the guest waits: citrus juice, plain syrups, fruit purée, egg white, a spoon of sugar for a sugar cube. Not grenadine, infused syrups, pineapple juice or coffee from beans.
4. **A staple.** Water, ice, sugar and the like, unless marked out.
5. **A swap you allowed.** An ingredient's `substitutes`. A drink met this way is shown as "with a swap", naming it, never silently. No automatic swaps between neighbours in the tree: bourbon for rye is the user's call, made once and remembered. It goes one way (bourbon where rye is asked for says nothing about rye where bourbon is), and it isn't passed on: what stands in for bourbon doesn't stand in for rye too, and a swap for whiskey is none for rye.

Settled while building it (Phase 3):

- **On hand** means not marked out, or marked out with a spare left: an unopened bottle is still a bottle. Such an item isn't in Shopping's "out" either.
- **Kept out of drinks** (§4a). An item with `unmixed` is not on hand for any of these rules, whichever bar it is at. It doesn't mark a staple out either.
- **Which bottles will do** (added 2027-01-01). Under a line of a recipe stand the bottles at that bar that it can be poured from ("You have: …"), by the tree and with enough left, in the order they would be taken: one that isn't past its best, the bar's own before what is shared, have before low. On a drink's page each leads to its own page; in Make they are names only. It is left out where it says nothing new: for lemons when there are lemons without a label, or when the line names a bottle that is there. What is logged is the first of them.
- **A named bottle gives way.** When the bottle a line names isn't here, another that fits (rule 2) is used and the recipe says which. Only when none is here is the named one what to fetch.
- **Marking a staple out** is done with an item of that very ingredient, marked out: at one bar for that bar, shared for all of them. Marked out at one bar only, it can be fetched from another. A kind of a staple is not a staple: demerara sugar has to be there.
- **Ice** is in no recipe's lines, but a version needs it when there is ice in the glass or the method is shake, stir, throw, blend or swizzle. It matters only when ice is marked out.
- **Optional lines** never stop a drink and are no reason to fetch anything. The recipe still says when they are missing.
- **Swaps** (settled in Phase 6). A swap counts for what the line itself asks for, not for what that is made from. The stand-in can be there by any of the rules 1 to 4: lime juice allowed for lemon juice is met by a bag of limes. The real thing goes first, wherever at this bar it is; a swap here goes before fetching the real thing from another bar, and one at another bar comes last. When there isn't enough of the real thing, a swap may do. Of several swaps, the first on the user's list that is there is used.
- **A swap is always named:** at the line in the recipe, under the drink's name in every list and card, in the sensor, in what Assist says and in what the actions answer.
- **Buy next and what to buy** are about the real thing: a purchase isn't credited with what it would only open as a swap. A drink that can be made with a swap isn't short of anything, so it is in neither.
- **Can be made now** (the sensor `ready`, the event `swizzle_want_ready`, §8c) means ready, or ready with a swap: the user has said that it will do.
- **Where it is said.** In Settings, with all the swaps there are, and on a drink's page for what the drink lacks ("Will something else do?"). Both can be undone.
- **A stand-in that goes away.** Deleting one of the user's own ingredients takes it off every list of swaps.
- **Ready-made mixes** (added 2027-01-01) are ingredients like any other: a Bloody Mary mix meets the line that asks for it, in the version of the drink that is made with it (§11). It doesn't stand in for tomato juice or anything else it has in it. A mix is for who has one: while no bar in use has it, that version is not in Buy next, and a drink is never said to be short of it, but of what its other versions need. The version's own page still says what it takes. The household that makes it the house version has asked for it, and then it counts like any other.
- A `count` isn't compared with what a recipe needs: two limes and a recipe for three is still "have".

So buying a bag of lemons makes lemon juice, lemon twists and lemon wheels available in one step, and nobody has to keep "lemon juice" as a separate thing unless they buy it bottled.

**A version's state** is one of: **ready**, **ready with a swap**, **ready if you fetch something**, or **short by N** (with the list), in that order. N counts what to buy, not lines, and as few things as will do: with no lemons, a drink with lemon juice and a lemon twist is short by one. What to buy is what the thing is made from when just one part of that is missing (lemons, not lemon juice), else the thing itself. What is short is the same at every bar, since only what no bar in use has is short. A drink is as ready as its most ready version; the house version is shown first when it ties.

**At another bar.** A line not met at this bar but met by an item at another one that isn't put away makes the drink "ready if you fetch": it names the item and the bar ("the Campari is at the other bar"). Such a line is never counted in "short by N"; only what no bar in use has is short.

**Amounts** matter only where the user tracks them (§6): if an item has `remaining_ml` and it is less than the recipe needs, the line is short ("not enough"). Otherwise having it is enough. Unopened spares count as full bottles. Two lines that ask for the same thing share what is there, whichever order they are written in. A bottle with enough goes before one without, and enough at another bar is something to fetch. A top up needs only that something is left. What there isn't enough of is something to buy, like what there is none of. This is about the recipe made once, also when the Make screen shows it several times over.

**Past its best.** An item past its freshness window still counts, with a flag on the drink ("the vermouth was opened 4 months ago"). Swizzle warns; it doesn't decide what is drinkable. Where there are two that fit, the one that isn't past its best is used. When something counts as past, and from which day, is in §6b.

**Buy next.** For every ingredient that no bar in use has, Swizzle counts the versions that would become ready with that one purchase alone, also those that then need something fetched. A purchase counts for everything it is a kind of: a London dry opens what asks for any gin. Drinks the user has hidden count nowhere: not here, not in Tonight, not in the sensors. What another bar in use has is never suggested as a purchase. If only a bar that is put away has it, the suggestion stays and says so. The list, most first, is the "one short" view and the basis of the shopping suggestions. A purchase that makes something on the Want to make list ready (§7c) is marked and comes before the others.

---

## 6. Keeping the bar up to date

Decided (Q2): **the default is have / low / out, not millilitres.** Measuring every pour is accurate for a week and abandoned after that; three states stay true for years with one tap when a bottle runs dry.

| Kind | Tracked by | Notes |
|---|---|---|
| Spirits, liqueurs | status; `remaining_ml` optional per bottle, typed, weighed or set by eye (§6a) | With an amount set, logging a pour lowers it. Without, nothing changes on a pour. Wine, beer, syrups, juice and mixers can have an amount too; bitters can't. |
| Fortified wine, wine, cream liqueurs | status + `opened_on`; `spares` for unopened bottles | Freshness window from the ingredient (vermouth, sherry, an open bottle of wine). |
| Beer and cider | status, or `count` of cans or bottles; `best_before` optional | Flagged when the date is close or has passed. |
| Bitters | status only | A dash never empties a bottle in a way worth counting. |
| Syrups, juices (bought or made) | status + `opened_on` or made-on | Home-made simple syrup is an item like any other, with a date. |
| Mixers (soda, tonic, ginger beer), bottled water | status, or `count` of cans or bottles | Sodas and water are also served as they are (§4a); a can handed to a guest lowers the count like one poured into a drink. |
| Fresh (lemons, limes, mint) | `bought_on`, `count` optional | "Bought limes" is one tap. Flagged when the window has passed. |
| Dairy and egg | status + date | |

- **Quick update.** The Bar screen is built for a 20-second sweep: each item is a row with have / low / out, and nothing else needs opening. With several bars, the sweep is one bar at a time, with the shared items in a group of their own.
- **Out** offers "add to the shopping list" (§8a); **low** does the same when a setting says so (off from the start). Not offered while an unopened spare is left.
- **Freshness windows** ship as defaults per ingredient and are editable (§6b). They are a hint, not food-safety advice, and the panel says so.

### 6a. How much is left in a bottle

For those who want it, and never asked of anyone else. A bottle with a `size_ml` can have its amount set in three ways, all filling in the same `remaining_ml`:

- **Typed**, in the household's unit.
- **By eye.** A slider on a drawing of a bottle, in tenths.
- **Weighed.** Put the open bottle on a scale and enter what it shows.

**From weight to amount.** The empty bottle's weight is taken off, and the rest is turned into ml. The empty weight varies by brand, so Swizzle learns it, in one of two ways:

- **Weigh it new.** An unopened bottle's weight (`full_g`), less its size × the ingredient's `density`, gives the empty weight. This is the easy way, and the one the panel suggests when a bottle is added with its size.
- **Weigh it empty** (`empty_g`), when one runs out.

With both weights known, the amount is simply how far between them the bottle is, and no density is needed. The weights are remembered for the next bottle with the same ingredient, label and size.

- **Density.** Spirits are a little lighter than water (about 0.95 g per ml at 40 %), syrups and sweet liqueurs heavier. Defaults ship per ingredient and are editable. See the table below.
- **Like with like.** Pourers and caps weigh something: weigh the bottle the same way each time. The panel says so once, where the weight is entered.
- **A weight that can't be right** (under the empty bottle, over the full one) is questioned, not saved. An empty bottle offers *out*.
- **Between weighings**, logged pours lower the amount as usual, and the next weighing corrects it.
- **A scale in Home Assistant.** Pick a weight sensor in Settings and the weighing form gets a "read the scale" button. The sensor's own unit (g, kg, oz, lb) is converted. Nothing is read until the user taps it.

Settled while building it (Phase 4):

- **Counted or measured, not both.** Something with a `count` has no `remaining_ml`: clear the count first. It can have a `size_ml`, which is then the size of each.
- **What a drink takes.** Of a measured bottle, what the recipe says; a top up counts as 60 ml. When the open bottle is finished the next spare is opened, and with none left the item is out. Of counted beer and mixers, as many whole ones as it takes when each is 500 ml or less, and one for each drink when no size is given. A bigger bottle does for several drinks, so it isn't counted down. Counted limes and eggs aren't either.
- **Nothing left is out,** and what is marked out has nothing left. Bought again, a tracked bottle starts full.
- **The size** is written in ml or cl, as on the bottle, also in a household that measures in ounces.
- **What is questioned:** a weight more than 5 g outside what is possible. When the empty weight was worked out from the density, 3 % of the contents is allowed instead, since the density is a figure for the kind, not for this bottle. An empty bottle over 500 g plus 2 g for each ml it holds is not believed, nor two weights that would make the contents lighter than 0.75 or heavier than 1.5 g per ml.
- **Remembered weights** need a label: without one, the next bottle can be any brand.

**The densities** (g per ml, at about 20 °C). The user's own figure goes first, then the nearest built-in one up the tree, then the kind's.

| What | Figure | Source |
|---|---|---|
| Spirits | by strength: 0.948 at 40 % | Ethanol and water at 20 °C, Lange's Handbook of Chemistry (10th ed.) as given on Wikipedia's ethanol data page; checked against Engineering ToolBox and the FAO |
| Dry, sweet and other vermouth | 1.01, 1.05, 1.03 | FAO/INFOODS Density Database 2.0; "other" is between the two |
| Sherry, fino, port, dessert wine, wine | 1.00, 0.99, 1.03, 1.03, 1.00 | FAO/INFOODS |
| Beer and cider, juice, mixers, cola | 1.01, 1.04, 1.02, 1.04 | FAO/INFOODS |
| Cherry liqueur, advocaat, liqueurs in general | 1.12, 1.09, 1.07 | FAO/INFOODS (liqueurs range from 1.03 to 1.15) |
| Simple syrup 1:1, rich syrup 2:1 | 1.23, 1.33 | Sucrose tables: Engineering ToolBox, and Brewer's Friend's Brix formula |
| Grenadine, maple syrup, lime cordial | 1.18, 1.32, 1.10 | FAO/INFOODS; one other page says 1.29 for grenadine |
| Orange liqueur 1.04, cognac orange 1.03, blue curaçao 1.07, bitter aperitif 1.06, green Chartreuse 1.00, Bénédictine 1.07, herbal bitter 1.01, crème de cassis 1.12, raspberry 1.13, apricot 1.04, melon 1.09, banana 1.08, sloe gin 1.03, crème de cacao 1.12, crème de menthe 1.10, coffee 1.10, amaretto 1.08, hazelnut 1.07, coconut 1.04, sambuca 1.09, cream liqueur 1.05, limoncello 1.08 | as listed | **Less sure:** bartenders' tables (goodcocktails.com, drinksworld.com) that name no source of their own |
| Aperol, amari, yellow Chartreuse, Galliano, Drambuie, Licor 43, maraschino, crème de mûre, peach, passion fruit, Pimm's, elderflower, violet, ginger, allspice, falernum, Swedish punsch, bianco vermouth, aromatised wines, other sherries, madeira, marsala, sake, agave, honey and other syrups, orgeat, cordials, purées | their kind's, or the nearest one up the tree | **Not confirmed.** Weigh the bottle both full and empty and no density is needed |

### 6b. How long things keep

Built in Phase 6. Nothing here stops anybody from using anything (Q8).

- **The window** is the ingredient's `fresh_days`: what the user said, or what is built in, whichever is nearest in the tree, the user's first at each step; else the kind's. 0 says that it keeps, and stops the search. Without any, there is no window: spirits, liqueurs without cream, bitters, beer, soft drinks and most of the pantry.
- **What it counts from.** The day it was **opened**, or made at home, for what comes in a bottle, a carton or a jar. The day it was **bought** for fresh fruit and herbs, and for eggs. Without that day there is no telling, and Swizzle says nothing. An unopened bottle is not past anything.
- **`best_before`** counts for everything, opened or not. When there is both, the first of the two days counts.
- **Past its best** from the day after its last good day. **Close to it** when no more than a third of the window is left, at least 1 day and at most 14; and for something that has a `best_before` but no window, 14 days before it.
- **What is marked out** is neither, also when there is an unopened spare.
- **One tap.** In the Bar and on the item's page, whatever has a window but not the day it counts from has a button: "Opened today", "Bought today", and "Opened or made today" for syrups and juices. What is past its best or close to it has the same button, for a new one; when there is a spare, it is "Opened a new one". What only has a `best_before` and no window, such as a beer, has no button: its day is on the label. The tap can be undone. Fresh things are noted as bought today when they are added to a bar, and can be corrected.
- **Bought or opened again** clears an old `best_before`, which was on the last one, except when a spare is opened.
- **Midnight.** A day can pass without anything being changed, so the panel, the sensors and the cards are told when it does, in the home's time zone.
- **Editing.** On an item's page, under its dates: how many days, "it keeps", or back to Swizzle's own figure. It is said of the ingredient, so it holds for every bottle of it. The user's own ingredients have it with their other fields in Settings too.
- **Made at home:** what was made with a homemade recipe keeps as long as that says (§6d).

**The defaults**, in days, for something kept cold and closed. They were checked on 2026-12-30 against the sources named; where those differ, the cautious end or the middle was taken.

| What | Days | Source |
|---|---|---|
| Vermouth | 60 | Cook's Illustrated (two months at most); VinePair and Tasting Table (one to three) |
| Aromatised wines (Lillet, Cocchi) | 30 | Tasting Table (three to four weeks) |
| Fino sherry; amontillado and others; oloroso | 7; 21; 42 | Difford's Guide; EuroCave, after George Sandeman |
| Port: ruby and others; tawny | 28; 42 | Decanter; Wine.com |
| Madeira, marsala | 180 | Decanter ("months") |
| Wine; sparkling; dessert | 4; 2; 7 | Healthline; Decanter; Wine Folly |
| Sake | 14 | Food Republic; Sake Street (one to two weeks) |
| Cream liqueurs | 180 | Trade press on Baileys (six months, kept cold); the maker counts 24 months from bottling |
| Simple syrup 1:1; rich 2:1 | 21; 90 | Alcademics, Tasting Table, MasterClass (two weeks to a month; up to six months) |
| Grenadine; orgeat | 30; 14 | Several published recipes; America's Test Kitchen gives orgeat a month |
| Lemon and lime juice; other juice | 3; 6 | Food Republic; Ohio State University Extension HYG-5403 |
| Lemons, limes, oranges, grapefruit | 14 | Clemson Cooperative Extension HGIC 3522 (2 weeks); Ohio State (3) |
| Berries; pineapple; bananas; peaches | 3; 3; 3; 4 | Clemson; Ohio State |
| Apples; celery, chili, melon | 28; 7 | Clemson; Ohio State |
| Mint and basil; rosemary and thyme | 7; 14 | Whirlpool, Food Network (one to two weeks) |
| Eggs, from when they were bought | 28 | Clemson (3 to 5 weeks); Ohio State (3 to 4) |
| Egg white and yolk; milk; cream; butter | 3; 5; 7; 14 | Ohio State; Clemson |
| Cream of coconut, coconut milk | 7 | The Takeout, MasterClass on coconut milk (5 to 10) |
| White port, PX sherry, mulled wine, alcohol-free wine, advocaat, honey and flavoured syrups, cordials, purées, cucumber, ginger, passion fruit | their kind's, or like the nearest thing above | **Not confirmed.** What the label says goes first |
| Maple and agave syrup | they keep | **Not confirmed** |

### 6c. How cold it is (added 2026-12-31)

A place, such as the fridge, can be given a temperature sensor that Home Assistant already has. Swizzle then says how cold it is where a thing stands, and whether that suits it. Without a sensor nothing here is seen.

**The sensor**

- **Picked in Settings**, at the place. Only sensors with the device class `temperature` can be. It is kept as `sensor` on the place.
- **A place is one spot.** The list of places is the household's, so a "Fridge" that two bars use is one place with one sensor. Two fridges need a place each ("Kitchen fridge", "Patio fridge"). Settings says so when things from more than one bar stand in a place that has a sensor. A sensor for each bar and place was weighed and left out: it is a second list to keep, for something a name does.
- **It measures the air, not the bottle.** The item's page says so, and that what was just put in isn't that cold yet. Swizzle doesn't guess how far along a bottle is.
- **Nothing rather than an old figure.** A sensor that is gone, unavailable or unknown, that shows no number, or that hasn't been heard from for 24 hours says nothing, and then neither does Swizzle. A day is long on purpose: some sensors only report when the figure changes, and a good freezer can stand still for hours.
- **Live.** The server reads the sensors and sends each place's temperature on a subscription of its own (`swizzle/temperatures`), only when one has changed by a tenth of a degree or has gone silent. Nothing is written to storage, Swizzle's other data isn't sent again, and only the figure on the screen is redrawn.

**Where it is shown.** In whole degrees, in the unit Home Assistant uses (§9).

| Where | What |
|---|---|
| An item's page | The temperature where it stands, whether it suits it, and the range |
| Bar and a place's page | The place's temperature by its name; on each row of what is served as it is, the temperature, with a word when it is too cold or too warm |
| Tonight | The same on what is served as it is, where it stands |
| Settings | The temperature by each place |
| A batch, and the form for making one | The advice of §7d for the place's temperature, which is named in it |

**What it says.** For what is served as it is (§4a) and has a range:

| The air is | It says |
|---|---|
| Within the range, or 1 °C outside it | Just right |
| Up to 5 °C below; more | A little cold; Too cold. Take it out a while before |
| Up to 5 °C above; more | A little warm; Too warm. Chill it first |
| 2 °C or more below where it begins to freeze | It can freeze here |

- **No minutes.** "Take it out 15 minutes before" was the first idea. How fast a bottle warms depends on its size, the room and the glass, and no source with figures for it was found (Wine Spectator only says up to half an hour for a red). So it says "a while before".
- **Freezing** goes by the strength, with the table in §7d. What isn't known has no such warning.
- Anything else, such as gin in the freezer, shows the temperature alone.

**The range** is the ingredient's `serve_c`, whichever is nearest in the tree, the household's first at each step, as with density and glass. It is changed on the item's page, like how long it keeps (§6b), in Home Assistant's unit, and holds for every bottle of it. It can be put back to Swizzle's own.

**The defaults**, in °C, read on 2026-12-31. Those in °F were converted and rounded to whole degrees. Where the sources differ, the range spans the nearest of them or takes the middle.

| What | °C | Source |
|---|---|---|
| Beer, when nothing more is known | 3–13 | American Homebrewers Association (AHA), after Randy Mosher |
| Lager, pilsner, kölsch | 4–7 | Craft Beer & Brewing (CBB); CraftBeer.com (CB) |
| Dark lager | 7–10 | AHA; CB on schwarzbier |
| Ale: pale ale, IPA, saison | 7–13 | CB (7–13; IPA 10–13); AHA and CBB (7–10) |
| Bitter; brown ale; dubbel; quadrupel | 10–13 | CB; CBB on bitter; AHA on dubbel |
| Tripel | 4–7 | AHA; CB |
| Belgian strong ale | 7–13 | **Sources differ:** CB 4–7 for the golden, CBB 13–16. The middle |
| Wheat beer; sour beer | 4–10 | AHA; CB. CBB has sour beer at 10–13 |
| Porter, stout | 7–13 | AHA; CBB (7–10); CB (10–13) |
| Imperial stout, barley wine | 10–16 | CB (10–13); CBB (13–16) |
| Red wine | 13–18 | Vinetur; Wine Folly |
| Cabernet Sauvignon, Merlot, Syrah, Rioja, Malbec, Sangiovese, Nebbiolo | 15–18 | Vinetur on medium and full reds; Wine Spectator; Liebherr |
| Pinot Noir | 13–16 | Vinetur on light reds; Liebherr (16) |
| Gamay | 12–15 | Wine Folly on light reds; Wine Spectator on Beaujolais (10–16) |
| White wine | 7–13 | Vinetur, from light to full |
| Riesling, Sauvignon Blanc, Pinot Grigio | 7–10 | Vinetur on light whites; Liebherr |
| Chardonnay | 10–13 | Vinetur on full whites; Wine Spectator (10–16) |
| Rosé | 7–12 | Wine Folly; Vinetur (7–10) |
| Sparkling wine | 6–10 | Vinetur; Wine Spectator (4–10) |
| Champagne | 8–10 | Comité Champagne |
| Cava | 8–10 | D.O. Cava |
| Prosecco | 6–8 | Prosecco DOC consortium |
| Dessert wine | 6–8 | Vinetur; Wine Spectator (4–10) |
| Sake | 8–25 | Japan Sake and Shochu Makers Association: chilled 8–15, at room temperature 15–25 |
| Sherry; fino; amontillado and oloroso; PX | 5–14; 5–9; 12–14; 12–14 | Consejo Regulador (fino 5–7, aged 12–14); IWFS (fino 7–9); Vinetur on PX |
| Port; ruby; tawny; white | 10–16; 12–16; 10–14; 6–10 | Instituto dos Vinhos do Douro e do Porto |
| Vermouth; sweet; dry; bianco | 6–14; 12–14; 6–12; 8–12 | 9Colonne on Italian vermouth |
| Madeira | 10–16 | Laithwaites: dry 10–13, sweet 13–16 |
| Cola, tonic, soda water and other sodas | 3–6 | AoFrio, a maker of drinks coolers (3–5); Pizza Today (4–6) |

**No source was found** for cider, alcohol-free wine, aromatised wines such as Lillet, marsala, and still and sparkling water. They have no range, and show the temperature alone until the household gives one. Mulled wine has none either: it is served hot. Märzen, altbier and alcohol-free beer have no figure of their own and follow what is above them in the tree.

**For automations** (§8): `sensor.swizzle_too_warm`, how many things that are served as they are stand too warm. The place's temperature isn't repeated: it is an entity already.

**Guests** (§7b): a choice when the page is started, off to begin with, shows the temperature on what is served as it is. Only while it is just right, only the figure, and never which sensor or place it is from.

**Stored:** `sensor` on a place, `serve_c` on an ingredient of the household's own and on a changed built-in one. Stored data version 16. The steps for 15, 16 and 17 don't depend on each other, and what 16 adds is filled in at every start, so it holds whichever is installed first. A temperature is never stored.

### 6d. Homemade things (Phase 12, added 2027-01-01)

A syrup, a cordial or an infusion the household makes itself: what goes in, how much it makes, how it is made, and how long it keeps.

**Apart from "made from".** `from` (§5, rule 3) says what counts as on hand although it isn't there, because it takes a minute or two while the guest waits. A homemade recipe is about making a bottle for later, and changes nothing in what counts: a bag of sugar and a piece of ginger don't make ginger syrup be there. Plain syrups have both. So nothing in Tonight changes on account of this part.

**The recipe** is a field of the ingredient, `homemade`: `lines` (each an `ingredient_id`, an `amount` and a `unit`), `makes_ml`, `steps`, and `fresh_days` (how long it keeps when made at home; empty: as the ingredient does). Any ingredient can have one, built in or the household's own, and it isn't passed down the tree. Not itself among its lines. An ingredient that is used in one can't be deleted.

- **Units** are those of a drink, without "top up" and "rinse", and with **grams**: sugar, fruit and nuts are weighed. Grams are shown as grams everywhere, with ounces after them where the household weighs in ounces; an ounce alone would be taken for the bar's.
- **Built in** for the syrups that are usually made at home (the table below). They are in the built-in file, with their steps as keys and not as text, so that they are in every language. The household can write its own in their place, which is kept with what it changed on built-ins (§3), and go back to Swizzle's.
- **The household's own steps** are text, one step to a line.
- **Where:** on the ingredient's page, as "Make it at home", with a choice of half, once, twice or three times the recipe. Where there is none yet, writing one is offered for the household's own ingredients and for the kinds that are made at home (not for a built-in spirit, wine or fruit). The Ingredients page can be narrowed to what has a recipe. An infusion is an ingredient of the household's own, under what it is closest to and marked as flavoured, with a recipe written on its page.
- **When a recipe is shared** (§11a) the household's own ingredients go along without their homemade recipes, since those can speak of still others. A backup has them.

**Made today.** One button under the recipe, with how much it was (what the recipe makes, unless changed) and which bottle it goes in: one that is in the bar already, or a new one. Then:

- The item is *have*, opened today, holds that amount and is that size, is marked `homemade`, and what was printed on the last one (`best_before`, `bought_on`) is forgotten. Without spares only: a bought bottle standing unopened is another thing, so an item with spares isn't offered.
- **What went in is taken once from the bottles that are kept track of,** as for a batch (§7d): half a litre of tequila for an infusion lowers the tequila. What isn't measured isn't touched.
- **Undo** puts all of it back, for as long as the message with the button stands there. What to put back is kept in memory only, for the last twenty. It is no pour, so it isn't in the log.
- **Freshness** (§6b) counts from that day, with the recipe's `fresh_days`: homemade grenadine keeps two weeks, bought a month. What the user said of the ingredient goes before Swizzle's recipe, and the user's own recipe before both. Buying it again, or opening a spare, makes it a bought one again.

**The built-in recipes** were checked on 2027-01-01 against the sources named, and written anew. The proportions are theirs or between theirs; for how long they keep, the cautious end or the middle was taken, without alcohol added. Sugar in grams, liquids in ml.

| What | Made of | Makes | Keeps (days) | Sources |
|---|---|---|---|---|
| Simple syrup | 200 sugar, 200 water | 325 | 21 | Alcademics, Feast + West (a month) |
| Rich simple syrup | 400 sugar, 200 water | 450 | 90 | Feast + West (3 to 6 months), Alcademics (6) |
| Demerara syrup | 200 demerara sugar, 200 water | 325 | 21 | Feast + West, Peel with Zeal (a month) |
| Honey syrup | 200 honey, 200 water (both ml) | 400 | 14 | Cake 'n Knife (1:1, a month), Difford's Guide (3:1, a few days) |
| Ginger syrup | 100 ginger, 200 sugar, 250 water | 325 | 14 | Feast + West (1 to 2 weeks), America's Test Kitchen (a month) |
| Cinnamon syrup | 4 sticks, 200 sugar, 200 water | 300 | 14 | Cocktail Society (2 to 3 weeks), Punch (2) |
| Vanilla syrup | 200 sugar, 200 water, 2 tsp extract | 325 | 14 | Feast + West (a month, more extract), Tales of the Cocktail (2 weeks for flavoured syrups). **The amount of extract rests on one source** |
| Raspberry syrup | 250 raspberries, 200 sugar, 100 water | 300 | 10 | Feast + West, A Communal Table (1 to 2 weeks) |
| Mint syrup | 200 sugar, 200 water, 40 leaves | 325 | 7 | Feast + West (1 week), Saveur (3) |
| Grenadine | 200 pomegranate juice, 200 sugar | 325 | 14 | Punch (2 weeks), America's Test Kitchen (a month) |
| Orgeat | 150 almonds, 350 water, 200 sugar, 1 tsp orange flower water | 350 | 14 | Punch (2 weeks), Tasting Table (longer, with vodka) |
| Passion fruit syrup | 6 passion fruits, 200 sugar, 200 water | 325 | 14 | Cocktail Society (2 to 3 weeks), Feast + West (a month) |
| Lime cordial | 8 limes, 250 of their juice, 200 sugar | 350 | 10 | Saveur (10 days), Love and Olive Oil (2 weeks to a month) |

Not built in: elderflower cordial (flowers that are picked in June, and citric acid, which isn't an ingredient here), agave and maple syrup (nobody makes them at home).

---

## 7. The panel (screens)

- **Tonight** — the first screen. Ready now, ready with a swap, ready if you fetch something, and one short. Every version that can be made is a row of its own (2027-01-01), under its own state, the house version first and the others right after it; before that a drink was there once, in its most ready version. "Missing one ingredient" goes by versions already. With several bars, it is for one bar, picked at the top and remembered on each device; if that bar is put away, the first one in use is shown. Filters: base spirit, family, occasion (§4), strong or light, non-alcoholic, favourites, not made yet. A "surprise me" pick among the ready ones. What is served as it is (§4a) comes after the drinks, in groups of its own (Beer and cider; Wine, with fortified wine; Soft drinks and water, with juice and tap water; Other), each of which can be folded away, remembered on the device. Something at another bar is listed as something to fetch, unless the same thing is here. What is on the Want to make list comes first and is marked. Light is under 15 %, strong 15 % and up. Favourites are the viewer's own, and are versions (§10); not made yet means by nobody in the household. "Use these first" (§7c) is at the top when there is something in it, and above it what guests have asked for (§7b).
- **Drinks** — every drink, with search (name, alias, a version's name, ingredient) and the same filters. What is typed finds versions too, each on a row of its own that opens that version: a drink's name finds all of its versions. A brand or a bottle finds what it can go in, under a heading of its own ("With Patrón Silver"): every version with a line that it counts for by the tree (§5), those that can be made first. It looks among the bottles in the bars and the well-known names (`aliases`), from three letters, and shows at most three of them; what is already found by name isn't said twice. Each row shows its state, at the bar picked in Tonight (the same choice as on the Bar screen).
- **A drink** — its photos, versions as tabs, the house version first; the photos of the version being looked at, under the tabs (§4), and those of the drink as a whole further down, each with a button that says which of the two it adds to; the difference from the version it is based on; the glass (§4b); riffs and what it is a riff of; its state, and at each line what is missing, at another bar, another bottle than the one named, or made on the spot; what is missing has **Have it**, which opens the form for adding it to the bar looked at, filled in as far as is known (or the form of the one that had run out there), and comes back to the drink once saved. The same is on Make and on each row of "buy next"; "More like this" (§7c); past pours. Buttons: Make, Want to make, New version, Set as house version.
- **Make** — the recipe in large type for a tablet or a phone propped on the bar: amounts, method, glass (§4b), ice, garnish, and the tools it takes (§4). A servings control (×1, ×2, ×4…) and a unit switch. **Made it** logs the pour at the bar picked in Tonight, so tracked amounts are lowered on the right bottle.
- **Ingredients** (added 2026-12-30) — every ingredient, the built-in ones and the household's own, under their kinds and in the tree, with a search that also finds the well-known names on bottles. It can be narrowed to what is at home or to the household's own. It is a page below Bar rather than a tab: the tabs are seven already, which is more than a phone shows at once, and this is looked up now and then, not every evening. The Bar tab links to it, and an ingredient's name leads to its page on a drink's page, an item's page and in "buy next", and so does its picture there; not in Make, where a stray tap would lose the recipe.
  **An ingredient's page:** its picture, large (§4c), what it is a kind of, the well-known names, what else counts as it (§5: what is below it in the tree, what it can be made from, and the swaps the household allows; what is flavoured stands apart, since it doesn't count), what there is of it and at which bar, a button for adding it to a bar, and the drinks that can use it, garnish included, those that can be made first and then those that lack the least. A drink that asks for something else that this counts for, or that is made from it, says what.
  **One of the household's own** can be added here without putting it in a bar. It is changed and deleted on its page, which is also where its photos are. Built-in ingredients can't be changed there.
- **Bar** — one bar's items by kind or by location, the quick status rows of §6, what is low, out or past its best. With several bars: a picker, a view of everything at once with each item's bar, and moving an item, or one bottle of it, to another bar or sharing it. A bar that is put away is listed last, marked as such. An item's own page begins with its picture (§4c), its name and have / low / out, which work at once; the rest of it is a form. A location has a page too: what stands there, at every bar in use, with the same three buttons. Both are what a label opens (§7c).
- **Shopping** — for all bars together: what is out, at which bar, and whether another bar has it, with a button for having bought it, plus "buy next" (§5): what would open up the most. Once a list is picked (§8a), each row of both can be added to it, and what is ticked off there comes at the top: what is back in the bar, with Undo, and what Swizzle has to ask about.
- **Log** — pours, newest first; filter by drink, by what was served as it is, person, rating (the average of a pour's ratings, or not rated by the viewer). A pour has a page of its own for stars, photos, notes and corrections, and logging a drink opens it. What is served as it is can also be logged from its row in Tonight, a bottle or can of beer and a glass of anything else, without leaving the list. At the top are the links to Stats and, in December, to Your year (§7c).
- **Want to make** and **Stats** — §7c.
- **Collections** (added 2026-12-31, §4) — the list of them, each with how many of its drinks can be made now. Pages below Drinks rather than a tab, for the reason Ingredients is one below Bar; Drinks links to it.
  **A collection's page:** its note, its drinks in their order, each with its state at the bar picked in Tonight, which can be changed there, and a search that adds a drink. Buttons: Edit (its name, its note, the order, and taking drinks out), Make a menu from this, Delete.
  **On a drink's page** are the collections it is in, and a button that puts it in one, takes it out, or starts a new one with it.
  **As a filter** it is beside the others in Tonight and Drinks, once there is a collection.
- **Menus** — build a menu, for one bar or any (§4); print it (§7c); see what it needs that the bar picked lacks; scale it for a number of guests. The same screen has the evenings and the blind tests (§7c).
  **For guests:** a number of guests gives one of each drink for everybody, and the number of each can be changed. Swizzle then adds up what all of it takes, as for a prepared evening (§7e, *What to buy*). The numbers aren't kept; those of a prepared evening are.
  **At the top is Prepare an evening** (§7e), with the ones that are prepared.
- **Settings** — labels (§7c), the guest page (§7b), the phones that are told of orders (§8d), units, the shopping list entity and whether running low is offered to it too, the scale (§6a), bars, locations, a link to the household's own ingredients (they were changed here before they had pages) and the swaps it allows (§5), read-only users (§10), export and import (§11a).

Non-alcoholic drinks are first-class: their own filter and family, not an afterthought. Each version shows an estimated strength ("about 24 %"), worked out from the ingredients and the method's usual dilution, and labelled as an estimate.

### 7.1 How-to pages (Phase 12, added 2027-01-01)

Short pages on the techniques the steps of a recipe speak of: **shaking, dry shaking, stirring, muddling, a citrus twist, a rim, layering and floating, and clear measuring**. Each says in a line what it is for, then a few numbered steps, and a tip, in every language, written for this. Each has a picture, and names the tools it takes with theirs (§4e; added 2027-01-01, before that they were text only).

- **From a step.** The steps are worked out (§4, What you need), so each knows which page it belongs to: the step is followed by a small link with the technique's name. On a drink's page and on the Make screen; not on the printed card, the dashboard cards or the guest page. Make keeps its place, so back returns to the same drink, the same number of times over.
- **Only once.** Two steps about the same thing, such as the second half of a dry shake, have one link between them.
- **From Drinks,** as a list of all of them under "How to". Clear measuring has no step of its own, so it is in that list, and by the bar measure under "You need".
- The address is `/swizzle/drinks/howto`, and `/swizzle/drinks/howto/<id>` for one. The ids can be added to, not renamed.

### 7a. Dashboard cards

- **Tonight** — what can be made now, as a list or tiles, each version by itself as in the Tonight tab, and what is served as it is. This is the guest menu: on a wall tablet it is behind the tablet's HA login. Guests' own phones and TVs use the guest page (§7b).
- **Bar status** — past its best, low and out; each can be left out in the card's settings. Each row has the picture of the bottle or the ingredient (§4c), except on a card so narrow that it would leave no room for the name.
- **Use these first** (§7c) — what is close to its best-before day, and what to make with it.
- **A drink** — one recipe, e.g. the house drink of the week. The house version unless another is picked. Or it picks one by itself, a new one each day or each week (below).
- **A menu** — one saved menu, with what is makeable marked. It has the menu's order and `only_makeable`; what can't be made now is dimmed and says so, without saying what is missing, since guests see it. A menu that was deleted asks for another. Picking a menu that belongs to a bar (§4) in the card's settings picks that bar for the card too, unless it already has one of its own.

- **The evening** (added 2026-12-31) — the evening that is on at the bar: its name, since when, its menu, how much has been logged, the last three drinks made, and above those what guests have ordered. Orders show also when no evening is on, since a guest page can be on without one (§7b). When none is on it shows the next one that is prepared (§7e), from today on.

- **Drink of the day** (added 2027-01-01, Phase 12) — A drink, set to pick a new one each day, offered in the card picker under a name of its own, because nobody found that setting. It is the same card: the same settings, and a card made one way can be turned into the other there.
- **Buy next** (Phase 12) — what one purchase would open up (§5), the best first, with the drinks it is for.
- **In the freezer** (Phase 12) — the batches (§7d), and what stands in the freezer (below).
- **Want to make** (Phase 12) — what is open on that list (§7c), what can be made now first.
- **Last made** (Phase 12) — the latest from the log, with the day and the stars.

With several bars, each card's settings say which bar it is for, so the tablet at each bar shows its own. If that bar is put away, the card says so; if it was deleted, it asks for another. Without a bar, a card is for every bar in use and says where each thing is.

- **Ready at once:** Home Assistant loads the cards itself while Swizzle is set up. No resource to add by hand.
- **They only show,** all but The evening. A tap opens the drink or the item in the panel, where §10 decides what the user can change. So a read-only user sees the same cards.
- **The evening has buttons** (added 2026-12-31): each order has **Made it** and **Not this one**, as on Tonight (§7b), because the one who is mixing has both hands full and the tablet in front of them. Made it logs the drink, and Home Assistant's own line at the bottom of the screen says so, with Undo. Nothing else is changed from a card: starting and ending an evening stays in the panel and with the switch (§8d).
- **Its orders** are for those who may change what the household shares, as on Tonight: for a read-only user the queue isn't even asked for. Guests' first names are in it, so it is a card for the host, not for the guests' tablet; its settings say so, and the orders can be left out there. The queue is asked for only while such a card is on the page, and the names are kept in no other place.
- Tonight takes only what is ready without fetching anything, with or without a swap, which it names. A long list can be cut ("and 9 more", which opens Tonight), but never to leave out a single row. What is past its best isn't mentioned here, since the card is also the guests' menu; it is on the drink's card and in the panel.
- What is marked "Not on the guest menu" (§7b) is left out of Tonight's card and the menu card.
- **Tonight can be narrowed** (added 2026-12-31) to an occasion, a collection, what is without alcohol, and the viewer's own favourites, in any combination. So one dashboard can have a card for before dinner and one without alcohol. The title says which, except for a collection: guests aren't told that there are any (§4), so there the user writes a title. Favourites are those of the user who is signed in on that screen, and are versions (§10). What is served as it is goes by the same rule as in the Tonight tab: with a filter it is left out, except soft drinks when "without alcohol" is the only one. A collection that was deleted asks for another.
- **A drink that picks by itself** (added 2026-12-31) takes one of those that can be made now, a bottled one included, at the card's bar, narrowed the same way as Tonight. When none of them can be made it shows one of them all the same, with what is missing. Nothing is stored: the pick follows from the date and what there is to pick from, so two screens with the same settings show the same drink. It changes at midnight where the home is, or on Mondays; before that only when the drink can no longer be made, or when what there is to pick from changes. It isn't the same twice in a row while there is another. What is marked "Not on the guest menu" is never picked.
- All the cards on a page share one load of the data and follow changes together. One that finds no Swizzle says so.
- **Large** (added 2027-01-01) is a switch in every card's settings, for a tablet on the wall that is read from across the room: everything in the card, pictures and all, is about a third larger. Nothing is laid out another way, so a large card shows what the small one does.
- **Which place is a freezer** isn't stored: a place is a name and maybe a sensor (§6c). In the freezer takes the place that is called that, as Swizzle itself names it in any of its languages; the card's settings can name another place, or none. Without such a place it shows all the batches and is titled after them. With one, it shows the batches that stand there and those nobody has said the place of. What is marked out is left out.
- **Buy next is about the household,** not one bar (§5), so that card has no bar to pick. It has no buttons either: a tap opens the ingredient, where it can be put in the bar.
- **Last made shows who made it and for whom,** as the log does, so it is a card for the household, not for the guests' tablet; the card picker says so.

### 7b. The guest page

Tonight's drinks on a TV or tablet, and on the guests' own phones: scan a code, see the menu, get help choosing. No app, no account, no Home Assistant login.

**Made the same way as Vitola's guest page** (its spec, §13.6), so a host who runs both learns one thing and a guest sees one kind of page. There is still no shared library: the rules under "The same in both" are written into both specs in the same words, the code is written once and copied, and a change to those rules is made in both specs first. Swizzle's own are "What Swizzle shows" and one rule where it differs, "One at each bar".

#### The same in both (the guest page rules)

- **Off until a user starts it.** A user who may change what the household shares starts it (§10: a read-only user can't start or end it). Starting makes a link and a QR code. Starting again makes a new link, and the old one is dead.
- **It ends.** When the user ends it, or after a set time: 12 hours unless changed (3, 6, 12 or 24 hours). The end time is stored, so a restart neither ends it early nor keeps it alive. From then on the link gives the same 404 as a wrong one.
- **One at a time.** One guest page is live at a time. **Swizzle differs here** (since 2026-12-30): one at a time *at each bar*, see "One at each bar" below. Vitola keeps to one.
- **The link holds a long random code** that can't be guessed (128 random bits, URL-safe, so the QR code stays coarse enough to scan off a TV), compared in constant time. It is kept in the store and left out of exports.
- **One address shape in both products:** `/api/<domain>/guest/<code>` for the page, `…/<code>/data` for what it shows, `…/<code>/photo/<id>` for a picture. **It must be under `/api/`.** On a device that has opened Home Assistant before (the host's phone, a wall tablet), Home Assistant's own service worker answers every other path on the same address from its cache: a page that has ended would still open from the cached copy, and the data could be a day old. It leaves `/api/` alone (read in the frontend's `service-worker.ts` and `service-worker-navigation.ts`, 2026-12-30).
- **Pictures come through that address, never through Home Assistant's signed paths.** A signed path can't be withdrawn before it runs out, so End would not cut it off.
- **The QR code is drawn by the integration's own code.** No outside service, no library fetched when the page opens. One small encoder, written once and copied.
- **Two layouts of one page.** Large, for a TV or tablet, with the QR code in a corner so guests scan it off the screen; and one for phones. The page picks by screen size, and the large one can be asked for in the link.
- **It follows the house while it is open.** The page asks again every 15 seconds; there is no open connection, because Home Assistant's own needs a login.
- **Guests only look,** unless the host lets them send something in (below). The page itself changes nothing. What it shows comes from its own small answer on the server, built from a fixed list of fields, so a new field elsewhere never reaches it by accident; a test fails when one does.
- **Kept safe.** Wrong and ended codes get the same 404. Requests are limited per address. The page loads nothing from outside, is marked not to be indexed or cached, and sends no referrer.
- **A restore ends it.** Restoring a backup ends a running guest page and leaves the remote address not allowed, so an edited backup file can't open the page to the internet. Adding single things from a file does neither.
- **Which address.** The code uses Home Assistant's local address by default, so guests must be on a network that reaches it. Many guest networks are set up not to, and the panel says so where the page is started. Using the remote address instead means the page can be reached from the internet while the link lives; only an admin can allow that, once, in Settings, where this is spelled out. A page on the local address is also refused when it is asked for from outside the home, whatever address was used to reach it, as far as Home Assistant can tell: behind a proxy or tunnel that doesn't pass on the visitor's address, everyone looks as if they were at home.
- **Language.** The phone's own language when the integration has it, else English.
- **On a TV.** Any TV with a web browser. A long link is no fun to type with a remote, so the TV opens the short address `/api/<domain>/tv`, which shows a short code; the host types that code in the panel, and the TV gets the page. The host lets the screen in, so the short code is not a way in that can be guessed. The short code lives 10 minutes, and the TV asks every few seconds whether it has been let in. Only a few short codes wait at a time: 3 for one address and 30 in all. The address answers only while a guest page is live.
- **Behind a login it is a dashboard card instead.** A wall tablet that is signed in to Home Assistant shows the same menu as a card (below), with no link at all.
- **Guests sending something in has its own switch,** off by default: limits on how many a phone and an evening can send, an optional first name, a queue the host sees, cleared when the page ends, and nothing from it kept unless the host makes it a record of their own.
- **How it is sent** (settled 2026-12-30, Swizzle's Phase 8). One address, `POST …/<code>/send`, with a small piece of JSON; 404 like everything else when nothing can be sent. It must say it is JSON, be at most 2 KB, and hold only what the product knows. At most 120 a minute from one address, since a whole party can share one. A phone makes up a random id for itself for as long as its tab is open and sends it as the header `X-Guest`, so that it can see what it sent and be held to a number. It says nothing about the phone, and one who makes up new ones is stopped by the limit on the queue as a whole.
- **A queue with names in it is kept in memory only,** never in a file, so nothing has to be cleaned up and a restart of Home Assistant empties it. The panel asks for it over HTTP, as it does for the link, because what goes over the websocket can end up in Home Assistant's log.
- **The other product's page.** Each integration's guest page is found by the other at run time, under `<domain>_guest_page` in Home Assistant's own memory. It answers `links()` (its link, or nothing when no page is on), `status()` (`running`, `remote`) and `facts(language)` (what is on its live page, as plain facts). Nothing else is used, and whatever goes wrong there counts as no page. A guest who couldn't open the other page from where they are isn't given its link.
- **Words.** The thing is "the guest page"; it is started and ended; guests "scan the code".

#### One at each bar

Decided 2026-12-30. Each bar can have a guest page of its own, and they can be on at the same time.

**Why Swizzle differs from Vitola.** What a guest can have depends on where they stand: each bar has bottles, a menu and somebody making drinks of its own, and an order has to reach that bar. Two bars in use at one party is what several bars are for. A cigar is carried to the guest from whichever humidor it is in, so one page is enough for a house there.

- **Each is a page of its own:** its menu, link, QR code, end, options, short codes for TVs, queue of orders and blind test. Everything under "The same in both" holds for each of them.
- **Starting one at a bar replaces the page at that bar** and no other. Ending one, or its time running out, leaves the others alone.
- **A guest of one page is told nothing of another:** neither where it is nor what is on it. (One thing can be noticed: the address a TV opens is the same for all pages and answers while any is on, so it can still answer after somebody's own page has ended. It says no more than that some page is on.) A link shows, takes orders for and scores only its own page; an order's or a test's id from another page is as wrong as one that never was. The limits on orders are counted for each page, so a crowd at one bar can't fill the queue of the other. The panel shows the household all of them.
- **A TV** gets its short code before anyone has said which page it is for: `/api/swizzle/tv` answers while any page is on that can be reached from where the TV is. The host types the code at the page it is to show. A code that is waiting stays good when one page ends and another is still on.
- **The page ends when its bar is put away or deleted,** since there is nothing left to serve there (before, it stayed on and was empty). The panel says so before it does either. When its *menu* is deleted, it stays on and is empty until the host ends it or starts another.
- **A phone that has been at both** has an id of its own for each, and finds its orders on both.
- **Vitola's page has room for one link** and asks for no bar (`links()`, `status()` and `facts()` below are as they were). It is told of the only page that is on. When several are, it is told of the one that has the link to Vitola on, and of none when that is none or more than one of them: a guest would otherwise end up on another bar's page by way of the cigars. Every page of Swizzle's can link to Vitola's.
- **In the panel** the guest page screen has the bars at the top when several are in use, each saying whether its page is on. Settings says at which bars one is.
- **Home Assistant** has two entities for each bar about it: whether its page is live, and how many orders wait (§8d). Never the address, a code or a name.
- **A page that is on while Swizzle is updated** to this goes on at its bar, with the same link, end and options.

#### What Swizzle shows

- **Starting it.** Tonight → "Guest page" (and Settings). Pick a saved menu, or "whatever can be made", at which bar when there are several, and how long. The panel then shows the QR code, the link, "Open the large view", when it ends, and End.
- **The menu.** One entry per drink: name, the picture that stands for the drink (§4, Version; a studio picture, §4d, is one too), or the drawing of its glass (§4b) when there is none, ingredients, glass, estimated strength, and whether it is non-alcoholic. Beer, wine and whatever else is served as it is (§4a) have groups of their own: name, producer, style, vintage, strength, how it can be served (`ways`, §4a), glass, and the item's photo, else its ingredient's photo or picture (§4c), else the glass. Soft drinks and water are a group too: the name, and that it is without alcohol. The host can leave these groups out. It follows the bar: a drink that can no longer be made is marked or drops off, as the host chose when starting.
- **Not on the menu.** A drink, or an item served as it is, can be marked "Not on the guest menu": the good bottle being saved. It is then left out of everything guests look at, also when a saved menu has it: the guest page, the cards Tonight and A menu (§7a), and a printed menu (§7c). In the panel it is where it always was.
- **The picker: "Help me choose".** Three questions, each skippable: with or without alcohol, how strong, and what kind (from the families of §4: sour, fizzy, stirred and strong…, a welcome drink, something before or after dinner (§4's occasions; brunch, summer and winter are the host's to think of when the menu is made, and are left out to keep the list short), or a beer, a wine or a soft drink). The answer is up to three drinks from the menu with one line of why. "Surprise me" picks one. It is worked out on the phone from the menu's data, and nothing is sent back.
- **How cold it is** (§6c), when the host picks it: the figure alone, on what is served as it is.
- **What guests never see.** The inventory (amounts, what is out or at which bar, and any label but those of what is served as it is and on the menu), the log and its photos, ratings, notes, who made a version, people, settings, or anything else in Home Assistant, such as which sensor a temperature is from.
- **Behind a login:** the Tonight and menu cards of §7a. The host's own card, with the orders, is The evening.
- **Stored:** `off_menu` on a drink or an item, and `guest_pages`: by bar, a record of the page that is on there (the code, when it started, who started it, when it ends, and Swizzle's `options` below), removed when it ends. The code is never in an entity, an event, a log or an export.

Settled while building it (Phase 7):

- **`options`** are `bar_id` (always one bar, which is also what tells the pages apart), `menu_id` (none: whatever can be made), `leave_out` (any of `beer`, `wine`, `soft`, `other` and `water`) and `drop` (what can no longer be made drops off instead of being marked), and since 2026-12-31 `cold` (show how cold it is, §6c).
- **Whatever can be made** is what Tonight has as ready or ready with a swap at that bar, each drink once, in its most ready version, and what is served as it is there. It is a list of what there is, so what runs out always drops off; marking it is for a saved menu, where the guest saw it before. A saved menu also takes what has to be fetched from another bar as something that can be made: the host put it there, and guests aren't told.
- **Ingredients** are those of the version that would be made, by name and without amounts. With a swap (§5) the name is of what stands in, since that is what ends up in the glass. A named bottle in a recipe is told as its ingredient. The garnish and notes aren't told, nor is the version's name, which can be a person's.
- **A studio picture** (§4d) goes through the guest address like a photo, as the small file, and only for a drink that is in that view. Its id there is `studio-` and the picture's name. The picture of an ingredient (§4c) goes the same way, for what is served as it is, as `ingredient-` and its name. The panel's own address for it isn't given to guests.
- **Strength** is the estimate in whole percent for a drink, and what the label says for the rest.
- **In the guest's language:** the built-in names are sent in the language the phone asks for. What the household named itself is as they wrote it.
- **A household setting, `guest_remote`,** says whether the page may be reached from outside. Only an admin changes it. It is never in an export, and putting back a backup (§11a) ends every page that is on and turns this off.

#### More for guests, each its own switch

All are off unless the host turns them on when starting a page, and are chosen then, like the rest of its options.

- **"I'd like this one".** A guest taps a drink, or anything served as it is (a beer, a wine, a soda, a glass of water), and may add a first name. It joins a queue on the Tonight screen; nothing is logged and no amount is lowered until the host confirms. Confirmed, it is made and logged as any other pour; a glass of tap water is only cleared from the queue (§4a). The name is not kept.
- **Blind tasting on phones** (§7c). Each guest scores the numbers on their own phone, and the reveal goes up on the large view.
- **The two guest pages can link to each other** (decided 2026-12-30: yes, optionally) when Swizzle's and Vitola's are both live in one house ("Cigars" on this one, "Drinks" on the other), so one code is enough for the evening. Off unless the host turns it on when starting a page, since one page then hands its guests the other's link. Offered only when the other integration is there with a live page; neither needs the other. When either page ends, the link to it goes.
- **Tonight's drinks in Vitola's picker.** With the pages linked, Vitola can offer the drinks, beers, wines and soft drinks on Swizzle's live menu when it asks what the guest is drinking. Swizzle gives plain facts only: name, families or style, main ingredient, estimated strength, and whether it is non-alcoholic. Vitola turns them into its own kinds.

Settled while building it (Phase 8):

- **`options`** has three more: `orders`, `blind` and `vitola` (the link to Vitola's page), each off by default.
- **Orders are taken on the phone layout only.** A TV can't be tapped, and a screen on the wall is nobody's.
- **What can be ordered** is what is on that page's menu at that moment and can be made or had: not what is marked as out, left out by the host or kept off the guest menu. One tap is one drink.
- **Limits, for each page:** 3 waiting for one phone, 20 from one phone while the page is on, 40 waiting in all and 300 while the page is on. A name is at most 30 characters, without line breaks or invisible characters, and is always shown as plain text.
- **The queue** is on Tonight, and on the dashboard card The evening (§7a), for everyone who may change what the household shares, whichever bar is looked at, and the menu tab for Tonight shows how many wait. Each order says what, for whom, when, and with several bars at which one, with **Made it** and **Not this one**; what is served as it is has **Served it**, and a glass of water **Done**. A drink opens its recipe, where **Made it** settles the order too. Read-only users don't see it.
- **Made it** logs one serving at the guest page's bar as the one who tapped it, with the version on the menu. The guest's name isn't put in the pour's "for", nor in the event; a host who wants it there writes it on the pour. It can be undone as any other pour can; the order doesn't come back.
- **The guest's phone** shows what it asked for until the page ends: waiting, ready, or not this time. To find it again when the tab was closed, the phone keeps an id it made up itself, a new one for each guest page. A waiting one can be taken back. As soon as an order leaves the queue its name is forgotten, and only what it was and how it went is remembered for the phone.
- **It ends with the page.** Ending, running out, starting another at that bar, and putting away or deleting the bar take that page's orders out of the queue. Restoring a backup, reloading Swizzle and restarting Home Assistant empty it.
- **One blind test is on a guest page at a time:** of those held at its bar, the one started last, for 24 hours at most, or that was revealed while the page was on. One that is set up later appears by itself. Scores can be changed until the reveal. Guests give no name with them: the test keeps them as "Guest 1", "Guest 2" and so on. At most 50 phones for one test.
- **What guests are told of a test:** its name, how many numbers, how many have scored, and their own scores. At the reveal, for each number: what it was, the average and how many scored it. For versions of a drink that includes the version's name, which guests are told nowhere else, since that is what the reveal is. Nobody's own scores are told.
- **The link to Vitola's page** is looked up each time a page asks, so it goes within 15 seconds of the other page ending. If Vitola starts another page while this one is still on, the link is to that one.
- **The facts** are a list, each with `type` (`drink` or `served`), `name`, `group` (`drink`, `beer`, `wine`, `soft`, `other`), `families`, `style`, `base` (built-in ingredient ids, general to specific), `abv` and `alcohol`. Those that `what_can_i_make` has too mean the same (§8c), with the same promise: added to, never renamed. Only what can be made or had now is in it, never what is left out or off the menu. Nothing when no page is on.

**Order of building.** Vitola is expected to build the guest page first (Swizzle's is Phase 7), and Swizzle copies it, including the QR encoder and its tests. How the code is split, the same in both specs:
- **The shared part** owns the code in the link, start, end and running out, the TV's short code, the limits, the headers, the page's frame, the QR code and the asking again. It keeps pages by *place*, a word only the product gives a meaning (`place(options)`; Swizzle's is the bar, and a product with one page has one place). A page's record holds the shared part's own fields and one `options` object that only the product reads (Swizzle's: `bar_id`, `menu_id`, which groups are left out, whether a drink that runs out is marked or drops off, and the three switches above).
- **The product supplies** these on the server: what a guest sees (`view(options, language)` → a title and the entries, each `{id, name, photo_id, …the product's fields}`, built only from the fixed list, and the thing the test checks), and a picture (`photo(options, photo_id)` → a file, or nothing when it isn't in the view); and since Phase 8 what happens to something a guest sends (`receive(options, visitor, what)` → an answer, or nothing when none is taken), what to clear when a page ends (`over(place)`), whose page it may link to (`other`, `links_other(options)`) and the plain facts (`facts(options, language)`). And two on the page: how one entry is drawn, and the picker's questions and how it chooses.
- **The shared part assumes nothing about an entry** beyond its id, name and picture. An entry may carry "unavailable", for a drink that has just run out.

### 7c. More from the bar and the log

Nine ideas carried over from Vitola on 2026-12-30, fitted to drinks. All are worked out from what Swizzle already has, on the user's own box: no AI, nothing fetched.

**Use these first.** What is about to go past its best, soonest first, each with the drinks that would use it: limes bought eight days ago, vermouth opened two months ago, beers close to their date. Drinks that are ready come first, and those that use up more than one thing before the others. Shown at the top of Tonight and as a dashboard card. An item can be dismissed until its next purchase or opening.

Settled while building it (Phase 6): it lists what is *close to* past its best (§6b), not what is past it. Swizzle doesn't push old eggs; those are in the Bar, on the Bar status card and in the sensor. It is about one bar and what is shared, as Tonight is, and in use only. Up to three drinks are named for each, those that can be made now without fetching first; a drink that would use it but is short of something isn't. A drink counts as using it when its recipe is poured or made from that very item, a garnish included. What is served as it is, such as a beer, is there without a drink. Dismissing is for the household and can be undone, at once or later on the item's page; a read-only user can't. In Tonight it is left out while a filter is on.

**More like this.** On a drink's page, up to five other drinks most like it, those that are ready first, each with a line of why ("same base, also bitter and stirred"). How alike two drinks are comes from their base spirit, families, shared ingredients (nearness in the tree counts) and tastes. A drink's tastes are its ingredients' `tastes`, weighed by amount. "Something like…" is also a filter in Tonight, and beers and wines are matched with each other the same way.

Settled while building it (Phase 7): each of the four counts from 0 to 1 and they are weighed 3 for the base, 3 for the families, 2 for the ingredients and 2 for the tastes; one that nothing is known about is left out of the sum. The base is the ingredient that gives the most of the alcohol, as in §8c, and nearness is how much of the way down the tree two ingredients share. Below half alike, a drink isn't shown. Each drink goes by its house version. A drink's own riffs, and what it is a riff of, have a place of their own on the page and aren't repeated. `tastes` are built in on the ingredients where they start in the tree and go down it, so the household's own ingredients have those of what they are under. What is served as it is is matched with what is on hand and in the same group, by style, tastes and strength (3, 2 and 1), on the item's page.

**Want to make.** One list for the household: drinks to try, and beers and wines to try, which can be just a name. Fields: `drink_id` or `text`, `note`, `done_on`; who added it is the record's `created_by`. A drink is on it once: adding it again when it is done puts it back. Deleting a drink takes it off. Read-only users see the list and can't change it (§10). "Buy next" puts purchases that make one of them ready first (§5), and Swizzle says when one becomes ready: a mark in Tonight and the event `swizzle_want_ready`. The event is sent once, when a drink on the list goes from ready at no bar to ready at one: not for one that was ready already when it was added or when Home Assistant started, and not for one that needs a fetch. It waits for ten quiet seconds, so a tap that is undone sends nothing. Until logging exists (Phase 4) it is ticked off by hand; then logging it does so.

**An evening with guests.** A record of one evening: `name`, `bar_id`, `menu_id`, `serves` (what the host serves that isn't on the menu, §7e), `started_at`, `ended_at`, `notes`, `photo_ids`. One that lies ahead is prepared as in §7e. While one is on, pours at that bar join it by themselves. Its page shows the menu, what was made and for whom (the pour's own "for"), ratings and photos. Starting one offers to start the guest page at that bar (§7b), and what a guest asks for there joins the evening once the host confirms it, still without keeping the guest's name. It never adds up drinks per person.

Settled while building it (Phase 7):

- **One at a time at a bar.** Two bars can each have one. An evening's times can be corrected, and one that has been can be put in afterwards; two at the same bar can't overlap, and none is in the future.
- **Which pours are in it** follows from the bar and the time alone: those made there from its start to its end. So a drink that was forgotten and is logged the next day joins it too, and changing the times or the bar changes what is in it. Deleting an evening leaves its pours in the log.
- **One that nobody ends** ends by itself 24 hours after it started.
- **What is deleted** stays readable: the evening keeps the name of its menu and its bar.
- It is on the Menus screen, and while it is on also at the top of Tonight. Its name can be left out: then it is its date.
- Read-only users see evenings, and the pours they log join them. They don't start, change or end one, or add photos to it.

**Stats and your taste.** For a period (12 months, this year, all time): drinks made, by family and base spirit; the most made; the best rated; new drinks tried; which version won. *Your taste* comes from your own ratings: how sour, sweet, bitter, smoky and so on the drinks you rate high are, next to those you don't. Shown once there are at least ten rated pours, and each figure says how many pours it is from. No drinks per person, per day or per week, no units and no money.

Settled while building it (Phase 9):

- **It counts times.** A drink that was made is one, however many servings it was for. No figure is of servings, amounts, days or people, and nobody is named. The screen says so.
- **The periods.** 12 months is this month and the eleven before it; this year is from 1 January. Days are those where the home is (Home Assistant's time zone), for whoever is looking.
- **What is served as it is** (§4a) isn't made, so it is in none of the figures but one of its own: the best rated of it.
- **Families:** a drink counts in each of its own, so they add up to more than the total, and the screen says that a drink can be of more than one kind. **Base spirit** is what gives the most of the alcohol, as in §8c, of what went into the glass that time, named by the top of its tree (London dry is gin). A drink whose base is a wine or a liqueur, or that has no alcohol, is "Without a spirit".
- **What is deleted** still counts. A drink and a version keep the name the log has, and lead nowhere. The families of a deleted drink aren't known, so it is under "Others"; its base spirit is.
- **Best rated** is the average of everybody's ratings, with how many pours it is from. Of two as good, the one rated more often comes first. **Which version won** lists the drinks of which more than one version was rated in the period. When the two best show the same figure, they are as good as each other and none has won.
- **New drinks tried** are those whose first pour ever is in the period.
- **Blind tests:** their scores are in no figure. The revealed ones from the period that were of versions of a drink are listed apart, each with a link to its own page.
- **Your taste** is for the period picked, and about drinks that were made. High is above the viewer's own average, and the rest is the others, as in Vitola. How a drink tastes is that of its ingredients, weighed by amount, as in More like this; one that no taste is known for isn't counted. When all have the same rating there is nothing to compare, and it says so.
- The server counts (`swizzle/stats`), and nothing of it is stored. Read-only users see all of it, with a taste of their own.

**Printed menu and recipe card.** A menu printed from the browser, or saved as an image, in a style or two: names, ingredients, glass, strength if wanted. A recipe card is one version as an image, to send to a friend. Drawn on the user's device; nothing is uploaded. Ratings, notes and names of people are left out unless ticked, each time.

Settled while building it (Phase 7): two styles for a menu, *Classic* (centred, with serifs) and *Plain*. The title can be changed for the print, and ingredients, glass, strength and the drawing of the glass can each be on or off. The image is a page of A4 shape, longer when the menu is. The Home Assistant app on a phone can't print, so there the image is what is offered. A recipe card is light or dark, with the drink's picture (its photo, or its studio picture, §4d) or the drawing of its glass, and the amounts in the user's unit and for the servings picked. What can be ticked on it is the notes, where the recipe is from (which can be a person) and the rating; the version's name is there unless it is unticked, since it can be a person's too.

**QR and NFC labels.** A label for an item, a location or a bar. **Scanning only opens a page; it never changes anything.** An item's page has have / low / out as its first buttons, so marking a bottle is a scan and a tap; a bar's label opens Tonight for that bar. Labels hold an address and nothing secret, and need the usual Home Assistant login. NFC uses Home Assistant's own tags. Same encoder, sizes and link choices as Vitola's (its spec, §9f).

Settled while building it (Phase 9):

- **Where:** Settings → Labels, with everything there is to label, and "Make a label" on the page of an item or a location. They are printed from the browser, on a sheet to cut out, or saved as an image. The Home Assistant app can't print, so there it is the image. All of it is made on the user's own device.
- **The code opens** the Home Assistant app (`homeassistant://navigate/…`, the usual choice: it holds no address of the home, and works at home and away) or a web address, picked from the one open now and the two Home Assistant is set up with. The choices are remembered on the device.
- **Sizes:** 40 × 25, 60 × 35 and 90 × 50 mm. On it: the code, the name, what it is, its bar when there is more than one, and "Swizzle".
- **The addresses** are `/swizzle/bar/item/<id>`, `/swizzle/bar/place/<id>` and `/swizzle/tonight/at/<bar id>`. They are printed on things, so **they must keep working** in later versions.
- **A bar's label** opens Tonight and picks that bar, which that device then remembers, as if it had been tapped there. Nothing changes for anybody else. The label of a bar that is put away or deleted says so.
- **Home Assistant's tags.** What each tag is on is picked on the Labels screen and kept in `tag_links` (by tag id: `kind`, `id`, `notify`). When a phone scans one, Swizzle sends that phone a notification that opens the page: Home Assistant only tells that a tag was scanned, and has no way to open a page by itself. It can be turned off for a tag. An app that writes tags can put a label's link on one instead, and then the page opens straight away. If the tag integration isn't there, the screen says so.
- A link is forgotten when what it is to is deleted, and follows an item that is merged into another.
- Read-only users can make labels, and see nothing of the tags.

**Blind taste test.** Two to four versions of one drink, or a few beers or wines, served as #1, #2 and so on. Whoever sets it up picks what the numbers are; everyone else scores the numbers without the panel saying what they are, and the server doesn't tell them either until the reveal. Afterwards it shows the scores side by side and, for versions, offers "Set as house version". Household users score in the panel; guests without an account have their score written down by the host, or score on their own phone from the guest page (§7b). The scores stay with the test and don't change a drink's rating.

Settled while building it (Phase 8):

- **It is on the Menus screen,** beside the evenings, and while one is on it is also at the top of Tonight for whoever can score it.
- **It is held at a bar** (added 2026-12-30, when each bar got a guest page of its own). With several in use the form asks which, starting with the one looked at. That decides only whose guest page it comes up on: the household scores it wherever they are, and what is tasted can come from any bar. When the bar is deleted, the test stays and is on no guest page.
- **Versions of one drink (2 to 4), or things served as they are (2 to 8).** Whoever sets it up puts them in the order of the numbers. Its name is optional and is shown to everyone, so the form says not to give anything away in it.
- **Until the reveal** the server tells everyone else its name, who set it up, how many numbers there are, how many have scored, and their own scores: not what the numbers are, whether they are drinks or bottles, or which drink it is. It tells whoever set it up what the numbers are and which guests' scores they wrote down, but nobody else's scores. That goes for admins too.
- **Whoever set it up doesn't score,** since they know. Everybody else does, read-only users too, with the stars used elsewhere, halves included; a number can be left without.
- **Guests' scores** are written down by whoever set it up, with a name or without, at most 30. They can be corrected or taken away until the reveal.
- **Only whoever set it up reveals it.** It is final: no score changes after it. Then everybody sees who gave what, side by side, with the average of each number.
- **Setting one up takes nothing from the bar and logs nothing.** What was poured can be logged like anything else, but a pour in the log before the reveal could give it away.
- **What is deleted** while a test has it keeps its name there. An item that is merged into another is that other one.
- **Deleting a test:** whoever set it up, or an admin; once it is revealed, anyone who may change what the household shares.
- **A backup** (§11a) has the tests that were revealed. One that isn't is left out, since the file would tell; so is one like that in a file somebody made.

**Your year.** From December, a look back at the year: new drinks tried, favourites, the version that changed most, evenings, photos. Same rules as Stats: about drinks and occasions, never about how much.

Settled while building it (Phase 9):

- **When:** the year that is on, from 1 December by the clock where the home is; earlier years always, as long as something is in the log from them. In December there is a link to it in the Log, and all of them are under Stats.
- **What:** photos of what was made and of the evenings; the best rated; the one made most, without a figure, and only if it was made more than once; the viewer's own favourites that were made that year, each version by itself; the version that changed most; new drinks tried; and the evenings.
- **The version that changed most** is, of those made up that year, the one with the most that differs from the version it is based on, or from the drink's first when that is gone. The changes are listed.

### 7d. Batches and the freezer bottle (Phase 11)

A drink mixed ahead by the bottle: a Negroni for a party, a Martini that is poured straight from the freezer. **Make a batch** is a button on a drink's page and in Make, for the version looked at.

**How much.** Either a bottle to fill (500, 700, 750 or 1000 ml, or a size typed in) or a number of drinks. The other one follows. A bottle is filled to 95 %, so there is room for what freezes. Every amount is the recipe's, multiplied first and rounded after (§9).

**What goes in the bottle, and what waits**

| What | Where |
|---|---|
| Spirits, liqueurs, fortified wine, still wine, bitters, syrups | In the bottle |
| Juice and other fresh things that are poured | Waits: so much for each drink, when it is served. Can be put in the bottle by hand, and it then says to drink it the same day |
| Egg, cream and milk | Always waits |
| Whatever is fizzy, and a top up | Always waits |
| A pinch of salt or pepper | Waits, and can be put in by hand. It doesn't go off |
| Garnish, a rim, a rinse, what is served beside | Always waits |

**A jug for the same day** (added 2026-12-31). A Bloody Mary or a Screwdriver has one thing that keeps and is mostly juice, and is still good to mix a few hours ahead. Such a drink begins with everything that can be put in by hand already in, salt and pepper too, says to drink it the same day, and each can be taken out again. It is one when, all this together:

- it has less than two things that keep, but two or more with what is put in by hand;
- that is at least half of the drink, so not a Moscow Mule, which is mostly ginger beer;
- nothing that waits is muddled in the glass, so not a Mojito;
- it isn't served hot, in a heatproof glass.

What can be done ahead of an evening (§7e) names only the drinks that keep, since it may be days before.

A drink with less than two things for the bottle, either way, has no such button, nor has one that is blended or heated. A version for a bowl or a jug (`serves`) counts as that many drinks.

**The water.** Ice cools a drink and thins it; from a bottle something else has to. How it is served decides:

- **Straight from the bottle,** cold: the water goes in now. As much as Swizzle already reckons that the method adds, of what is in the bottle: 20 % stirred or thrown, 25 % shaken, 35 % swizzled. What is built or muddled gets 20 % too, as if stirred: Swizzle's usual 10 % for those counts on ice in the glass, and here there is none. It can be changed, from none to 40 %.
- **Over ice:** half of what the method adds, so 5 % for what is built. A recipe made without any ice gets no water.
- **Shaken or stirred with ice as usual:** none.

Bartenders' advice differs (10 to 25 % of the whole bottle, among Punch, Death & Co and others, read 2026-12-31), so the figure is called a starting point: taste it.

**Will it freeze?** Worked out from the strength in the bottle, water included, for a freezer at about −18 °C:

| In the bottle | It says |
|---|---|
| 35 % and up | Stays liquid in the freezer |
| 25 to 35 % | May get icy: use less water, or keep it in the freezer's door |
| Under 25 % | Keep it in the fridge |

A mixture of water and alcohol begins to freeze at about −9 °C at 20 %, −15 °C at 30 % and −23 °C at 40 % (Engineering ToolBox). Sugar lowers it a little and isn't counted. With a strength that isn't known (§7) it says so, and gives no advice.

**With a sensor on its place** (§6c, added 2026-12-31) the real temperature is used instead of −18 °C, as long as it is below 0: for a bottle in a fridge the advice is still about a usual freezer. Where the mixture begins to freeze is read from the same source, with a straight line between its figures: 0 °C at 0 %, −4 at 10, −9 at 20, −15 at 30, −23 at 40, −32 at 50, −37 at 60, −48 at 70 and −59 at 80. It stays liquid when that is at least 1 °C below the place's temperature, may get icy when it is at most 6 °C above it, and otherwise belongs in the fridge. At −18 °C that is the table above to the percent. The source warns that a straight line isn't quite right; it is near enough for advice this rough.

**The bottle in the bar.** "I made it" takes what went in from the bottles whose amount is tracked, once, and puts the batch in the bar: which version, how many drinks are left, how big one is, when it was made, where it stands.

- **It is a record of its own** (`batches`), not an item: it isn't an ingredient and never counts as one in matching.
- **Tonight** shows the drink first among the ready ones, "Freezer · 5 left", when what waits is at hand too.
- **Made it, from the bottle** logs a pour like any other, with `batch_id`. It lowers the batch and what was added when serving, never the spirits a second time. Undoing the pour puts it back.
- **Making the batch is not a pour:** it is in neither the log nor Stats.
- **Empty** at none left, and gone from Tonight. The number can be corrected, and a batch can be thrown away, which gives nothing back.
- **How long it keeps:** the shortest window (§6b) of what is in it, counted from the day it was made. That is on the careful side for something strong and frozen, and like the rest of §6b it warns and never blocks. Without any window there is none.
- **Its version is changed or deleted** afterwards: the batch keeps what was in it, and its name.
- It belongs to the household: a read-only user can log a drink from it and nothing else (§10). It is in a full backup (§11a). The guest page shows the drink as it would any other.

**It counts as ready** (settled 2026-12-31). A drink with some left in a bottle can be had at the bar where the bottle stands, or at every bar when it is shared, as long as what is added when serving is there too.

- So it is on the guest page and can be ordered, it is in `sensor.swizzle_ready`, in what can be made (the action and Assist) and on the cards, it sets off "a wanted drink is ready", and it isn't counted in `sensor.swizzle_one_short`.
- **A guest's order** is poured from the bottle when there is one, before making it anew: the order opens the bottle's page and **Made it** lowers the batch, not the spirits. Guests aren't told that it is from a bottle. With several bottles of it, the oldest first.
- A batch whose version was deleted counts for nothing here. It can still be poured from its own page.

**Settled while building**

- **Whole drinks.** A batch is a whole number of drinks. A bottle size gives as many as fit in 95 % of it, up to 200; a number of drinks says which bottle it fits. The bottle to fill is in the household's unit, ounces too, as everything else on the page is (changed 2026-12-31).
- **When there is a button.** At least two different ingredients, plain water and pinches not counted, must go in the bottle, to keep or for the same day. A gin and tonic has none.
- **What goes in.** Plain water in the recipe goes in the bottle. Juice, still mixers such as coffee, and sugar measured by volume can be put in by hand, and then it is for the same day. Sugar cubes, hot water, floats and dropped shots always wait. Optional lines wait; a spirit, liqueur, wine, bitters or syrup among them can be put in by hand.
- **How it is served, to begin with:** as usual when something waits that is shaken or stirred with it; else straight when the drink is served without ice, and over ice when it isn't.
- **Tonight** says "Freezer · 5 left", with the household's own word for the place. The drink isn't listed a second time below.
- **Undo of "I made it"** gives everything back, but only while nothing has been poured. After throwing a batch away, its pours stay in the log.
- **Correcting the number** makes earlier pours stop counting: undoing one of those no longer changes the batch.
- **Bars.** A bar with a batch that isn't empty can't be deleted.
- **Strength** goes by the household's own bottles: what is at the bar, and for a batch that is made what it was made from. Where several bottles of different strengths could go in, or none is there, it goes by the ingredient's usual strength.
- **Events** for a logged drink carry `batch_id`.

**Left out:** clarified drinks, carbonating, and labels with a drawing of their own. A batch can have an ordinary label (§7c) later.

### 7e. Preparing an evening

Pick what will be served, and get the list of what to buy. (Added 2026-12-31.)

**Where.** "Prepare an evening" is the first button on the Menus screen, and is on a menu's page, where it starts with what is on that menu. The ones that are prepared are listed under it, the next one first. On the day itself it is also at the top of Tonight.

**What is said:** when, at which bar (asked only when there are several), how many guests, a name and notes if wanted, and what is served. That is picked one by one from every drink, with the search and the filters of Drinks (collections and occasions among them), or taken from a saved menu, or both. A drink that can't be made now can be picked like any other: the list of purchases is for that. So can a beer, a wine or a soft drink that isn't in the bar yet, by its kind ("Lager", "Sparkling wine").

**A record of its own** (`plans`), not an evening that hasn't started: `name`, `bar_id`, `starts_at`, `guests`, `entries`, `notes`, `gone`. Whatever asks about evenings (which one is on, which pours are in it, Stats, Your year, and later §8d) never meets one that is only planned. An entry has one of the three ids of a menu's (§4), where `ingredient_id` can also be a kind of beer, wine or soft drink, and:

- `count`: how many of it, or nothing for one for each guest, which then follows the number of guests.
- `on_menu`: whether it is on the guests' menu.

**Served by the host, asked for by guests, or both** is that one switch. On, which is how it starts: guests see it, and can ask for it on a guest page that takes orders (§7b). Off: only the host serves it, such as a welcome drink handed out at the door, and guests aren't told of it. The host can always serve everything, so there is no third choice. Whether guests may order at all is still chosen when the guest page is started.

How many of each and that switch are on the evening's own page, and are saved as they are changed.

**Taken from a menu** means copied: from then on neither changes the other.

**What to buy.** Worked out anew each time it is opened, for the bar as it is then, and never stored.

- **Everything together.** The lines of all the drinks and all that is served as it is are poured from the same bottles, one after the other. Two half bottles add up here, unlike in a single recipe (§5). What isn't at the bar is made from something there, swapped as the household allows, or fetched from another bar, in the order of §5. The rest is to buy.
- **From a bottle mixed ahead** (§7d): as many of a drink as are left in it are poured from it, the oldest first, and take only what is added when they are served. What is in it isn't asked for again.
- **As it is bought.** What is missing is said in what a shop sells: bottles ("2 × 700 ml", in the size the household had last, else the usual one for its kind), cans, and whole fruit and eggs. A lemon is about 40 ml of juice, a lime 25, an orange 70 and a grapefruit 150; one gives 6 slices or wedges, or 6 twists of peel, and the same fruit gives juice and peel. These are on the careful side. Whatever has no such size is told in ml, or as the recipe says it ("16 sprigs"). Up is the only way it is rounded.
- **What is counted** (§4, `count`) is compared here, which a single recipe doesn't do: with two lemons at home and six needed it says to buy four.
- **Beer, wine and soft drinks** count by the can or small bottle, or by the glass (§4a) from a big one. Tonic that is both drunk as it is and mixed with gin comes from the same bottles.
- **Garnish** is on the list too, and says that it can be left out.
- **Ice** gets a weight: about 150 g for each drink that is shaken or stirred, 150 g in each glass with ice and 250 g with crushed ice. It is taken to be at home like any staple, so from a kilo and up it is on the list without being ticked.
- **Running low,** for something whose amount nobody keeps track of, is on the list too, unticked.
- **Each row can be ticked or not,** and says which drinks it is for. One tap puts the ticked ones on the shopping list, each with its amount (§8a). What was on the list already keeps the amount it had, and Swizzle says so.
- **Below it** is what is at another bar, what is in a bottle already, and what there is. Of what isn't kept track of Swizzle can't say whether there is enough, so it says how much it takes. What will be past its best by that day (§6b) is marked.

**What can be done ahead.** Drinks that can be mixed by the bottle and keep (§7d) when there are four or more of them, with a link that has the number filled in; the syrups to make; the ice. And for the day itself, the juice to squeeze.

**Starting it** begins an ordinary evening (§7c) now, at its bar, with its name and notes, and the prepared one is gone. What is on the guests' menu becomes the evening's menu: a saved menu that has just that is used, else one is made with the evening's name, or its date. A kind of beer, wine or soft drink becomes what the bar has of it, however many that is; what there is none of is left out of the menu. What only the host serves, and what was left out, is kept with the evening (`serves`) and shown on its page. When an evening is on at that bar already, it says so and nothing changes. The guest page is started from the evening's page, as before.

- It isn't started by the clock, and nothing happens when its time passes: it stays until somebody starts or deletes it.
- **What is deleted:** a version, an item or one of the household's own ingredients leaves it as it leaves a menu. When its bar goes it keeps that bar's name and asks for another.
- **Who:** like evenings (§10). A read-only user sees it, the list too, and changes nothing. Guests are never told of it.
- It is in the full backup (§11a), counted among the evenings.

---

## 8. Home Assistant entities

- `sensor.swizzle_ready` — drinks that can be made now, or poured from a bottle mixed ahead (§7d), at one bar or more; the names, by bar, in an attribute (`drinks`, with the ids in the same order in `drink_ids`), and which of them take a swap (`with_a_swap`: `drink`, and for each swap `for` and `use`). Beer, wine and the like are not counted.
- `sensor.swizzle_one_short` — drinks one purchase away; the best purchases in an attribute.
- `sensor.swizzle_low` and `sensor.swizzle_out` — item counts over all bars, names, bars and ids (`item_id`) in attributes.
- `sensor.swizzle_past_best` — items past their best (§6b); in attributes the `items`, and those `close` to it, each with its name, bar and last good day (`until`). At the bars in use.
- `sensor.swizzle_too_warm` (§6c) — things served as they are that stand somewhere too warm for them, with a sensor on the place; in the attribute `items` each one's name, bar and `place`, not the temperature. What is out isn't counted. An opened door warms the air for a moment, so an automation should ask for it to last (`for`). Nothing is said of what is too cold: a red wine in the fridge is no alarm.
- Event `swizzle_pour_logged` (`pour_id`; `drink_id`, `drink`, `version_id` and `version`, or `item_id` and `item`; `serving`, `servings`, `bar_id`, `bar`, `made_on`, `user_id`, `who`) — for automations: a scene when a drink is made, a light when the limes are gone.
- Event `swizzle_want_ready` (`drink_id`, `drink`, and `bars`: the `bar_id` and `bar` of each bar it is ready at) — something on the Want to make list can be made now.

### 8a. Shopping list

Off until the user picks a to-do list entity in Settings. After that, "add to the shopping list" writes an item there with HA's own `todo.add_item`. Swizzle keeps no shopping list of its own, and never ticks off, changes or removes anything there. Buying something is recorded by setting the item back to *have*, in the Bar or in Shopping, or by ticking it off on the list (see below).

- **Where it is offered:** after marking something out in the Bar (or low, with the setting for that), on the item's page, on every row that is out in Shopping, and on "buy next". By voice it goes on the list by itself (§8b).
- **What is written** is what to look for in the shop, in Home Assistant's language: the ingredient ("Limes"), or the label and what it is ("Tanqueray (London dry gin)").
- **How much** is said when the list is worked out for guests (§7e): "2 × 700 ml". It goes in the entry's description, so its name stays the same. A list that has no descriptions, such as Home Assistant's own Shopping list, gets it after the name: "Limes (8)".
- **Never twice.** What is already waiting on the list isn't added again, with whatever amount, and the answer says so. What has been ticked off there can be added anew.
- **A list that is gone or silent.** The list is looked up before anything is written, because Home Assistant passes over a list that no longer exists without a word. Then the user is told: no list is picked, it no longer exists, it isn't answering, or it can't be added to. Settings marks a list that is gone.
- Adding to it follows §10: a read-only user can't.

**Ticked off means bought** (added 2026-12-31). When something Swizzle put on the list is ticked off there, Swizzle learns that it was bought.

- **By itself, or asked?** By itself when the entry is for one item that is out or low: ticking it off in the shop is already the answer, and a question would be the same tap once more. It can be undone. Asked when there is something Swizzle can't know: which bar, or which bottle.
- **Which entries.** Only those Swizzle added, known by the id the list itself gives an entry. Right after adding, Swizzle reads the list and takes the one new entry that says what it wrote. No such entry, more than one, or one without an id: it isn't followed, and the list works as it did before. What somebody typed is never followed, also when it says the same, and nothing is added beside it either ("never twice").
- **What it is for** is noted when it is added: the item; or every item that would be written the same, such as the limes at two bars; or, when there is no such item, the ingredient. An ingredient that an unlabelled item stands for, out or low, is that item; so is one that has a single measured bottle without a label, with some left in it. When Swizzle's own entry is still waiting and the same text is added for another item, it is for both.
- **How the tick is seen.** Swizzle reads the list each time Home Assistant hears from it, and when Swizzle starts. An entry that was waiting and is now ticked off was bought, so ticks made while Home Assistant was off count too, once it is back.
- **What never counts:** an entry that is gone from the list, or that says something else than it did, ticked off or not; one on a list that is no longer the one picked in Settings. Swizzle stops following those for good. While a list is unavailable or its contents unknown, nothing is read and nothing is forgotten.
- **One item, out or low:** the same as one tap on Bought in Shopping (`bars.buy`), so the amount, the spares, the dates and how long it keeps come out the same. What was low goes back to *have* and keeps its dates. **Beside a measured bottle with some left in it, the new one is a spare:** 60 ml left and a bottle bought is 60 ml and one unopened. Marking it as *have* in the Bar says nothing was bought, and adds no spare. It was bought the day the list says it was ticked off, when it says so; else the day Swizzle sees it. When the item is *have* by then, somebody was first, and nothing happens.
- **More of what there is.** A list for guests (§7e) can ask for more of something that isn't low. Then a measured bottle gets its spare too. Of anything else, such as limes that are counted, Swizzle doesn't know how many came home, so nothing changes.
- **Several items:** Shopping asks which of them it was, with a button for each that is still out or low.
- **An ingredient without an item:** Shopping offers to add it, in the form that Have it opens (§7), filled in with what is known. Nothing is added before that is saved, since the list says nothing of the bottle, the bar or the size. The offer goes away once there is something new in a bar that counts as the ingredient (§5), or when it is dismissed.
- **Undo** in Shopping puts the item back as it was. It is there for as long as nothing else has happened to what is left of the item, since it would undo that too. The entry on the list stays ticked off.
- **Unticked** within an hour: a slip, so the item goes back as with Undo, if nothing else has happened to it. Unticked later, it is something to buy again: the bar stays as it is, and the entry is followed anew. An offer goes away in both cases.
- **For a week** after the tick Shopping shows what came of it, also when the entry has been cleared from the list meanwhile. Then it is forgotten.
- **Who.** Home Assistant doesn't say who ticked something off, so it counts as an automation does (§10): it is nobody's, and is let through. Undoing, answering and dismissing change what the household shares, so a read-only user can't.
- **Lists that hide what is ticked off.** Home Assistant's Todoist lists show only what is waiting, so a ticked entry looks like a deleted one and isn't counted. It has to be marked as bought in Swizzle, as before.
- The notes on entries belong to this Home Assistant, so they aren't in a backup (§11a).

### 8b. Assist and voice

- "What can I make?" / "What can I make with gin?"
- "How do I make a Negroni?" — reads the house version.
- "Do we have Campari?" / "What beer do we have?"
- "We're out of limes." — sets the item to out and, if a list is set, adds it.
- "I made a Negroni." — logs a pour of the house version.

With several bars, a bar can be named ("what can I make at the cellar bar?"). Without one, answers cover every bar and say which; a change that could mean more than one bar's item asks which.

Sentences and answers ship in English and Swedish, the languages Vitola has them in (§12, Q9).

- **How they ship** (read in Home Assistant's developer documentation, 2026-12-30). The intents and their answers are in the integration. The sentences can't be: Home Assistant reads them from its own set and from the user's `custom_sentences` folder only. So they are files in `docs/assist/<language>/swizzle.yaml` that the user copies there. An AI agent needs no file: with Assist allowed for it, it gets the same five intents as tools.
- **"Asks which"** is an answer that names the choices and asks to hear it again with the bar said. Nothing is changed.
- **A pour** with no bar named goes to the only bar in use, else to the only one where the drink is ready, else it asks.
- **A name on a bottle** ("Tanqueray") means that bottle, or one of its kind without a label. It never means another brand.
- **"We're out of…"** something with an unopened spare says that there is a spare, and leaves it off the list. Something that isn't in the bar changes nothing there, but goes on the list. Something always counted as there, such as ice, is noted as out from then on. If the list fails, the thing is still marked as out and the answer says what went wrong.
- **In Swedish, "Vad kan jag göra?"** alone is not one of the sentences: it means "What can I do?" as much as "What can I make?". It has to mention drinks or the bar.
- **Said and logged:** a question of who is speaking. Home Assistant passes on the user where it knows one; a voice satellite has none, and then the pour is nobody's (as for an automation, §10).

### 8c. What the actions answer

**`swizzle.what_can_i_make`** gives what can be had now, as plain facts. Automations and voice use it, and so does Vitola, which names tonight's drinks beside a cigar (its spec, §13.7; added 2026-12-30 at its design). Neither app needs the other, and which drink suits which cigar is decided in Vitola alone.

It takes an optional `language` (else Home Assistant's) and returns `entries`, the best guess at what to show first at the top: the household's own drinks, the built-in ones with the best known first, what is served as it is, a glass of tap water, and last the bottles. Each entry has:

| Field | What it is |
|---|---|
| `type` | `drink` (mixed; a version of it can be made now), `served` (served as it is, §4a) or `bottle` (a spirit or fortified wine on hand that is not marked as served) |
| `name` | In the language asked for; an item's own label when it has one |
| `families` | For a drink, its families as fixed keys: `sour`, `stirred_strong`, `highball`, `fizz`, `spritz`, `tiki`, `flip`, `punch`, `hot`, `shot`, `non_alcoholic`…; else empty |
| `base` | The main ingredient as built-in ids, from general to specific: `[whiskey, bourbon]`. An ingredient the user added gives the built-in ones above it |
| `abv` | Estimated percent, or empty when not known |
| `alcohol` | true or false |
| `path` | Where it opens in the panel |
| `swaps` | What stands in for what (§5), each with `for` and `use`; else empty. Added in Phase 6 |

- **"Now" means ready, or ready with a swap** (§5), at any bar in use. What has to be fetched from another bar, is one short or is out is left out.
- **Nothing about the household:** not which bar, how much is left, ratings, notes or who made what.
- **It only reads.** Asking logs no pour and lowers no bottle.
- **Once each.** The same thing at two bars is one entry. Hidden drinks are left out.
- **The main ingredient** is the spirit that gives the most alcohol, unless a wine gives more (a sangria is red wine, not brandy). Without a spirit, whatever gives the most; without alcohol, what there is most of, top-ups not counted.
- **A promise to others.** Fields may be added, never renamed or given a new meaning. The same goes for the family keys and the ids of built-in ingredients: once released they stay.

**The others.** A drink, version, item or bar is given by its name, in English or in Home Assistant's language, or by its id. A name that could mean several is refused, and the error names them.

| Action | Takes | Answers |
|---|---|---|
| `swizzle.get_recipe` | `drink`; `version` (else the house version), `language` | The recipe: lines, garnish, method, ice, glass, estimated strength, and `text`, ready to be read out |
| `swizzle.log_pour` | `drink` (and `version`) or `item`; `bar`, `servings`, `serving`, `for`, `notes`, `rating`, `made_on` | `pour_id`, `version_id` or `item_id`, `bar_id` |
| `swizzle.set_item_status` | `item`, `status` (`have`, `low`, `out`); `bar`, or `shared` | `item_id`, `name`, `status`, `bar_id`. It leaves the shopping list alone |
| `swizzle.add_to_shopping_list` | `items`: names of things in the bar or of ingredients | `added`, `already` |

### 8d. The evening in Home Assistant (Phase 10)

§8 tells Home Assistant about the stock. This tells it about the evening: that one is on, that a guest page is live, that somebody has asked for a drink. Everything here is there to be used and nothing has to be.

**A device for each bar.** Beside the one for Swizzle there is one for each bar, with the bar's name, so it can be put in an area. The five sensors of §8 stay where they are. For each bar:

- **Evening** (`switch`) — on while an evening is on there (§7c). Turning it on starts one with no name and no menu, which can be added in the panel; turning it off ends it. So a scene or a script can start an evening, and lights and music can follow one that was started in the panel. It doesn't start the guest page: that is outside the login, and stays something a person does in the panel. When it is on already, turning it on changes nothing.
- **Guest page** (`binary_sensor`) — on while that bar's page is live. Never its address or its codes: anybody who can see the entity could then hand them on.
- **Orders waiting** (`sensor`) — how many wait at that bar, and nothing else. What was asked for isn't in it, since every user of the home can read an entity and a read-only user doesn't see the queue (§7b).

A bar that is put away has its entities unavailable until it is back; one that is deleted takes its device with it. They go by the bar's id, so renaming a bar keeps them. Their ids are `switch.swizzle_<bar>_evening`, `binary_sensor.swizzle_<bar>_guest_page` and `sensor.swizzle_<bar>_orders_waiting` in every language, by the name the bar had when they were made.

**Triggers.** Picked by name in the automation editor, in the household's language. All but the last can be narrowed to one bar, by name or id. What all bars share (§5) counts at each of them.

| Trigger | When | It tells |
|---|---|---|
| `swizzle.order_received` | A guest ordered something | `drink` or `item` with its id, or that it was a glass of tap water (`water`); `bar`. **Never the guest's name**, nor which version, whose name can be somebody's |
| `swizzle.drink_made` | A pour is logged; can be narrowed to one drink | The same as the event `swizzle_pour_logged` |
| `swizzle.evening_started`, `swizzle.evening_ended` | An evening goes on or off now. Not for one that is put in afterwards or has its times corrected | `evening_id`, `name`, `bar` |
| `swizzle.ran_out` | Something is out, as `sensor.swizzle_out` counts it: not while there is a spare | `item`, `ingredient`, `bar` (none when it is shared) |
| `swizzle.close_to_best_before` | Something comes close to its last good day (§6b), once for each purchase or opening | `item`, `bar`, `until` |
| `swizzle.want_ready` | A drink on the Want to make list can be made | The same as the event `swizzle_want_ready` |

- **Settled first.** `ran_out` and `close_to_best_before` wait for ten quiet seconds, as `swizzle_want_ready` does, so a tap that is undone sets nothing off. An order and an evening are told at once.
- **An evening is over** when somebody ends it, when it is deleted while it is on, or when its 24 hours are up (§7c).
- **Not news.** What was so already when Home Assistant started sets nothing off, nor does what comes in with a file (§11a) or with a bar that is brought back.
- **The two events stay** as they are, for automations that use them. There is no new event for an order: the triggers are told inside Swizzle.

**Conditions**

| Condition | True when |
|---|---|
| `swizzle.evening_is_on` | An evening is on, at the bar named or at any |
| `swizzle.can_be_made` | The drink named can be made now, also with a swap, at the bar named or at any |
| `swizzle.in_stock` | The ingredient or bottle named is at hand, by rules 1 to 4 of §5: it, a kind of it, or what it is made from. Not by a swap, which is something else |

Drinks, things and bars are given by name or id and understood as in the actions (§8c). A name that fits nothing, or several things, is an error in the automation's trace, never a guess. So it is while Swizzle isn't loaded.

**A notification for each order.** Off until it is set up in Settings, where the household picks which phones with the Home Assistant app get it (`order_phones`, not in a backup). Only the phones of those who can edit are offered, and a phone whose user became read-only gets nothing. Home Assistant names the way to a phone after the phone, so of two with the same name neither can be told apart: Settings says so. It names the drink and, with several bars in use, the bar, and has two buttons: **Made it** (**Served it** or **Done** where Tonight says so) and **Not this one**. They do what the same buttons on Tonight do (§7b), so a drink that stands in a bottle is poured from it (§7d).

- **No guest's name in it.** A notification goes through Apple's or Google's servers and stays on the phone. The name is on Tonight, which a tap on the notification opens.
- **Who made it** is the user the phone belongs to, and what that user may do is asked about as anywhere else (§10). A tap that comes without a user changes nothing, and the phone is told to use Tonight.
- **The phone has to be unlocked** for the buttons, since they change the log. An Android before 12 can't ask for that, so there the notification has no buttons and opens Tonight.
- **One order, one notification.** When it is settled, taken back or gone with its page, the notification is cleared on every phone. Apps that haven't been open lately may keep it: then a tap changes nothing, and says that somebody else was quicker or the page has ended.

**Settled when building** (2026-12-31)

- **The versions of Home Assistant.** The part for triggers and conditions was compared between 2026.11.0, the lowest that `hacs.json` allows, and 2026.12.4, the newest: what Swizzle uses of it is the same, so the lowest stays. It still changes often, so CI starts a real Home Assistant of both and lets automations react (`tests/on_a_version/`).
- **Who tapped a button.** Both apps send the tap over the phone's own registration, and Home Assistant gives the event the user of that registration. So it says whose phone it is, not who holds it. That is read in the source of both apps and of Home Assistant, and tried with registered phones that were not real ones. Still to be tried on a real iPhone and a real Android phone; if the user is missing there, the tap changes nothing and says so.

**Left out, on purpose:** an entity for each bottle (a hundred that few would use), logging a pour from a scale by itself (lifting a bottle isn't pouring from it), and anything that counts drinks for each person (§1).

### 8e. Ready-made automations

Six automations for a home bar as Home Assistant's own **blueprints**, on what §8 and §8d tell: fill in a short form, such as which light and which phone, and save. No YAML, and nothing has to be used.

| File | What it does | The form |
|---|---|---|
| `swizzle_order_light` | A guest orders something: the lights picked go bright and off a few times, and are then as they were | Lights; how many times (3); bar |
| `swizzle_evening` | An evening starts: do what was chosen. It is over: put the lights picked back as they were before it, then do what was chosen for that | What to do at the start; lights to put back; what to do at the end; bar |
| `swizzle_use_first` | On chosen days, at a chosen time: name what is close to its last good day, if anything is | Who to tell; days (Friday); time (16:00); title |
| `swizzle_want_ready` | A drink on the Want to make list can be made: name it, and with several bars where | Who to tell; title; quiet hours |
| `swizzle_too_warm` | Something served as it is has stood too warm for a while: name it and its place | Who to tell; for how long (30 minutes); title; quiet hours |
| `swizzle_still_on` | Late at night an evening or a guest page is still on: name it | Which of them to look at; who to tell; time (01:00); title |

**The form**

- **Required** is only what the automation can't do without: a light, who to tell, what to look at. The rest has a default or can be left empty. Of the evening's four fields none is required.
- **The bar** is typed, by name or id, as in the triggers they use (§8d), and empty means every bar. A name that fits nothing is in the automation's trace. Only the two that go by such a trigger have it. The others tell of the whole home and name the bar when there are several, except the last, where what to look at is picked from a list.
- **Who to tell** is any notify entity, as in Vitola: the phones with the Home Assistant app, and other notifiers. Several can be picked, and one that can't be reached doesn't keep the message from the others. What can't show a title gets it at the start of the message. A tap on the notification opens the app and not a page in Swizzle: such an entity can't be given an address.
- **Quiet hours** (22:00 to 07:00, off to begin with, as in Vitola) are in the two that can come at any hour. A message due then waits until they end, and isn't sent if it is no longer so by then. The wait is lost if Home Assistant restarts.
- **The title** is the only sentence of ours in a message. The rest is names, which are in Home Assistant's language already. So a household can have it all in its own language by typing one title.

**How they behave**

- **The lights** go fully on and off, since that can be seen on every lamp, also one that can't be dimmed or was on already. A lamp that can't be reached is left alone. Something asked for while they blink sets off no second round.
- **Put back** is by a scene that Home Assistant makes when the evening starts and forgets at a restart, or when somebody saves a scene. Then the lights stay as they are, and the rest is done anyway. What a scene did before it turned the evening on is not undone.
- **Several bars and no bar named:** what is chosen for the start is done for each evening that starts, and what is chosen for the end when the last one is over. The lights go back to how they were before the first.
- **An evening that ends** stops what is still being done from its start.
- **A reminder on chosen days**, not at the moment something comes close: that moment is midnight as a rule, and an automation that waits until the afternoon forgets it when Home Assistant restarts. What passes its day between two reminders isn't told of; pick more days for that.
- **Too warm** has to last, since an opened door warms the air for a moment. It is told once, until nothing is too warm any more.
- **Never a guest's name** or the guest page's address: they aren't in anything these are built on (§8d).

**How they reach the user.** They are files in `blueprints/automation/` in the repository, and the readme has a button for each that opens Home Assistant's own import with the file's address. Home Assistant saves it in the household's `blueprints/automation/viktr68/`. This works once the repository is public: Home Assistant fetches the file without a login. Until then, and for whoever prefers it, the file is copied there by hand.

- **The integration writes no blueprints**, weighed and left out. Home Assistant has no way for an integration to bring them (its developer documentation, read 2026-12-31): its own are copied once, when the folder doesn't exist. Copying ours at each start would mean files in the household's folder that nobody asked for, that come back when they are deleted, and a guess at each update whether somebody changed one. With the import the household asks for each file, and only the household replaces it: **Re-import blueprint**, or an import that says **Override blueprint**.
- **An update of Swizzle doesn't update them.** Each file holds its own address (`source_url`), so one that was copied by hand can be imported again too. An input that has been published keeps its name and meaning, and a new one gets a default.
- **English only.** Home Assistant can't translate the texts of a blueprint: there is one name and one description for each input, and no key to look up (its source, 2026.11.0 and 2026.12.4). A copy for each language would be six files times seven. Once saved, an automation can have any name.
- **`min_version`** is 2026.11.0, as in `hacs.json`. The two versions check a blueprint alike. An input can be hidden by another one (`visible`) in both, but no form here is long enough to need it.

**Left out, on purpose**

- **An order as a notification**: Swizzle does that itself, with buttons (§8d).
- **Something ran out**: whoever marked it knows, and it goes on the shopping list from there (§8a). The trigger is in the editor for anything else.
- **Ending an evening by itself** late at night: it ends after 24 hours anyway, and a party that is still on would lose its lights.
- **Starting a guest page**: only a person does that (§8d).

**Tested** in pytest, through Home Assistant's own blueprint code, and in a real Home Assistant of the lowest and the newest version (`tests/on_a_version/`). Two were made in the editor of 2026.12.4 and set off by a guest's order and by a bottle coming home. The notifications were tried with a phone that was registered but not real.

---

## 9. Units

A household setting: **ml, cl or oz**, defaulting from HA's unit system (metric → ml, US customary → oz). Dashes, barspoons, teaspoons, tablespoons and pieces are never converted.

- 1 oz is taken as **30 ml**, the bartender's ounce that bar measures are marked in, not 29.57.
- Converted amounts are rounded to what a bar measure can show: steps of 2.5 ml, or ¼ oz. Every quarter of an ounce is then exact in ml: ¾ oz is 22.5 ml and 1¼ oz is 37.5 (changed 2026-12-30 from steps of 5 above 15 ml, which made ¾ oz 25 ml and a sour too sour). A recipe viewed in the unit it was written in is shown exactly as written.
- Between ml and cl nothing is rounded, since both are on the same measures. Nothing is ever rounded down to nothing.
- With several servings, the amount is multiplied first and rounded after.
- The Make screen has a switch for the moment, for following a recipe with the other kind of measure.
- **The recipe form** (added 2026-12-31) opens in the household's unit, whatever the recipe was written in, with the same switch above the ingredients for all lines at once. Picking ml, cl or oz on one line converts that line; a number just typed stays as typed, since then it is the unit that is being put right. A line whose amount isn't typed over is saved as it was written, with its own unit, and is always converted from that. So a new version with another garnish doesn't change 20 ml to ¾ oz (22.5 ml), and switching back and forth changes nothing.
- **Weights** (§6a) have a setting of their own: **grams or ounces**, also defaulting from HA's unit system. They are stored in grams. An ounce on a scale is a weight (28.35 g), not the fluid ounce of a recipe, so wherever a weight is shown or typed in ounces it says "oz (weight)".
- **Temperatures** (§6c) are in the unit Home Assistant uses, °C or °F, with no setting of Swizzle's own. They are stored in °C, whatever unit the sensor has.

---

## 10. Who can edit

Vitola's rule, carried over: an admin can make chosen HA users read-only. A read-only user sees everything and can log their own pours and rate them; they can score a blind test, but not set one up; they can't change bars, items, ingredients, recipes, menus, collections, the Want to make list, evenings, those that are prepared (§7e) or settings. Enforced in one place on the server, with a test that fails when a new write command forgets to declare its access.

Ratings and favourites are per user. **A favourite is a version,** not the whole drink (changed 2026-12-31): a drink's Classic can be one without its other versions, and the other way round. The heart is beside the version's name on the drink's page, and the versions that are favourites have one where they are picked. The favourites filter lists each of them on a row of its own, in Drinks and in Tonight, there with how ready that version is. In the other lists a drink's row says which of its versions are, unless it is the one shown. A new version doesn't take over the heart of the one it is based on, and picking another house version moves no heart. When a version is deleted, so is its heart. Until stored data version 18 a favourite was a drink; each became the drink's house version, the one the lists showed. A read-only user rates only their own pours, and marks no favourites (settled in Phase 4: "log and rate their own pours and nothing else"). Their pours lower bottles and tick off the Want to make list like anyone's, since that is what happened. Everybody else can correct any pour, but gives only their own rating. Recipes, versions and every bar are the household's: there are no private bars.

**Actions and voice** follow the same rule for the user who called them: a read-only user can ask anything and log their own pours. An automation runs without a user and may do everything, since only an admin can write one; its pours are nobody's, and a rating needs somebody, so theirs is left out. What is ticked off on the shopping list (§8a) has no known user either, and is treated the same. An action that has no access mark is refused for a read-only user, and a test fails.

**Picking them** (settled in Phase 6). Settings lists the home's users to an admin, with a switch for each; admins are listed without one, since an admin is never read-only. Only an admin gets that list or can change it, which the server checks: it is a kind of access of its own, `admin`, beside those above. A user who has been deleted from Home Assistant drops off the list. For a read-only user the panel says so once, on every screen where something would otherwise be changed, and leaves out what they can't do, instead of showing buttons that are refused.

**Full backups** (§11) hold everybody's ratings, favourites and user ids, and importing one can change everything, so both are for admins only. Anybody can save a recipe as a file; a read-only user can't import one.

**Entities and notifications** (§8d) follow it too: a read-only user can't turn an evening on or off or settle an order, and their phone isn't offered for the notifications. The test for a missing access mark covers the switch and the buttons.

Guests on the guest page (§7b) are not HA users. They can only look, unless whoever starts the page lets them ask for a drink or score a blind test: an order changes nothing until somebody who may change what the household shares confirms it. Starting and ending the page changes what the household shares, so a read-only user can't.

---

## 11. Built-in recipes and ingredients

- **How many:** 255 since 2027-01-01 (215 the day before, and 150 the day before that), 17 of them without alcohol. 200 was the number the maintainer asked for; the six everyday bar orders and the nine from around the world below came on top of it the same day, and the 40 of 2027-01-01 (below) after that. The selection starts from the IBA's official list (102 drinks, the closest thing to a standard), leaving out what needs something few homes have, plus modern standards it lacks, plus what a home bar is asked for that the IBA has little of: famous shots (20) and welcome drinks (36 are marked as one, §4, five of them for a bowl or a pot). The 50 of 2026-12-31 are eight more from the IBA's list that need only ordinary bottles (Angel Face, Casino, Paradise, Remember the Maine, Tuxedo, Cardinale, Grand Margarita and Pisco Punch), and 42 well-known drinks that it lacks, such as the Screwdriver, the Gibson and the Hurricane. The six are what people order at a bar without calling it a cocktail, so the lists of cocktails miss them: Vodka Soda, Vodka Tonic, Whiskey and Coke, Whiskey Ginger, 7 and 7 and Vodka Red Bull. A spirit with a mixer is one drink whatever the bottle: Jack and Coke and Crown and Coke are other names for the Whiskey and Coke. The nine are everyday drinks elsewhere, where the list leaned towards Europe and the United States: Piscola, Caipiroska, Batida, Mezcal Margarita, Coco Loco, Somaek, Chūhai, Mizuwari and Lychee Martini. Ten of the IBA's are still left out: Rabo de Galo, Canchanchara, Don's Special Daiquiri, IBA Tiki, Illegal, Missionary's Downfall, Spicy Fifty, Three Dots and a Dash, Trinidad Sour and Ve.n.to.
- **Written here, not copied.** Ingredient lists and amounts are facts; wording is not. Since built-in versions carry no free text (§4), there is little to copy in the first place. Each built-in version records its `source` as a plain attribution: after the IBA's recipe, or the usual way. Every amount that says IBA was checked against the IBA's own page for that drink on 2026-12-30, and those of the eight added the day after on that day; what doesn't follow the page says the usual way. Two of the IBA's drinks say the usual way because its recipe takes something Swizzle doesn't have: sugar cane juice in the Planter's Punch, and palo cortado sherry in the Sherry Cobbler. The glass and the ice can differ (a coupe where the IBA says cocktail glass), a few drops of egg white are 15 ml, and some optional extras, and what the IBA serves beside the drink, are left out. The Passion Fruit Martini has a second version for that, since it is how most people know the drink: the same with 50 ml of prosecco beside it, where the IBA has champagne, so it says the usual way (added 2026-12-31). What the page measures but its method only rinses the glass with is written as a rinse (the absinthe in a Remember the Maine).
- **The usual way** means that no single recipe is the standard. The amounts of the shots and welcome drinks added on 2026-12-30, and of the 42 added on 2026-12-31, were each checked against at least two published recipes, and none of them is on the IBA's list. A drink whose amounts or method two sources could not confirm is left out, not guessed. The six bar orders are poured to taste, and published recipes differ in how much mixer they take: the amounts are within what those say, from one part spirit to two of the mixer (Vodka Soda, Vodka Tonic) to one to three (the other four). The same goes for the nine from around the world: the Piscola and the Mizuwari are one to two, and a Somaek is three parts soju to seven of beer. The Coco Loco is the one with coconut water, not pineapple juice, and the Lychee Martini is made with lychee liqueur, for which recipes differ the most. Where a name stands for two drinks, the one that two sources agree on is built in: the Bahama Mama with coffee liqueur, the Hurricane of rum, passion fruit and lime, and the Mezcal Mule with cucumber and passion fruit. The Chocolate Martini is made clear by some, with crème de cacao and vermouth or sherry, and creamy by others; the maintainer chose the creamy one (2026-12-31), in the equal parts of vodka, crème de cacao and Irish cream that two sources give. The Vodka Martini and the Dirty Vodka Martini are drinks of their own, riffs on the gin ones and not versions of them (settled 2026-12-31): a swap of the base spirit that has a name of its own is a drink, as the Rob Roy and the Bloody Maria are. A Salty Dog is a Greyhound with a salted rim, so it is a version of it, as Buck's Fizz is of the Mimosa.
- **From the countries of Swizzle's languages** (2027-01-01, the maintainer's idea): 40 drinks that are popular where its languages are spoken and that it lacked, such as the Carajillo, the Swimming Pool, the Cantarito, the Terremoto and the Monaco. No country has a full list by sales, so several lists were read for each: polls of bars, surveys, searches, and what a country calls its own. The same rule holds: two published recipes, or it is left out. That is why the Gancia Batido isn't in. Where recipes differ: the Canelazo is the light one, the Cola de Mono a less sweet one, the Vampiro is made without bottled sangrita, and the Ipanema without passion fruit juice. The Carajillo is the Spanish one, of brandy and not lit, with the iced one of Licor 43 as its second version. A drink that differs from one Swizzle has by next to nothing is a version of it, under its own name: the Tequila Soda of the Ranch Water, and the Charro Negro of the Batanga. The last seven were the maintainer's pick from those that were in doubt: the Bacardi Cocktail (with any white rum), the Picon Bière (the lighter one: recipes go up to 50 ml of Picon), the Chicha Sour, the Algarrobina, the Refajo (one to one, as half of the published amounts), the Cucaracha (equal parts, without its flame) and the Fidel Castro, whose name is a politician's and was weighed.
- **With a mix** (2027-01-01). Six drinks have a second version made with a ready-made mix, called "With a mix": the Bloody Mary, the Margarita, the Piña Colada, the Mojito, the Old Fashioned and the Whiskey Sour (with the sour mix that was there already). The classic stays first. How much of a mix to pour differs by brand, so the bottle knows best; the amounts are within what makers and published recipes say: 45 ml of vodka to 120 of the mix, 60 of tequila or rum to 120 (the Mojito topped with soda), 60 of bourbon to 15 of the concentrated Old Fashioned mix (makers say from four to one to eight to one; it is a syrup to Swizzle, so a batch with it keeps), and 45 to 60 of sour mix (from one to one to one to nearly three). A Margarita mix has the orange in it, so the version takes no triple sec. A plain Daiquiri mix was left out: two sources for its amounts could not be found. How long an opened mix keeps is a cautious guess from general advice of one to two weeks, and can be changed.
- **Nothing is set on fire.** No built-in recipe involves lighting a drink, so a shot that is known by its flame is either written without it or left out.
- **No offensive names.** A drink whose name is offensive is built in under another name that it goes by, or left out. The shot named after a car bomb is the case in point: it is the Irish Slammer (settled 2026-12-31; until then it was left out under any name), also found as Dublin Drop, and its old name is nowhere in Swizzle, not as an alias either. An explicit name is not an offensive one (see below).
- **For a bowl or a pot.** A drink made in a bowl, a jug or a pot ships with `serves` above 1 and the amounts for the whole batch (§4): the punches, glögg, mulled wine, Navegado, Canelazo, Cola de Mono, Coquito and Agua de Valencia.
- **Explicit names stay** (settled 2026-12-31; it was left for the maintainer to decide). The two well-known shots with "nipple" in the name are built in under those names, as Sex on the Beach is: the Slippery Nipple, of sambuca and Irish cream, and the Buttery Nipple, of butterscotch liqueur and Irish cream. They are classics, and that is what they are called. A household that doesn't want one on show hides it (§3) or keeps it off the guest menu (§7b).
- **Names:** the ones the drinks go by, except two: the Passion Fruit Martini, whose usual name is an alias that search finds, and Iced Tea Lemonade, often called by a golfer's name that is registered for tea drinks. Names that are also trademarks, such as Dark 'n' Stormy, Aperol Spritz and Sazerac, stay as they are (settled 2026-12-30): they are what the drinks are called.
- **No open dataset is adopted** (Q3). Bar Assistant keeps its 500+ recipes in a separate public data repository; the app is MIT-licensed, but the data repository's license was not confirmed, and nothing is taken from it.
- **Ingredients:** a built-in tree of about 300, enough for the built-in recipes and a typical bar, with names translated like the rest of the app, and pictures (§4c).
- **The user's own:** add a drink by hand; add an ingredient on the Ingredients page, or on the way when one is missing while adding to a bar or writing a recipe; export and import Swizzle's own JSON (a backup, and a way to share a recipe file). Import from other apps' export files waits for a real file to build against.

### 11a. Export and import

Built in Phase 6. Two kinds of file, both JSON with `format` (`swizzle`), `kind` (`backup` or `recipe`), `version` and `minor_version` (the stored data's, §3), `app_version` and `exported_at`.

| | Full backup | A recipe |
|---|---|---|
| Who | Admins | Export: anybody. Import: anybody who may edit |
| What | Everything in the store, as it is | One drink with one version, or all of its versions, and those of the household's own ingredients they need, with what is above them in the tree |
| The file | `swizzle-backup-<date>.zip`, with `swizzle.json` and a `photos` folder; or the JSON alone, without photos | `<drink>.swizzle.json` |
| Photos | In the zip, unless left out. Never in the JSON | Never: a photo can show people and homes |
| People | User ids, and the names that go with them, so another Home Assistant can tell whose pours they were | No ids and no names |
| Left out | The guest pages: their codes, that they are live and whether they may be reached from outside. Were they in a file all the same, they are not read. Blind tests that aren't revealed yet (§7c). What Home Assistant's tags are on (§7c), and which entries on the to-do list are Swizzle's (§8a): they belong to that Home Assistant. Uploads that were never put anywhere | The bottle a line names (it is in one home's bar), who made it and when, the house version, favourites, pours |
| Only when ticked, each time | | **Notes** (the version's and the lines'), **where it is from** (the version's `source`, which can be a person), **the rating** (the average and from how many, never whose) |

**Importing** never deletes anything, and nothing is written before the user has seen what it will do.

- **First a look.** The file is read and checked in full, and the panel shows how many bars, items, drinks and so on are new, which are here already, and which are here but say something else, by name. The look is kept for 15 minutes, for the one who made it. If anything in Swizzle changed meanwhile it is looked at again, and a different answer is shown before anything is written.
- **What is new is added.** What is here already stays. What differs **stays as it is here**, unless the user ticks "take the file's". Things are the same thing when they have the same id.
- **Into a new, empty Swizzle** the backup is put back whole: the one bar that every home starts with gives way when nothing was ever put in it.
- **Settings** (units, places, glasses, the shopping list and the scale) are in a backup as they are in use, also those nobody has chosen, since those follow Home Assistant and could be something else where the file ends up. They are taken into an empty Swizzle or with "take the file's". New places are always added, since items stand in them. **A place's sensor** (§6c) comes with a new place. On one that is here already, it is taken like the scale: into an empty Swizzle or with "take the file's", and then only when the file has one. If that Home Assistant has no such sensor, nothing is shown and Settings says it is missing.
- **Every guest page that is on ends** when a backup is put back, and none can be reached from outside until an admin allows that again (§7b). A recipe changes neither.
- **Read-only users** can be added by a backup, never let loose by one: those in the file who are users here stay or become read-only.
- **People.** When the file has users that this Home Assistant doesn't, the panel names them, and the admin can say who each one is here. Their pours, ratings and favourites then belong to that user. Left alone, they stay under the old id, as those of a user who was deleted do. Where both have rated the same pour, the rating that is here stays.
- **The Want to make list** has a drink once: one that is on it here already isn't added again.
- **Prepared evenings** (§7e) are in it, and are counted among the evenings.
- **Collections** (§4) come along like menus. When one is here but says something else and the file's is taken, the drinks that are only in the one here stay in it, after the file's.
- **Photos** come along with what is added. Each is checked and made anew as an upload is (§3). A photo that is missing from the file is left out, and the panel says how many.
- **Pours that are imported take nothing** from any bottle: that was done where they were logged.
- **Older files** go through the same upgrade steps as the store. **Newer ones are refused**, and the panel says to update Swizzle. A file that isn't Swizzle's, is damaged, or speaks of things that aren't in it is refused whole.
- **Limits:** 500 MB for a file, 50 MB for its JSON, 2 GB unpacked. The names of files inside the zip are only looked up, never used as a path.
- **A recipe** that is here already isn't added twice. When its id is here but says something else, what is in the file is added as one more version. The household's own ingredient of the same name and place in the tree is used instead of a second one. Whoever imports it is who made it. A rating in the file is shown, not kept: it isn't one of this household's.
- **After an update** a file can speak of built-in drinks or ingredients that this version doesn't have. A built-in drink comes with its name and becomes one of the household's own; an unknown ingredient is refused by name.

---

## 12. Questions (all settled)

None are open. Q18 to Q20 were settled on 2026-12-31. On 2026-12-29 the maintainer chose the name (Q1) and accepted Q2 to Q10 as proposed. Q11 to Q17 came from the maintainer and were settled on 2026-12-30, when Q6 was also changed. The decision is in **bold**; what it was weighed against follows it.

1. **Name.** Decided 2026-12-29: **Swizzle**, domain `swizzle`, repo `ha-swizzle`. A swizzle is a way of mixing and a family of drinks. No app or Home Assistant integration had the exact name when checked; the nearest is Swizzler, a recipe app on the App Store. (A web search, not a trademark check.)
2. **How exact is the bar?** **Have / low / out by default, millilitres optional per bottle** (§6), against tracking volume everywhere.
3. **Built-in recipes.** **Write 100 to 150 ourselves from the IBA selection**, against adopting an open dataset if its license allows (faster, more recipes, less control over quality).
4. **What counts as a drink.** **Cocktails and mixed drinks, with and without alcohol.** Wine, beer and neat spirits are ingredients, not things Swizzle catalogues. (Changed 2026-12-30 by Q13: they can also be served, logged and rated as they are.)
5. **Rating.** **Five stars with halves**, one number per pour, per user.
6. **Guest menu.** Changed 2026-12-30: **a dashboard card behind the tablet's HA login, and a read-only guest page that a user starts and that ends** (§7b), with ordering later. The first decision, on 2026-12-29, was the card alone, with no page outside the login; showing the menu on a TV and on guests' own phones is worth a page that shows nothing else.
7. **Glassware and tools.** **Not tracked in v1**; a version names its glass and that is all. (Changed 2026-12-31: a version also names the tools it takes, worked out from the recipe, §4. Which ones are owned is still not tracked: nearly every tool has a stand-in, so a missing one seldom stops a drink.) (Since Q15 the glass has a drawing and a stand-in; which ones are owned is still not tracked.) (Tracked later, they could nudge suggestions but should never block a drink.)
8. **Freshness.** **Warn, never block** (§5), with editable defaults.
9. **Languages.** **English and Swedish at the first release; every language Vitola has by 1.0** (firmed up 2026-12-30: the rest were "once the wording has settled", with no promise of when). That is English (US and UK), Swedish, Spanish (Spain and Latin America), German, French, Dutch and Italian, covering all of it: the panel, the cards, the guest page, error texts, and the built-in ingredient and drink names (§11). Assist sentences and answers (§8b) are in the languages Vitola has them in, which are English and Swedish (changed in Phase 7: they were to be in every language the panel has). The set follows Vitola's: a language added there is added here. Where a language differs from another one only here and there (British English from American, Latin American Spanish from Spain's), only what differs is written down. Which languages somebody who speaks them has read is in the readme. Settled while building it (Phase 7): there is one Spanish, as in Vitola: neutral Latin American, which also reads fine in Spain, and Home Assistant's own texts for `es-419` are a copy of `es`. English is spelled the US way, and UK English holds only what differs. Names of cocktails mostly stay as they are in every language; those of ingredients and glasses are what they are called in shops.
10. **Minimum HA version.** **Vitola's, as it stands at the first release.**
11. **More than one bar.** Decided 2026-12-30: **a home can have several bars, each with its own inventory, plus items shared by all** (§4), against one bar with locations, which couldn't say what can be made where you are standing. A bar has a name and an icon but no type, and can be put away for a season.
12. **Weighing bottles.** Decided 2026-12-30: **optional, along with setting the level by eye and reading a scale in Home Assistant** (§6a), against typed amounts only. Have / low / out stays the default (Q2).
13. **Beer and wine.** Decided 2026-12-30: **an item can be served as it is, and then logged, rated and shown in Tonight and to guests** (§4a), for beer and wine drunk soon. Against leaving them as ingredients only, and against a wine cellar, which would be an app of its own. Widened the same day: **soft drinks and bottled water in stock are served as they are by default too, and a glass of tap water is always on offer**, so a guest can ask for a soda or water the same way as a beer.
14. **Ideas from Vitola.** Decided 2026-12-30: **all nine in §7c**: use these first, more like this, want to make, evenings, stats and taste, printed menu and recipe card, labels, blind taste test, your year. Left out: prices and spending, recognising a bottle from a photo (needs AI), published ratings, and what only makes sense for cigars.
15. **Glasses.** Decided 2026-12-30: **every drink, beer and wine included, says what to serve it in, with a drawing** (§4b), against a name alone.
16. **Pictures of ingredients.** Decided 2026-12-30: **a page for the ingredients, and a picture for each, shared by those that look alike** (§4c, §7), against icons alone, and against a picture for every single one.
17. **Pictures of drinks.** Decided 2026-12-30: **a studio picture for each built-in drink, shown only where the household has no photo** (§4d), against the glass alone.
18. **The evening in Home Assistant.** Decided 2026-12-31: **triggers and conditions of Swizzle's own, a switch and two sensors for each bar, and order notifications with buttons** (§8d), against leaving automations to the stock sensors and two events. Guests' names stay out of all of it.
19. **Batches.** Decided 2026-12-31: **a drink can be mixed by the bottle, with the water the ice would have added and a word on whether it freezes, and the bottle is then in the bar** (§7d), against a calculator alone, which would leave the gin bottle fuller than it is.
20. **Temperatures.** Decided 2026-12-31: **a place can have a sensor Home Assistant already has, and Swizzle says how cold a thing stands and whether that suits it** (§6c), against showing the figure alone. What is settled in §6c beyond that is Claude's proposal, not yet reviewed.

---

## 13. Build phases

| Phase | What | Done when |
|---|---|---|
| 0 | Skeleton copied from Vitola: repo, CI, manifest, brand icon, panel shell, storage with migrations, language loading | CI green; an empty panel opens in HA |
| 1 | Ingredient tree (built-in set) and the Bar: one or more bars, items (at a bar or shared), have / low / out, locations, dates, and what is served as it is (§4a) | A real bar can be entered in ten minutes; a second bar can be added, one bottle moved to it, and a bar put away and brought back |
| 2 | Drinks and versions, the first 40 built-in recipes, differences between versions, units, glasses with their drawings (§4b), the Make screen | A recipe can be followed from a phone, and a tweak saved as a version |
| 3 | Matching (§5): Tonight, one short, buy next, "made from", staples, at another bar, beer, wine, and soft drinks and water in groups of their own, the Want to make list; the sensors | Tonight is right for a real bar, checked by hand against 20 drinks, and for two bars that share some items |
| 4 | Pours, of drinks and of what is served as it is: log, ratings, photos, "save as a new version"; amounts: typed, by eye, weighed, a scale in Home Assistant, lowered by pours (§6a) | A bottle weighed, poured from and weighed again shows the right amount, in grams and in ounces |
| 5 | Home Assistant: shopping list, actions, Assist, dashboard cards | First public release |
| 6 | Freshness flags, Use these first, swaps, a "flavoured" switch on the user's own ingredients (§5: until then a pepper vodka added under vodka counts as plain vodka), read-only users, export and import | What is old says so and why; a backup put into an empty Home Assistant gives the same bar and the same Tonight; a read-only user meets no button that is refused |
| 7 | Menus and scaling for guests, evenings, printed menu and recipe card, More like this, the guest page on TVs and phones (§7b), the full recipe set, every language Vitola has (Q9) | 1.0 after a stretch of real use, in all of Vitola's languages |
| 8 | Ordering from the guest page, the blind taste test, also on guests' phones, and the optional link to Vitola's (§7b, §7c) | An evening's orders come in, are made and logged, and leave no names behind |
| 9 | Stats and your taste, your year, QR and NFC labels (§7c) | The figures match a log counted by hand; a label opens the right page on an iPhone and on Android |
| After 9 | The Ingredients page, and pictures of the ingredients (§4c, §7) | Every ingredient has its page and its picture |
| After 9 | Studio pictures of the built-in drinks (§4d) | Every built-in drink has its picture |
| After 9 | Collections (§4, §7) | One can be made, filled, put in order, filtered by, made into a menu and deleted |
| After 9 | Temperatures: a sensor on a place, serving ranges, the freezer advice for the real temperature (§6c, §7d) | A beer in a fridge with a sensor shows the right figure in °C and °F, follows the sensor, and shows nothing when the sensor is silent |
| After 9 | Ticked off means bought (§8a) | Something Swizzle put on a real to-do list and that is ticked off there is back in the bar, also when Home Assistant was off meanwhile, and one tap undoes it |
| 10 | The evening in Home Assistant: triggers, conditions, entities for each bar, order notifications (§8d) | An automation made in the editor, without YAML, pulses a light when a guest asks for a drink; the order is settled from a phone's notification, on an iPhone and on Android; no guest's name is in any state, event, trace or notification. Built 2026-12-31; the two phones are still to be tried |
| 11 | Batches and the freezer bottle (§7d) | A 700 ml bottle of Negroni is worked out, made, poured from until it is empty and undone once, and the tracked bottles and the log are right at each step |
| After 11 | Preparing an evening (§7e) | Drinks picked days ahead give a list that goes on a to-do list; on the day it is started, and a guest orders from its menu |
| After 11 | Ready-made automations (§8e) | Each one can be made from its form in the editor, and works in a real Home Assistant of the lowest and the newest version |
| 12 | More dashboard cards (§7a), homemade things (§6d), how-to pages (§7.1); for 0.6.0 | Each card can be picked, set up and read on a phone and on the wall; a bottle of ginger syrup made today holds what was made, says when it is past its best, and can be undone; each step that has a how-to page leads to it, and back |
| After 12 | Pictures of the tools and the techniques (§4e) | Every tool under "You need" and every how-to page has its picture, and they can be made out on a phone |

Phases 1 to 3 are the product; if Tonight isn't trustworthy by the end of Phase 3, nothing after it matters.
