# Swizzle

**Home bar, recipes and drink log for Home Assistant.**

<p>
  <img src="docs/screenshots/tonight.jpg" alt="Tonight: what to use first, and what can be made now" width="200">
  <img src="docs/screenshots/drink.jpg" alt="A drink: its picture, its versions and what is a riff on it" width="200">
  <img src="docs/screenshots/make.jpg" alt="Make: the recipe in large type" width="200">
  <img src="docs/screenshots/drinks.jpg" alt="Drinks: search and filters, and what is missing for each" width="200">
  <img src="docs/screenshots/bar.jpg" alt="The Bar: every bottle with have, low or out, and what is left in it" width="200">
  <img src="docs/screenshots/evening.jpg" alt="An evening that is prepared: what will be served and what to buy" width="200">
  <img src="docs/screenshots/stats.jpg" alt="Stats: what was made, by kind of drink and by spirit" width="200">
  <img src="docs/screenshots/guests.jpg" alt="The guest page: the menu on a guest's phone" width="200">
  <img src="docs/screenshots/orders.jpg" alt="The evening on a dashboard: what guests have ordered, and what was made last" width="200">
  <img src="docs/screenshots/homemade.jpg" alt="An ingredient's page: how to make ginger syrup at home" width="200">
  <img src="docs/screenshots/howto.jpg" alt="A how-to page: layering, with a picture, the tools it takes and the steps" width="200">
  <br>
  <img src="docs/screenshots/cards.jpg" alt="Six of the dashboard cards" width="800">
  <br>
  <img src="docs/screenshots/cards-more.jpg" alt="More cards: a drink, Buy next, In the freezer, Want to make and Last made" width="800">
  <br>
  <img src="docs/screenshots/cards-dark.jpg" alt="The cards in dark mode, with two orders from guests waiting" width="800">
</p>

> **Status: new.** Everything below works. What it does and why is in [SPEC.md](SPEC.md).

Swizzle answers one question at a glance: what can I make right now, and what one purchase would open up the most? It puts three things together:

