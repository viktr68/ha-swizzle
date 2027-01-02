# Changelog

Each version here is a GitHub release whose tag equals the `version` in `custom_components/swizzle/manifest.json` (no leading `v`).

## 0.7.0

- On a drink's page, the button under the versions adds a photo to the version that is picked. The one for the drink as a whole is further down, and says what it is for.
- A photo of the house version is shown for it, also when the drink has a photo of its own.
- Tonight, and its dashboard card, have every version that can be made, each on a row of its own.
- In English, a recipe says "missing" beside what you don't have, instead of "not at home".
- Pictures of the tools: each one under "You need" shows what it looks like, on a drink's page and in Make.
- Every how-to page has a picture of how it is done, and names the tools it takes.

## 0.6.0

- Five more dashboard cards: Drink of the day, a new drink each day from what you can make; Buy next, the purchases that open up the most drinks; In the freezer, your batches and what stands in a place that is a freezer; Want to make; and Last made.
- Every Swizzle card has a Large setting, for a tablet on the wall.
- Make it at home: recipes for 13 syrups, among them simple, honey, ginger and cinnamon syrup, grenadine, orgeat and lime cordial, on the page of each. What goes in, how much it makes, the steps, and how long it keeps, for half, once, twice or three times the recipe. Write your own in its place, or a recipe for an infusion of your own.
- Made today, under such a recipe: the bottle then holds what you made, what went in is taken from the bottles you keep track of, and how long it keeps counts from that day. There is an Undo.
- The Ingredients page can show only what can be made at home.
- How to: short pages on shaking, dry shaking, stirring, muddling, a citrus twist, a salt or sugar rim, layering and measuring. The steps of a recipe link to them, and so does Drinks.
- Which bottles will do: each line of a recipe names the bottles you have that it can be poured from, with a link to each.
- Keep it out of drinks: a switch for the good bottle. No recipe counts it, suggests it or is logged from it, and it stays in Tonight and on the guest page as something to drink on its own.
- How it is served: neat, with water or on the rocks, for spirits and liqueurs that are served as they are. What is usual is filled in, and you can change it for a bottle.
- Ready-made mixes: five new ingredients, such as Bloody Mary mix and Margarita mix. The Bloody Mary, Margarita, Piña Colada, Mojito, Old Fashioned and Whiskey Sour each have a second version, With a mix. Swizzle uses a mix you have, and never tells you to buy one unless you make that the house version.
- A drink opens on the version you tapped: when Tonight says it can be made with a mix, that is the recipe you get.
- Seven more built-in drinks, 255 in all: Bacardi Cocktail, Picon Bière, Chicha Sour, Algarrobina Cocktail, Refajo, Fidel Castro and Cucaracha.
- Tequila Soda and Charro Negro, as versions of the Ranch Water and the Batanga.
- Four more ingredients: Picon, chicha morada, algarrobina and Colombiana.
- Every built-in drink has a picture now, also the 30 that showed their glass in 0.5.0.
- The texts in all seven languages have been gone over. Words that were cut off on a phone fit, and in English guests "order" a drink everywhere, as in the other languages.

## 0.5.0

The first public release.