- **Recipe book**: drinks, each with one or more versions (the classic, your own, a friend's).
- **Bar**: what you have at home, from bottles and bitters to limes and eggs.
- **Log**: what you made, which version, and how it was.

It runs inside Home Assistant, with no extra server, no account, and no AI or cloud calls of its own.

It is in **English (US and UK), Swedish, Spanish, German, French, Dutch and Italian**, and follows the language in your Home Assistant profile. Spanish, German, French, Dutch and Italian are new, and nobody who speaks them has read them yet: corrections are welcome as issues. In other languages it is in English.

## Install

Needs Home Assistant 2026.11 or later.

1. Open the repository in the Marketplace:

   [![Open Swizzle in the Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=viktr68&repository=ha-swizzle&category=integration)

   Or go to **Settings → Marketplace → Add from link**, paste `https://github.com/viktr68/ha-swizzle` and pick **Integration**.
2. Download Swizzle there and restart Home Assistant.
3. Go to **Settings → Devices & services → Add integration** and pick **Swizzle**. It appears in the sidebar.

By hand instead: copy `custom_components/swizzle` into the `custom_components` folder of your Home Assistant configuration, restart, and do step 3.

To remove it, delete Swizzle under Devices & services, and then in the Marketplace.

Everything you write is kept in Home Assistant, in `.storage/swizzle.data` and, for photos, the `swizzle/photos` folder. Home Assistant's own backups include both.

## What works today

- **Tonight**: what you can make at the bar you stand at, what needs a bottle from another bar, and what is one purchase away. Beer, wine and soft drinks too.
- **Shopping**: what has run out, and which purchase would open up the most drinks. Pick a to-do list in Settings, and you can add things to it with one tap. Tick them off there, and Swizzle marks them as bought, with an Undo.
- **Want to make**: drinks to try. Swizzle tells you when you can make one.
- **Drinks**: search by name or ingredient. Filter by kind, by spirit, or by occasion: welcome drinks, before or after dinner, brunch, summer or winter. Each drink has one or more versions, with a picture of the glass, the tools it takes and the steps written out.
- **Your own version**: change anything in a recipe and save it as a version of your own. The original stays, and Swizzle shows what differs. Every version can have its own photos, the built-in ones too.
- **Make**: the recipe in large type for a phone or tablet at the bar, for one or several drinks, in ml, cl or oz.
- **How to**: short pages on shaking, stirring, muddling, a citrus twist and the like, each with a picture of how it is done. The steps of a recipe link to them.
- **Batches**: a drink by the bottle, for a party or for the freezer. Say how big the bottle is, or how many drinks you want, and Swizzle works out the amounts, the water that the ice would have added, and whether it stays liquid in the freezer. The bottle then stands in your bar with what is left in it, and you log drinks from it with one tap.
- **More like this**: on a drink's page, other drinks like it and why. The same for a beer or a wine you have at home, and "Something like…" in Tonight's filter.
- **Collections**: your own groups of drinks, such as "Christmas" or "Dad's favourites". See which of them you can make now, filter Tonight and Drinks by one, or make a menu from it.
- **Menus**: a list of drinks, beers and wines for guests. Say how many are coming, and Swizzle tells you what it takes and what to buy. A menu can belong to one of your bars.
- **Prepare an evening**: pick the drinks, days ahead if you like, from all recipes or from a menu, and say how many are coming. Swizzle adds it all up, looks at what you have, and lists what to buy, such as "2 × 700 ml" of gin and 8 limes, for your shopping list in one tap. It also says what you can do ahead. When the guests come, you start the evening from there.
- **Evenings**: start one when guests come, and what you log at that bar is kept together, with photos and notes. It never counts drinks per person.
- **A guest page**: tonight's menu on your guests' phones or on a TV, by a QR code and without a login. See [below](#the-guest-page).
- **Blind taste tests**: versions of a drink, or a few beers or wines, as #1, #2 and so on. Everyone scores them, and then you reveal which was which.
- **On paper, and as an image**: print a menu in one of two styles, or save it as an image. A recipe can be an image too, to send to a friend. Both are made on your own device.
- **Bar**: have, low or out for everything you keep at home, in one or more bars.
- **Which bottles will do**: a recipe that asks for bourbon names the bourbons you have, each with a link.
- **The good bottle**: mark it as kept out of drinks, and no recipe counts it or suggests it. What is drunk on its own shows how: neat, with water or on the rocks.
- **Ingredients**: every ingredient Swizzle knows, each with a page of its own: what counts as it, whether you have it, and what to make with it. Add your own, with photos. The link is in the Bar tab.
- **Homemade**: recipes for the syrups that are usually made at home, such as ginger syrup, grenadine and orgeat, on their own pages. Change them, or write one for an infusion of your own. Tap Made today, and Swizzle knows how much there is and how long it keeps.
- **Log**: tap Made it, and give the drink stars, a note and photos. Log a beer or a glass of wine too. Made it differently? Save it as a version.
- **Stats and your taste**: which drinks you make, which are the best rated and which version won, and what those you rate high have in common. From December also a look back at the year. It never counts how much anybody had.
- **Labels**: a QR code for a bottle, a shelf or a bar. See [below](#labels-and-nfc-tags).
- **Use these first**: what won't keep much longer, and what to make with it. Swizzle tells you what is past its best and why, and still lets you use it. The days are a hint about taste, not food-safety advice, and you can change them.
- **Swaps**: say once that bourbon will do for rye. Swizzle then counts it, and always says so.
- **How cold it is**: pick the temperature sensor in your fridge or freezer for a place in Settings, and Swizzle shows how cold the beers and wines there are, and whether that suits each of them. You can change what suits it. The sensor measures the air, so something just put in isn't that cold yet.
- **How much is left**, if you want to know: type it, set it by eye, or weigh the bottle, also with a scale in Home Assistant. Drinks you log lower it.
- **Who may only look**: an admin can pick people at home who see everything and log their own drinks, but change nothing else.

## The guest page

Your guests scan a QR code and see tonight's menu on their own phones, in their own language: a picture, what is in each drink, the glass and roughly how strong it is. "Help me choose" asks up to three questions and suggests something. On a TV or a tablet it is a menu for the whole room, with the code beside it.

<a href="docs/screenshots/guest-order.mp4"><img src="docs/screenshots/guest-order.gif" alt="A guest orders a Whiskey Sour on their phone, it shows up on the dashboard, and after Made it the guest sees that it is ready" width="480"></a>

A guest orders a drink, with ordering turned on. Also [as a video](docs/screenshots/guest-order.mp4).

- **To start it:** Menus or Tonight → Guest page. Pick a menu, or "whatever can be made now", and how long it should be there. It ends by itself.
- **With several bars,** each can have its own guest page at the same time, with its own menu and QR code. What guests order says which bar it is for. When a bar is put away, its page ends.
- **What guests see** is a short, fixed list. Never what you have at home, your log, ratings, notes or anybody's name. Mark a drink or a bottle "Not on the guest menu" and it is left out.
- **No login** means that whoever has the link sees the menu until the page ends. The link stops working then, and a new page has a new one. It opens nothing else in Home Assistant.
- **On your own network only**, unless an admin allows the address you use from outside, in Settings in the panel. Guests need to be on your Wi-Fi.
- **Let guests do more,** if you want to. Each of these is a switch when you start the page, and off by default:
  - **Order a drink:** "I'd like this one" on their phones puts it in a queue on Tonight, with a first name if they give one. Nothing is logged until you tap Made it, and the names are forgotten.
  - **Score a blind taste test** on their own phones. The reveal goes up on the large view.
  - **Go to Vitola's guest page,** when you have [Vitola](#related) and its guest page is on.
- **On a TV:** open the short address the panel shows in the TV's web browser, and type the code it gives you into the panel. On a tablet, open the link's large view.

## Labels and NFC tags

A label on a bottle, a shelf or a bar opens its page in Swizzle when you scan it with your phone. Scanning only opens the page and never changes anything. A label holds an address and nothing secret, and whoever scans it has to be signed in to Home Assistant.

- **To make them:** Settings in the panel → Labels, or "Make a label" on the page of a bottle or a shelf. Pick a size and what to label, and print them at full size, or save them as an image.
- **What they open:** a bottle's page, with have / low / out at the top; what stands on a shelf; or Tonight for that bar.
- **App or web address:** the usual choice opens the Home Assistant app, and goes on working if your address changes. A web address opens in the phone's browser.
- **NFC tags:** add a tag in the Home Assistant app under Settings → Tags, and then say on the Labels page what it is on. The phone that scans it gets a notification that opens the page. An app that writes NFC tags can put the label's link on the tag instead, and then the page opens straight away.

## Backup and sharing

- **Save a backup** (Settings in the panel, for admins): everything in Swizzle in one file, with or without the photos. It holds the names and ratings of those at home, so keep it to yourself.
- **Share a recipe** (on the drink's page): a small file that another Swizzle can import. Nobody's name is in it, and notes, source and rating only when you tick them.
- **Import a file** (Settings in the panel): you see what is new and what differs before anything is written. Nothing is deleted, and what you have stays as it is unless you choose the file's.

## Dashboard cards

Eleven cards, ready in the card picker as soon as Swizzle is set up. There is no resource to add.

- **Swizzle: Tonight**: what can be made now, as a list or as tiles. On a tablet by the bar it is a menu for your guests. Narrow it to an occasion, a collection, what is alcohol-free or your favorites, and have more than one.
- **Swizzle: A menu**: one of your menus, with what can't be made right now dimmed.
- **Swizzle: Bar status**: what is past its best, what is out and what is running low.
- **Swizzle: Use these first**: what won't keep much longer, and what to make with it.
- **Swizzle: A drink**: one recipe that you pick, or a new one each day or week from what you can make.
- **Swizzle: Drink of the day**: the same card, set to a new drink each day.
- **Swizzle: Buy next**: the purchases that would open up the most drinks.
- **Swizzle: In the freezer**: the batches you have mixed, and what stands in the freezer. A place called Freezer is found by itself; if yours has another name, pick it on the card.
- **Swizzle: Want to make**: the household's list, with what can be made now marked.
- **Swizzle: Last made**: the latest drinks in the log, with their stars.
- **Swizzle: The evening**: the evening that is on, what guests have ordered with Made it and Not this one, and what was made last. For the host: guests' first names are on it.

Each has a settings form. With several bars, pick which one the card is for. **Large** makes everything on a card bigger, for a tablet on the wall.

## Voice

Ask Assist, in English or Swedish:

- "What can I make?", "What can I make with gin?", "What drinks can we make at the cellar bar?"
- "How do I make a Negroni?"
- "Do we have Campari?", "What beer do we have?"
- "We're out of limes." Swizzle marks them as out and puts them on your shopping list, if you have picked one.
- "I made a Negroni."

**One step first:** Home Assistant doesn't let an integration bring its own sentences. Copy the file for your language into your configuration folder, and restart:

| Language | Copy | To |
|---|---|---|
| English | [`docs/assist/en/swizzle.yaml`](docs/assist/en/swizzle.yaml) | `custom_sentences/en/swizzle.yaml` |
| Swedish | [`docs/assist/sv/swizzle.yaml`](docs/assist/sv/swizzle.yaml) | `custom_sentences/sv/swizzle.yaml` |

If you use an AI agent as your assistant, skip this: it gets the same abilities by itself when it is allowed to use Assist. Swizzle makes no AI calls of its own.

## For automations

**Pick them by name** in the automation editor, no YAML needed:

- **When:** a guest ordered something, a drink was made, an evening started or ended, something ran out, something is close to its last good day, or a drink you want can be made. Most can be for one bar only.
- **If:** an evening is on, a drink can be made, or something is in stock.

For example: when a guest orders something, pulse the light over the bar.

**Each bar is a device**, so you can put it in an area. It has a switch for the evening, which a scene can turn on; whether its guest page is live; and how many orders wait. The switch doesn't start the guest page.

**A notification for each order:** pick phones under "Tell of orders" in Settings in the panel. It names the drink and has two buttons, Made it and Not this one, that do the same as on Tonight. They need the phone to be unlocked, and Android 12 or later. A guest's name is never in a notification, nor in anything an automation gets.

### Ready-made automations

Six automations where you only fill in a short form: which light, who to tell, which bar. Home Assistant calls them blueprints.

| What it does | Add it |
|---|---|
| Blinks a light when a guest orders something, and leaves it as it was | [![Import `swizzle_order_light`](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fviktr68%2Fha-swizzle%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fswizzle_order_light.yaml) |
| Does what you choose when an evening starts, such as turning on a scene. When it is over, it puts the lights back and does what you choose for that | [![Import `swizzle_evening`](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fviktr68%2Fha-swizzle%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fswizzle_evening.yaml) |
| On the days you pick, tells you what is close to its last good day | [![Import `swizzle_use_first`](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fviktr68%2Fha-swizzle%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fswizzle_use_first.yaml) |
| Tells you when a drink on your Want to make list can be made. Can wait until quiet hours are over | [![Import `swizzle_want_ready`](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fviktr68%2Fha-swizzle%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fswizzle_want_ready.yaml) |
| Tells you when a beer, a wine or a soft drink has been too warm for a while. Can wait until quiet hours are over. Needs a temperature sensor on its place, picked in Settings | [![Import `swizzle_too_warm`](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fviktr68%2Fha-swizzle%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fswizzle_too_warm.yaml) |
| Tells you late at night if an evening or a guest page is still on | [![Import `swizzle_still_on`](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fgithub.com%2Fviktr68%2Fha-swizzle%2Fblob%2Fmain%2Fblueprints%2Fautomation%2Fswizzle_still_on.yaml) |

1. Tap the button and import it. It is then under **Settings → Automations & scenes → Blueprints**.
2. Tap it there, fill in the form and save. Make as many automations from it as you like, such as one for each bar.

**By hand instead:** copy the files you want from [`blueprints/automation`](blueprints/automation) into `blueprints/automation/viktr68/` in your configuration folder. They show up under Blueprints without a restart. If you replace one there later, reload the automations under **Developer tools → YAML**.

- **Who to tell** can be your phone with the Home Assistant app, or anything else in Home Assistant that sends messages.
- **In English only:** Home Assistant can't translate the forms. You can write the title of each notification in your own language; the names in it are in Home Assistant's.
- **They don't update with Swizzle.** To get a newer one, choose **Re-import blueprint** in its menu. That replaces the file, also if you changed it.
- **To get guests' orders on your phone,** with buttons, you need none of these: see "A notification for each order" above.

### Actions, sensors and events

| Action | What it does |
|---|---|
| `swizzle.what_can_i_make` | Answers with everything that can be had now, the best guess first |
| `swizzle.get_recipe` | Answers with a recipe, also as a text to read out |
| `swizzle.log_pour` | Logs a drink, or a beer or a glass of wine |
| `swizzle.set_item_status` | Sets something in the bar to have, low or out |
| `swizzle.add_to_shopping_list` | Puts things on the to-do list picked in Settings |

All of them answer with data. The fields are described where you pick the action in Home Assistant. Drinks, things and bars go by name or id. For example, a button that logs the house drink:

```yaml
action: swizzle.log_pour
data:
  drink: Negroni
  bar: Living room
```

| Sensor or event | What it tells |
|---|---|
| `sensor.swizzle_ready` | Drinks you can make now; their names, by bar, in the attribute `bars` |
| `sensor.swizzle_one_short` | Drinks one purchase away; the best purchases in `buy_next` |
| `sensor.swizzle_low`, `sensor.swizzle_out` | How many things are running low or out; their names in `items` |
| `sensor.swizzle_past_best` | How many things are past their best; their names in `items`, and what is close to it in `close` |
| `sensor.swizzle_too_warm` | How many of the beers, wines and soft drinks you serve stand too warm, by the temperature sensor on their place; their names in `items` |
| `switch.swizzle_<bar>_evening` | On while an evening is on at that bar |
| `binary_sensor.swizzle_<bar>_guest_page` | On while that bar's guest page is live |
| `sensor.swizzle_<bar>_orders_waiting` | How many orders wait at that bar |
| Event `swizzle_pour_logged` | Something was logged: `drink` and `version`, or `item`; `servings`, `bar`, `who` |
| Event `swizzle_want_ready` | A drink on the Want to make list can now be made: `drink`, `drink_id`, `bars` |

## Development

```bash
python3.14 -m venv .venv
.venv/bin/pip install -r requirements_test.txt
.venv/bin/pytest
```

The panel is TypeScript and Lit in `frontend/`, built into `custom_components/swizzle/frontend/`. The built files are committed, and CI checks that they match the source.

```bash
cd frontend
npm ci
npm run build
npm test
```

New pictures of ingredients are square, and named after the `picture` in `data/ingredients.json`, such as `gin.png`. This makes both sizes of them and says which are still to be made; build afterwards, and commit the pictures with what was built:

```bash
.venv/bin/python frontend/scripts/ingredient-pictures.py <folder with the pictures>
```

New pictures of drinks work the same way, but are at least 720 px and named after the drink's `id` in `data/recipes.json`, such as `negroni.png`. A drink that looks just like another can name that one's id as its `picture` instead of having its own:

```bash
.venv/bin/python frontend/scripts/drink-pictures.py <folder with the pictures>
```

Those of the tools and the how-to pages are named after the ids in `frontend/src/recipes.ts` (`TOOLS`) and `frontend/src/howto.ts` (`HOWTOS`), such as `bar_spoon.png` and `stirring.png`:

```bash
.venv/bin/python frontend/scripts/tool-pictures.py <folder with the pictures>
```

## Related

[Vitola](https://github.com/viktr68/ha-vitola), a cigar humidor and tasting journal for Home Assistant, is Swizzle's sibling. The two are separate integrations and share no code at run time. When both have a guest page on, Swizzle's can have a link to Vitola's.

## Pictures

The pictures of the glasses, the ingredients, the drinks, the tools and the techniques were made with an AI image generator (Google Gemini) for Swizzle.

## License

[MIT](LICENSE)