- The skeleton: Swizzle can be added to Home Assistant and shows its panel in the sidebar.
- The Bar: what you have, in one or more bars or shared by them all, with have / low / out on every row, spares, counts, dates, places and notes. Move a bottle, or some of the spares, to another bar; put a bar away for the season and bring it back.
- Some 300 built-in ingredients, found by name or by a well-known name on the bottle, and your own next to them.
- Ingredients: a page with all of them, linked from the Bar. Each has a page of its own, with what counts as it, whether it is at home and at which bar, and which drinks it can go in. Add your own there without putting it in a bar, change it, and give it photos.
- Pictures of the ingredients, at each line of a recipe and wherever they are listed. One of your own that is not a kind of anything built in shows an icon until you add a photo. The picture is large at the top of the page of an ingredient or a bottle, and your own photo goes first.
- Beer, wine, soft drinks and the like show your photo in every list and on the guest page, else the picture of what they are, and the glass only when there is neither.
- Pictures of the built-in drinks, large on a drink's page, in the lists, on the cards, on the guest page and on recipe cards. All but the 30 newest have one, and those show their glass until then. Your own photo always goes first; a drink you added has only your photos, and shows its glass until there is one.
- Where a drink is from, on its page and as a filter by country or part of the world, for the built-in drinks whose origin is well established. Change it, or say it for your own.
- Drinks: 248 built-in recipes, 17 of them without alcohol, to search and follow, and your own next to them. A drink can have several versions, one of them the house version; a search finds each of them by name. Search for a brand or one of your bottles, such as Grand Marnier, to see what it can go in. Hide the built-in drinks you don't want.
- Change a recipe and save it as a new version: the original stays, and the drink's page shows what differs. Two versions can be compared side by side.
- Make: a recipe in large type, for 1 to 8 times the recipe, in ml, cl or oz.
- Make a batch: a drink by the bottle, from its page or from Make. Pick the size of the bottle or the number of drinks, and how it will be served; Swizzle works out what goes in the bottle, how much water, what waits until you serve it, how strong it gets and whether it stays liquid in the freezer. The water is a starting point: taste it.
- A jug for the same day: drinks that are mostly juice, such as a Bloody Mary, a Screwdriver or a rum punch, can be mixed ahead too. The juice, salt and pepper start in the bottle, and Swizzle says to drink it the same day.
- I made it takes what went in the bottle from your bar, once, and puts the bottle there with a place and a number of drinks. Tonight shows it first when what is added is at home too. Made it, from the bottle logs a drink and lowers the batch, not the spirits. While there is some left, the drink counts as ready: guests see it and can order it, and so do the sensor, the cards and Assist. A batch keeps as long as what goes off first in it, and is in the backup file.
- You need: every recipe names the tools it takes, such as a shaker, a strainer, a muddler or a citrus press, on the drink's page and in Make. They are worked out from the recipe, so your own versions get them too.
- 36 glasses, one for each drink and each style of beer and wine: each with a picture. Change it for a style or for one bottle.
- A setting for ml, cl or oz. The form for a recipe opens in that unit too, whatever the recipe was written in, with a switch that converts all its lines.
- An ingredient that a recipe uses can't be deleted.
- Soft drinks and bottled water start out as served as they are, like beer and wine, and so does what you add under one of them.
- Tonight: what you can make at the bar you stand at, what you can make if you fetch a bottle from another bar, and what is one purchase away. Beer, wine, and soft drinks and water have groups of their own. Filter by kind, occasion, spirit and strength, or let it surprise you.
- Swizzle knows that lemons are lemon juice, that sugar and water are syrup, and that water, ice, sugar and salt are at home unless you say they are out.
- A flavoured spirit, such as citrus vodka or spiced rum, only counts when the recipe asks for it.
- Every drink shows whether you can make it, and each line of its recipe what is missing, where to fetch it, or how to make it.
- Have it: when a recipe says something isn't at home and it is, one tap opens the form to add it, and saving brings you back to the drink.
- Shopping: what has run out, and which purchase would open up the most drinks.
- Want to make: a list for the household of drinks to try, or a beer or wine by name. Swizzle marks a drink there when you can make it, and sends the event `swizzle_want_ready`.
- Famous shots: 15 of them, layered, dropped into a glass, or served with a beer, a brine or salt and lime beside them.
- Occasions: drinks are marked as welcome drinks, for before or after dinner, for brunch, for summer or for winter, with a filter in Tonight and Drinks. Mark your own drinks the same way, and change it for the built-in ones on the drink's page. Guests who tap Help me choose on the guest page can ask for a welcome drink, or for something before or after dinner.
- Drinks for many: a punch for a bowl, and glögg and mulled wine heated in a pot, with the amounts for the whole batch and how many it serves.
- Sensors for drinks ready to make, drinks one purchase away, what is running low and what is out.
- The Log: tap Made it on a drink or while you make it, or log a beer or a glass of wine from Tonight. Each one can have stars with halves from everyone at home, a note, who it was for, and photos. Correct or delete it, and what it took from the bar is put back.
- Made it differently this time? Write down what you changed, and save it as a new version if you liked it.
- Favourites, and filters for them and for drinks you haven't made yet. Each version of a drink can be a favourite by itself, and the filter lists it by name.
- How cold it is: give a place, such as the fridge, a temperature sensor you have in Home Assistant. Swizzle then shows how cold it is there, in °C or °F, and whether that suits each beer, wine or soft drink, with a range for each kind that you can change. A batch in the freezer gets its advice for the real temperature. A sensor that is unavailable, or silent for a day, shows nothing. `sensor.swizzle_too_warm` counts what stands too warm, and the guest page can show how cold a beer is, if you want it to.
- How much is left in a bottle, for those who want to know: type it, set it by eye on a drawing, or weigh it in grams or ounces, also with a scale in Home Assistant. Drinks you log lower it, and a drink that needs more than is left is shown as missing something.
- Photos of drinks, of each version of a drink, and of bottles. A version without one shows the classic's, and says so. In lists and on the dashboard cards the photo takes the place of the picture that came with Swizzle, or of the glass. They are kept in Home Assistant's config folder and shown only to who is signed in.
- Logging a drink ticks it off the Want to make list, and sends the event `swizzle_pour_logged`.
- The shopping list: pick a to-do list in Settings, and add what is out, or what is worth buying next, with one tap. What is already on it isn't added twice.
- Ticked off means bought: tick off something Swizzle put on that list, and it is back in the bar, also if Home Assistant was off meanwhile. Shopping shows it with an Undo, and unticking it within an hour undoes it too. When Swizzle can't know which bar it was for, or has no bottle to go by, it asks in Shopping instead. What you typed on the list yourself is left alone. A new bottle beside one that still has some in it counts as an unopened spare, also with the Bought button. Todoist hides what is ticked off, so there you mark it as bought in Swizzle as before.
- Dashboard cards: Tonight as a list or as tiles, A menu, Bar status, and A drink. Each has a settings form and can be for one bar. Tonight can be narrowed to an occasion, a collection, what is alcohol-free or your favorites, and A drink can pick a new one by itself each day or week. The evening is a card for the host: the evening that is on, or the next one, with the guests' orders to settle right there.
- The evening in Home Assistant: each bar is a device with a switch for the evening, whether its guest page is live, and how many orders wait. So a scene can start an evening, and lights and music can follow it.
- Triggers and conditions of Swizzle's own in the automation editor, without YAML: a guest asked for something, a drink was made, an evening started or ended, something ran out or comes close to its last good day, a drink you want can be made; and if an evening is on, a drink can be made or something is in stock.
- Ready-made automations, as Home Assistant blueprints with a short form: blink a light when a guest asks for something, do what you choose when an evening starts and ends, and tell you, on a phone or in another way, what to use first, that a drink you want can be made, that something is too warm, or that an evening or a guest page is still on late at night. Two of them can keep quiet at night. See the readme for how to get them.
- A notification on the phones you pick when a guest asks for something, with buttons for Made it and Not this one. Off until you pick phones in Settings. A guest's name is never in it, nor in anything else in Home Assistant.
- Voice: ask Assist what you can make, how to make a drink and what you have, and tell it what you are out of or what you made. In English and Swedish. It needs a file copied once, see the readme; AI agents get the same as tools.
- How long things keep: Swizzle says when something is past its best or close to it, and why ("opened 4 months ago"), on the bottle and on the drinks that use it. It still counts as there; you decide. The days are set for you and can be changed for every ingredient. They are a hint about taste, not food-safety advice.
- "Opened today" and "Bought today": one tap in the Bar.
- Use these first: what is close to its best-before day and what to make with it, at the top of Tonight and as a dashboard card. The Bar status card shows what is past its best, and so does a new sensor, `sensor.swizzle_past_best`.
- Swaps: say once that bourbon will do for rye, and drinks that need rye can be made, always with the swap named. Swizzle never swaps by itself.
- A "flavoured" switch on your own ingredients: a pepper vodka of your own no longer counts as plain vodka.
- Who may only look: an admin picks those who can see everything and log their own drinks, but change nothing else.
- Backup and files: save everything in Swizzle as a file, and share a recipe as one, without names, notes or ratings unless you tick them. Importing shows what will be added first, deletes nothing, and keeps what you have unless you say otherwise.
- Actions for automations: `swizzle.what_can_i_make`, `swizzle.get_recipe`, `swizzle.log_pour`, `swizzle.set_item_status` and `swizzle.add_to_shopping_list`.
- Collections: your own groups of drinks, such as "Christmas" or "Dad's favourites", in your own order and with a note. Add a drink from its own page or from the collection, see which can be made now, filter Tonight and Drinks by one, and make a menu from it. Guests never see them.
- Menus: put together what guests can choose from, in your own order, with what can be made now marked. Say how many are coming, and see what it takes, what is at another bar and what to buy, all of it to the shopping list with one tap.
- Prepare an evening: say when, where and how many are coming, and pick what will be served, one by one with the filters of Drinks or from a menu, also what you can't make yet. Decide for each whether guests see it on their menu or only you serve it. It is saved, and can be opened again and changed until you start the evening from it.
- What to buy for guests, for a prepared evening and for a menu: everything added up over all drinks, less what is left in your bottles and what is mixed ahead, in bottles, cans and whole fruit. Ice and garnish are on it, and what is running low. Tick what you want, and it goes on the shopping list with the amounts. Below it is what to fetch from another bar, what can be done ahead and which juice to squeeze on the day.
- With several bars, a menu can belong to one of them. Its page, a guest page, an evening and a new menu card then start with that bar, and you can still pick another each time.
- Evenings: start one when guests come. What is logged at that bar joins it, and its page keeps the menu, what was made, the ratings, notes and photos. It never counts drinks per person.
- The guest page: tonight's menu on your guests' phones, by a QR code and without a login, and on a TV or a tablet for the whole room. It shows a picture, what is in a drink, the glass and roughly how strong it is, helps to choose, and says what just ran out. It ends by itself, opens nothing else, and is on your own network only unless an admin allows more.
- With several bars, each can have its own guest page at the same time, with its own menu, code, end and orders. Starting or ending one leaves the others alone, and Tonight says which bar an order is for. A blind taste test is held at a bar, and that bar's page shows it. The guest page of a bar ends when the bar is put away or deleted.
- "I'd like this one": let your guests ask for a drink, a beer or a glass of water from their own phones, with a first name if they like. It comes up in Tonight, and is logged when you say you made it. The names aren't kept anywhere. Off unless you turn it on when you start the guest page.
- Blind taste tests: two to four versions of a drink, or a few beers or wines, as #1, #2 and so on. Only whoever set it up sees what the numbers are until the reveal. Everyone at home can score, you can write down scores for guests, and with a switch on the guest page they score on their own phones and the reveal goes up on the TV. The version everybody liked best can be made the house version with one tap.
- With Vitola's guest page on at the same time, yours can have a link to it.
- Stats: for the last 12 months, this year or all time, which kinds of drinks you make and from what, the most made, the best rated, new ones you tried, and which version won. Your taste: once you have rated ten drinks, how those you rate high differ from the rest. It is about the drinks, never about how much anybody had.
- Your year: from December, a look back with photos, the best rated, your favorites, the version that changed most, new drinks and evenings.
- Labels with a QR code for a bottle, a shelf or a bar, in three sizes, to print or save as an image. Scanning one only opens its page: a bottle's has have / low / out at the top, a shelf's shows what stands there, and a bar's opens Tonight for that bar. They need the usual Home Assistant login. Home Assistant's own NFC tags work too.
- "Not on the guest menu": a switch on a drink or a bottle that leaves it out of everything guests look at.
- Print a menu, or save it as an image, in one of two styles. Make a recipe card: a recipe as an image, light or dark, with your photo or the glass. All of it is made on your own device.
- More like this: other drinks like the one you look at, and why, and the same for the beers and wines you have. "Something like…" filters Tonight.
- In English (US and UK), Swedish, Spanish, German, French, Dutch and Italian: the panel, the cards, the guest page, errors, and the names of drinks, ingredients and glasses. The guest page is in each guest's own language. Voice is in English and Swedish.
