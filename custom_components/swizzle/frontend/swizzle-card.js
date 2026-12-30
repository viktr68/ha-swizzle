var p={"panel-sv":"869fdcbef5b2"};await Promise.race([customElements.whenDefined("home-assistant"),new Promise(i=>setTimeout(i,1e4))]);var bt={not_loaded:"Swizzle is not loaded",read_only:"An admin has made you read-only, so you can't change this",not_found:"That no longer exists. Someone may have removed it",name_missing:"Give it a name first",kind_missing:"Choose what kind of ingredient it is",last_bar:"At least one bar has to stay in use",bar_has_items:"Move, share or delete what is in this bar first",ingredient_in_use:"Something still uses this ingredient",under_itself:"An ingredient can't be placed under itself",no_spares:"There are no spares left",same_bar:"It is already there",bad_quantity:"There aren't that many to move",amount_missing:"Say how much of each ingredient",lines_missing:"A recipe needs at least one ingredient",glass_missing:"Choose a glass, or describe it in a few words",riff_of_itself:"A drink can't be a riff on itself",last_version:"This is the drink's only version. Delete the drink instead",want_missing:"Pick a drink, or write what you want to try",not_yours:"You can only change what you logged yourself",in_the_future:"That is in the future. Check the date and time",not_measured:"Only what is poured can be measured: spirits, liqueurs, wine, beer, syrups, juice and mixers",counted:"This is counted in whole ones. Clear the count first to keep track of how much is left in one",size_missing:"Say how big the bottle is first",more_than_full:"That is more than the bottle holds",empty_unknown:"Swizzle doesn't know what the empty bottle weighs yet. Weigh one when it is new, or when it is empty",weight_too_low:"That is less than the empty bottle weighs. Is it the right bottle, and is the scale set to zero?",weight_too_high:"That is more than the bottle weighs when it is full. Is it the right bottle and size?",looks_empty:"That is what the empty bottle weighs. Is it out?",weight_not_full:"A full bottle of this size weighs more than that",weight_too_heavy:"No bottle of this size is that heavy. Check the weight and the size",weights_disagree:"The full and the empty weight don't fit together for a bottle of this size. Check them both",no_scale:"Pick a scale in Settings first",scale_silent:"The scale isn't answering. Check it in Home Assistant",scale_nothing:"The scale shows nothing. Put the bottle on it and try again",photo_unreadable:"That isn't a photo Swizzle can read. Use a JPEG, PNG or WebP",photo_too_big:"That photo is too big",photos_enough:"There is no room for more photos here",no_list:"Pick a shopping list in Settings first",list_gone:"The shopping list picked in Settings no longer exists in Home Assistant. Pick another one",list_silent:"The shopping list isn't answering. Check it in Home Assistant",list_locked:"Nothing can be added to the list picked in Settings. Pick another one",list_failed:"Home Assistant couldn't add to the shopping list. Try again",drink_unknown:"There is no drink called {name}",version_unknown:"Say which version of {drink}: {list}",item_unknown:"There is nothing called {name}",bar_unknown:"There is no bar called {name}",bar_away:"{bar} is put away",which_drink:"{name} could be {list}. Say which",which_bar:"Say which bar: {list}",which_item:"{name} could be {list}. Say which",several_alike:"There are several called {name} there. Use the id of the right one",admins_only:"Only an admin can do this",swap_itself:"An ingredient can't stand in for itself",import_not_ours:"This isn't a file from Swizzle",import_damaged:"This file is damaged or was changed by hand, so nothing was imported",import_newer:"This file comes from a newer version of Swizzle. Update Swizzle here first",import_too_big:"This file is too big",import_unknown_ingredient:"This file uses an ingredient that this version of Swizzle doesn't have: {name}. Update Swizzle and try again",import_loop:"With this file, {name} would be placed under itself. Nothing was imported",import_gone:"It was too long ago that this file was chosen. Choose it again",evening_on:"An evening is already on at this bar. End that one first",evening_overlaps:"Another evening was on at this bar then",evening_backwards:"An evening can't end before it starts",guest_hours:"A guest page lasts 3, 6, 12 or 24 hours",guest_remote_off:"A guest page can use the remote address only once an admin has allowed it in Settings",guest_no_remote:"Home Assistant has no remote address",guest_not_running:"No guest page is running",guest_no_screen:"No screen is showing that code. Codes last 10 minutes; type the one on the screen now",guest_options:"Choose which bar the guest page is for"},wt={whiskey:"Whiskey",bourbon:"Bourbon",rye_whiskey:"Rye whiskey",tennessee_whiskey:"Tennessee whiskey",irish_whiskey:"Irish whiskey",canadian_whisky:"Canadian whisky",japanese_whisky:"Japanese whisky",scotch:"Scotch",blended_scotch:"Blended Scotch",single_malt_scotch:"Single malt Scotch",islay_scotch:"Smoky Islay Scotch",gin:"Gin",london_dry_gin:"London dry gin",plymouth_gin:"Plymouth gin",old_tom_gin:"Old Tom gin",navy_strength_gin:"Navy strength gin",genever:"Genever",vodka:"Vodka",citrus_vodka:"Citrus vodka",vanilla_vodka:"Vanilla vodka",rum:"Rum",white_rum:"White rum",aged_rum:"Aged rum",dark_rum:"Dark rum",jamaican_rum:"Jamaican rum",overproof_rum:"Overproof rum",spiced_rum:"Spiced rum",rhum_agricole:"Rhum agricole",cachaca:"Cacha\xE7a",agave_spirit:"Agave spirit",tequila:"Tequila",blanco_tequila:"Blanco tequila",reposado_tequila:"Reposado tequila",anejo_tequila:"A\xF1ejo tequila",mezcal:"Mezcal",brandy:"Brandy",cognac:"Cognac",armagnac:"Armagnac",pisco:"Pisco",grappa:"Grappa",apple_brandy:"Apple brandy",calvados:"Calvados",fruit_brandy:"Fruit brandy (eau de vie)",kirsch:"Kirsch",aquavit:"Aquavit",absinthe:"Absinthe",pastis:"Pastis",shochu:"Shochu",orange_liqueur:"Orange liqueur",triple_sec:"Triple sec",dry_curacao:"Dry cura\xE7ao",blue_curacao:"Blue cura\xE7ao",cognac_orange_liqueur:"Cognac orange liqueur",bitter_aperitif:"Bitter aperitif",campari:"Campari",aperol:"Aperol",amaro:"Amaro",fernet:"Fernet",cynar:"Cynar",herbal_liqueur:"Herbal liqueur",green_chartreuse:"Green Chartreuse",yellow_chartreuse:"Yellow Chartreuse",benedictine:"B\xE9n\xE9dictine",galliano:"Galliano",drambuie:"Drambuie",licor_43:"Licor 43",jagermeister:"J\xE4germeister",fruit_liqueur:"Fruit liqueur",cherry_liqueur:"Cherry liqueur",maraschino_liqueur:"Maraschino liqueur",creme_de_cassis:"Cr\xE8me de cassis",creme_de_mure:"Cr\xE8me de m\xFBre",raspberry_liqueur:"Raspberry liqueur",peach_liqueur:"Peach liqueur",apricot_liqueur:"Apricot liqueur",melon_liqueur:"Melon liqueur",banana_liqueur:"Banana liqueur",passion_fruit_liqueur:"Passion fruit liqueur",sloe_gin:"Sloe gin",limoncello:"Limoncello",apple_liqueur:"Sour apple liqueur",pimms:"Pimm's No. 1",elderflower_liqueur:"Elderflower liqueur",creme_de_violette:"Cr\xE8me de violette",creme_de_cacao:"Cr\xE8me de cacao",creme_de_menthe:"Cr\xE8me de menthe",coffee_liqueur:"Coffee liqueur",amaretto:"Amaretto",hazelnut_liqueur:"Hazelnut liqueur",ginger_liqueur:"Ginger liqueur",coconut_liqueur:"Coconut liqueur",allspice_dram:"Allspice dram",falernum:"Falernum",swedish_punsch:"Swedish punsch",sambuca:"Sambuca",cream_liqueur:"Cream liqueur",irish_cream:"Irish cream",advocaat:"Advocaat",vermouth:"Vermouth",sweet_vermouth:"Sweet vermouth",dry_vermouth:"Dry vermouth",bianco_vermouth:"Bianco vermouth",aromatized_wine:"Aperitif wine",lillet_blanc:"Lillet Blanc",cocchi_americano:"Cocchi Americano",sherry:"Sherry",fino_sherry:"Fino sherry",amontillado_sherry:"Amontillado sherry",oloroso_sherry:"Oloroso sherry",px_sherry:"Pedro Xim\xE9nez sherry",port:"Port",ruby_port:"Ruby port",tawny_port:"Tawny port",white_port:"White port",madeira:"Madeira",marsala:"Marsala",red_wine:"Red wine",cabernet_sauvignon:"Cabernet Sauvignon",merlot:"Merlot",syrah:"Syrah / Shiraz",rioja:"Rioja",malbec:"Malbec",sangiovese:"Sangiovese (Chianti)",nebbiolo:"Nebbiolo (Barolo)",pinot_noir:"Pinot Noir",gamay:"Gamay (Beaujolais)",white_wine:"White wine",riesling:"Riesling",sauvignon_blanc:"Sauvignon Blanc",chardonnay:"Chardonnay",pinot_grigio:"Pinot Grigio",rose_wine:"Ros\xE9",sparkling_wine:"Sparkling wine",champagne:"Champagne",cremant:"Cr\xE9mant",cava:"Cava",prosecco:"Prosecco",dessert_wine:"Dessert wine",sake:"Sake",mulled_wine:"Mulled wine",alcohol_free_wine:"Alcohol-free wine",alcohol_free_sparkling_wine:"Alcohol-free sparkling wine",beer:"Beer",lager:"Lager",pilsner:"Pilsner",dark_lager:"Dark lager",marzen:"M\xE4rzen",ale:"Ale",pale_ale:"Pale ale",ipa:"IPA",bitter_ale:"Bitter",brown_ale:"Brown ale",kolsch:"K\xF6lsch",altbier:"Altbier",wheat_beer:"Wheat beer",saison:"Saison",belgian_strong_ale:"Belgian strong ale",dubbel:"Dubbel",tripel:"Tripel",quadrupel:"Quadrupel",barley_wine:"Barley wine",sour_beer:"Sour beer",porter:"Porter",stout:"Stout",imperial_stout:"Imperial stout",alcohol_free_beer:"Alcohol-free beer",cider:"Cider",pear_cider:"Pear cider",aromatic_bitters:"Aromatic bitters",orange_bitters:"Orange bitters",peychauds_bitters:"Peychaud's bitters",chocolate_bitters:"Chocolate bitters",celery_bitters:"Celery bitters",grapefruit_bitters:"Grapefruit bitters",simple_syrup:"Simple syrup",rich_simple_syrup:"Rich simple syrup",demerara_syrup:"Demerara syrup",honey_syrup:"Honey syrup",agave_syrup:"Agave syrup",maple_syrup:"Maple syrup",grenadine:"Grenadine",orgeat:"Orgeat",ginger_syrup:"Ginger syrup",cinnamon_syrup:"Cinnamon syrup",vanilla_syrup:"Vanilla syrup",raspberry_syrup:"Raspberry syrup",passion_fruit_syrup:"Passion fruit syrup",elderflower_cordial:"Elderflower cordial",lime_cordial:"Lime cordial",lemon_juice:"Lemon juice",lime_juice:"Lime juice",orange_juice:"Orange juice",grapefruit_juice:"Grapefruit juice",pineapple_juice:"Pineapple juice",cranberry_juice:"Cranberry juice",tomato_juice:"Tomato juice",apple_juice:"Apple juice",pomegranate_juice:"Pomegranate juice",blackcurrant_juice:"Blackcurrant juice",peach_puree:"Peach pur\xE9e",strawberry_puree:"Strawberry pur\xE9e",passion_fruit_puree:"Passion fruit pur\xE9e",soda_water:"Soda water",tonic_water:"Tonic water",ginger_beer:"Ginger beer",ginger_ale:"Ginger ale",cola:"Cola",lemon_lime_soda:"Lemon-lime soda",grapefruit_soda:"Grapefruit soda",root_beer:"Root beer",energy_drink:"Energy drink",still_water:"Bottled still water",sparkling_water:"Sparkling water",coconut_water:"Coconut water",sour_mix:"Sour mix",coffee:"Coffee",espresso:"Espresso",milk_coffee:"Coffee with milk",tea:"Tea",black_tea:"Black tea",smoked_tea:"Smoked tea",green_tea:"Green tea",mate:"Mate",hot_chocolate:"Hot chocolate",lemon:"Lemons",lime:"Limes",orange:"Oranges",grapefruit:"Grapefruit",mint:"Mint",basil:"Basil",rosemary:"Rosemary",thyme:"Thyme",cucumber:"Cucumber",ginger:"Fresh ginger",celery:"Celery",chili:"Chili",pineapple:"Pineapple",strawberry:"Strawberries",raspberry:"Raspberries",blackberry:"Blackberries",blueberry:"Blueberries",apple:"Apples",peach:"Peaches",banana:"Bananas",passion_fruit:"Passion fruit",watermelon:"Watermelon",egg:"Eggs",egg_white:"Egg white",cream:"Cream",milk:"Milk",butter:"Butter",egg_yolk:"Egg yolk",sugar:"Sugar",sugar_cube:"Sugar cubes",demerara_sugar:"Demerara sugar",salt:"Salt",honey:"Honey",vanilla_sugar:"Vanilla sugar",vanilla_extract:"Vanilla extract",orange_flower_water:"Orange flower water",olive:"Olives",olive_brine:"Olive brine",pickle_brine:"Pickle brine",cocktail_cherry:"Cocktail cherries",cocktail_onion:"Cocktail onions",candied_ginger:"Candied ginger",coconut_cream:"Cream of coconut",coconut_milk:"Coconut milk",hot_sauce:"Hot sauce",worcestershire_sauce:"Worcestershire sauce",black_pepper:"Black pepper",celery_salt:"Celery salt",nutmeg:"Nutmeg",cinnamon_stick:"Cinnamon sticks",clove:"Cloves",star_anise:"Star anise",cardamom:"Cardamom pods",bitter_orange_peel:"Dried bitter orange peel",dried_ginger:"Dried ginger",raisin:"Raisins",almond:"Blanched almonds",cocoa_powder:"Cocoa powder",coffee_beans:"Coffee beans",aquafaba:"Aquafaba",water:"Water",hot_water:"Hot water",ice:"Ice",lemon_sorbet:"Lemon sorbet"},yt={one:{lemon:"Lemon",lime:"Lime",orange:"Orange",strawberry:"Strawberry",raspberry:"Raspberry",blackberry:"Blackberry",blueberry:"Blueberry",apple:"Apple",peach:"Peach",banana:"Banana",egg:"Egg",sugar_cube:"Sugar cube",olive:"Olive",cocktail_cherry:"Cocktail cherry",cocktail_onion:"Cocktail onion",cinnamon_stick:"Cinnamon stick",clove:"Clove",coffee_beans:"Coffee bean",celery:"Celery stalk",candied_ginger:"Piece of candied ginger",cardamom:"Cardamom pod",bitter_orange_peel:"Piece of dried bitter orange peel",dried_ginger:"Piece of dried ginger"},capital:["tennessee_whiskey","irish_whiskey","canadian_whisky","japanese_whisky","scotch","london_dry_gin","plymouth_gin","old_tom_gin","campari","aperol","cynar","benedictine","galliano","drambuie","licor_43","jagermeister","pimms","swedish_punsch","irish_cream","lillet_blanc","cocchi_americano","px_sherry","cabernet_sauvignon","merlot","syrah","rioja","malbec","sangiovese","nebbiolo","pinot_noir","gamay","riesling","sauvignon_blanc","chardonnay","pinot_grigio","champagne","jamaican_rum","ipa","marzen","kolsch","belgian_strong_ale","peychauds_bitters","worcestershire_sauce"],drinks:{americano:"Americano",daiquiri:"Daiquiri",dry_martini:"Dry Martini",manhattan:"Manhattan",negroni:"Negroni",boulevardier:"Boulevardier",old_fashioned:"Old Fashioned",sazerac:"Sazerac",whiskey_sour:"Whiskey Sour",sidecar:"Sidecar",margarita:"Margarita",cosmopolitan:"Cosmopolitan",clover_club:"Clover Club",last_word:"Last Word",pisco_sour:"Pisco Sour",penicillin:"Penicillin",bramble:"Bramble",caipirinha:"Caipirinha",mai_tai:"Mai Tai",queens_park_swizzle:"Queen's Park Swizzle",pina_colada:"Pi\xF1a Colada",gin_and_tonic:"Gin and Tonic",tom_collins:"Tom Collins",gin_fizz:"Gin Fizz",mojito:"Mojito",moscow_mule:"Moscow Mule",dark_n_stormy:"Dark 'n' Stormy",cuba_libre:"Cuba Libre",paloma:"Paloma",bloody_mary:"Bloody Mary",mint_julep:"Mint Julep",aperol_spritz:"Aperol Spritz",french_75:"French 75",bellini:"Bellini",espresso_martini:"Espresso Martini",white_russian:"White Russian",irish_coffee:"Irish Coffee",shirley_temple:"Shirley Temple",virgin_mojito:"Virgin Mojito",virgin_mary:"Virgin Mary",alexander:"Alexander",aviation:"Aviation",bees_knees:"Bee's Knees",between_the_sheets:"Between the Sheets",black_russian:"Black Russian",brandy_crusta:"Brandy Crusta",champagne_cocktail:"Champagne Cocktail",chartreuse_swizzle:"Chartreuse Swizzle",corpse_reviver_2:"Corpse Reviver No. 2",fernandito:"Fernandito",french_connection:"French Connection",french_martini:"French Martini",garibaldi:"Garibaldi",gin_basil_smash:"Gin Basil Smash",grasshopper:"Grasshopper",hanky_panky:"Hanky Panky",hemingway_special:"Hemingway Special",horses_neck:"Horse's Neck",jungle_bird:"Jungle Bird",kir:"Kir",lemon_drop:"Lemon Drop",long_island_iced_tea:"Long Island Iced Tea",martinez:"Martinez",mary_pickford:"Mary Pickford",mimosa:"Mimosa",monkey_gland:"Monkey Gland",naked_and_famous:"Naked and Famous",new_york_sour:"New York Sour",old_cuban:"Old Cuban",paper_plane:"Paper Plane",passion_fruit_martini:"Passion Fruit Martini",porto_flip:"Porto Flip",ramos_fizz:"Ramos Gin Fizz",russian_spring_punch:"Russian Spring Punch",rusty_nail:"Rusty Nail",sea_breeze:"Sea Breeze",sex_on_the_beach:"Sex on the Beach",singapore_sling:"Singapore Sling",south_side:"South Side",stinger:"Stinger",suffering_bastard:"Suffering Bastard",tequila_sunrise:"Tequila Sunrise",tipperary:"Tipperary",tommys_margarita:"Tommy's Margarita",vesper:"Vesper",vieux_carre:"Vieux Carr\xE9",white_lady:"White Lady",zombie:"Zombie",amaretto_sour:"Amaretto Sour",b_52:"B-52",dirty_martini:"Dirty Martini",eggnog:"Eggnog",frozen_margarita:"Frozen Margarita",gimlet:"Gimlet",gold_rush:"Gold Rush",hot_toddy:"Hot Toddy",hugo_spritz:"Hugo Spritz",kamikaze:"Kamikaze",kir_royale:"Kir Royale",michelada:"Michelada",negroni_sbagliato:"Negroni Sbagliato",oaxaca_old_fashioned:"Oaxaca Old Fashioned",pimms_cup:"Pimm's Cup",planters_punch:"Planter's Punch",rob_roy:"Rob Roy",sangria:"Sangria",sherry_cobbler:"Sherry Cobbler",strawberry_daiquiri:"Strawberry Daiquiri",whisky_highball:"Whisky Highball",lemon_drop_shot:"Lemon Drop Shot",tequila_salt_lime:"Tequila with Salt and Lime",tequila_slammer:"Tequila Slammer",jagerbomb:"J\xE4gerbomb",baby_guinness:"Baby Guinness",green_tea_shot:"Green Tea Shot",pickleback:"Pickleback",washington_apple:"Washington Apple",mind_eraser:"Mind Eraser",chocolate_cake_shot:"Chocolate Cake Shot",boilermaker:"Boilermaker",hot_shot:"Hot Shot",kopstootje:"Kopstootje",rossini:"Rossini",limoncello_spritz:"Limoncello Spritz",campari_spritz:"Campari Spritz",bicicletta:"Bicicletta",tinto_de_verano:"Tinto de Verano",rebujito:"Rebujito",white_port_and_tonic:"White Port and Tonic",vermouth_and_soda:"Vermouth and Soda",poinsettia:"Poinsettia",sgroppino:"Sgroppino",black_velvet:"Black Velvet",lillet_spritz:"Lillet Spritz",rum_punch:"Rum Punch",mulled_wine:"Mulled Wine",glogg:"Gl\xF6gg",cinderella:"Cinderella",espresso_tonic:"Espresso Tonic",fresh_lime_soda:"Fresh Lime Soda",hot_ginger_and_lemon:"Hot Ginger and Lemon",iced_tea_lemonade:"Iced Tea Lemonade",lemonade:"Lemonade",roy_rogers:"Roy Rogers",virgin_hugo:"Virgin Hugo",virgin_pina_colada:"Virgin Pi\xF1a Colada",virgin_strawberry_daiquiri:"Virgin Strawberry Daiquiri",virgin_bellini:"Virgin Bellini",fruit_punch:"Fruit Punch",virgin_glogg:"Alcohol-free Gl\xF6gg"},versions:{classic:"Classic",fifty_fifty:"Fifty-fifty",perfect:"Perfect (sweet and dry)",rye:"With rye",fresh_lime:"With fresh lime",bucks_fizz:"Buck's Fizz"},sources:{iba:"After the IBA's official recipe",common:"The way it is commonly made"},glasses:{rocks:"Rocks glass",double_rocks:"Double rocks glass",highball:"Highball glass",collins:"Collins glass",coupe:"Coupe",nick_nora:"Nick & Nora glass",cocktail:"Martini glass",shot:"Shot glass",julep_cup:"Julep cup",copper_mug:"Copper mug",hurricane:"Hurricane glass",tiki_mug:"Tiki mug",punch_cup:"Punch cup",heatproof:"Heatproof glass",coffee_mug:"Coffee mug",snifter:"Snifter",whisky_nosing:"Whisky nosing glass",pint:"Pint glass",pilsner:"Pilsner glass",lager:"Straight lager glass",mug:"Beer mug",wheat_beer:"Wheat beer glass",tulip:"Beer tulip",goblet:"Beer goblet",stange:"Small cylinder (stange)",ipa:"IPA glass",all_purpose:"All-purpose wine glass",large_red:"Large red wine glass (Bordeaux)",wide_red:"Wide red wine glass (Burgundy)",small_white:"Small white wine glass",wide_white:"Wide white wine glass",flute:"Flute",sparkling_tulip:"Sparkling wine tulip",dessert_wine:"Dessert wine glass",port:"Port glass",sherry:"Sherry glass (copita)"}};var _t={title:"Who may only look",hint:"Those you tick see everything and can log and rate their own drinks, and change nothing else.",nobody:"There is nobody in this Home Assistant but admins.",admins:"Admins can always change everything: {names}",looking:"You can look at everything and log your own drinks. An admin decides who can change the rest."};var vt={title:"Add to the bar",to:"Add to",search:"Search, e.g. gin or limes",addOne:"Add {name}",there:"In the bar",thereOut:"Out",added:"{name} added",details:"Details",staple:"assumed to be at home",noMatch:"Nothing by that name.",own:"Add \u201C{name}\u201D as your own",ownName:"Name",ownUnder:"What is it?",ownPick:"Choose\u2026",ownOther:"{kind}: something else",flavoured:"Flavoured",flavouredHint:"Like a pepper vodka. A recipe that asks for {name} then isn't met by it, only one that asks for this.",ownHint:"Choose what it is closest to. A recipe asking for gin is then met by your own gin too."};var kt={title:"How much is left",hint:"If you want to keep track, say how big the bottle is. Drinks you log then lower what is left.",sizeTitle:"Size",sizeHintCounted:"How big each one is, so that drinks you log take the right number.",size:"Size of the bottle, {unit}",sizeEach:"Size of each, {unit}",unknown:"Not set yet",of:"About {left} of {size}",byEye:"By eye",typed:"Or type it, {unit}",stop:"Stop keeping track",now:"As it is now",nowLeft:"{name}: {amount} left",new:"New, unopened",empty:"Empty",weigh:"Weigh it",which:"What you are weighing",emptyKnown:"The empty bottle weighs {weight}.",emptyWorkedOut:"The empty bottle weighs about {weight}, worked out from a full one.",emptyUnknown:"Weigh the bottle once when it is new, or when it is empty. After that, its weight says how much is left.",grams:"{n} g",ounces:"{n} oz",shownGrams:"What the scale shows, g",shownOunces:"What the scale shows, oz (weight)",read:"Read the scale",looksEmpty:"That is what the empty bottle weighs. Is it out?",markOut:"Mark as out",alike:"Weigh it the same way each time: with or without the cap or pourer.",density:"How heavy it is",densityHint:"Used to turn weight into ml. It holds for all {name}.",perMl:"Grams per ml",densityUsual:"Back to the usual"};var xt={which:"Which bar",all:"Everything",add:"Add",groupBy:"Group by",byKind:"By kind",byPlace:"By place",noPlace:"No place set",have:"Have",low:"Low",out:"Out",statusOf:"How much there is of {name}",spares:{one:"{count} spare",other:"{count} spares"},count:{one:"{count} left",other:"{count} left"},opened:"opened {date}",bestBefore:"best before {date}",sparesLeft:{one:"There is a spare.",other:"There are {count} spares."},openSpare:"Open one",statusSet:"{name}: {status}",emptyTitle:"This bar is empty",emptyText:"Add what you have: bottles, mixers, limes. Tap once for each.",emptyAdd:"Add the first things",awayTitle:"Put away",awayNote:"This bar is put away. What is in it counts nowhere until it is back.",bringBack:"Bring it back",broughtBack:"{name} is back. Check what is still good.",items:{one:"{count} thing",other:"{count} things"},left:"{amount} left"};var St={notLoaded:"Swizzle isn't running. Check it under Devices & services.",barAway:"{bar} is put away. What is in it counts nowhere until it is back.",barGone:"The bar this card was for is gone. Pick another one in the card's settings.",gone:"No longer there",more:{one:"and {count} more",other:"and {count} more"},nothingReady:"Nothing can be made right now.",nothingAtAll:"Nothing is out, running low or past its best.",nothingPast:"Nothing is past its best.",nothingWrong:"Nothing is out or running low.",nothingOut:"Nothing has run out.",nothingLow:"Nothing is running low.",tonightName:"Swizzle: Tonight",tonightAbout:"What can be made now, as a list or as a menu for guests",barName:"Swizzle: Bar status",barAbout:"What is out, running low or past its best",firstName:"Swizzle: Use these first",firstAbout:"What is close to past its best, and what to make with it",drinkName:"Swizzle: A drink",drinkAbout:"One recipe, such as the drink of the week",bar:"Bar",title:"Title",titleHint:"Leave empty for the usual one.",rows:"Show at most",rowsHint:"Leave empty to show all.",view:"Show the drinks as",viewList:"A list",viewTiles:"Tiles",showServed:"Show what is served as it is",showPast:"Show what is past its best",showOut:"Show what is out",showLow:"Show what is running low",drink:"Drink",drinkNone:"Pick a drink",drinkPick:"Pick a drink in the card's settings.",drinkGone:"This drink is no longer here. Pick another one in the card's settings.",version:"Version",versionHouse:"The house version",showIngredients:"Show the ingredients",showSteps:"Show how to make it"};var $t={loading:"Loading\u2026",back:"Back",save:"Save",cancel:"Cancel",undo:"Undo",delete:"Delete",deleteSure:"Delete for good?",keep:"Keep it",none:"None",shared:"Shared by all bars"};var At={about:"{what}: {change}",nowOptional:"now optional",notOptional:"no longer optional",noNote:"note removed",anyBottle:"any bottle",from:"Changed from {name}",none:"No difference in the recipe.",compare:"Compare with",nothing:"Nothing"};var zt={search:"Search a drink or an ingredient",family:"Kind of drink",allFamilies:"All kinds",occasion:"Occasion",allOccasions:"Any occasion",spirit:"Made on",allSpirits:"Any spirit",add:"New drink",noMatch:"No drink matches.",found:{one:"{count} drink",other:"{count} drinks"},versions:{one:"{count} version",other:"{count} versions"},hidden:{one:"{count} hidden drink",other:"{count} hidden drinks"},gone:"This drink is no longer here.",which:"Versions",house:"house version",setHouse:"Set as house version",houseSet:"{name} is now the house version",alsoCalled:"Also called {names}",riffOf:"A riff on",riffs:"Riffs on it",by:"By {name}",make:"Make",tweak:"New version",editVersion:"Edit version",editDrink:"Edit name and kind",deleteVersion:"Delete this version",deleteDrink:"Delete the drink and its versions",versionDeleted:"{name} deleted",hide:"Hide this drink",show:"Show again",isHidden:"{name} is hidden",hiddenNote:"This drink is hidden from the list.",favourite:"Favourite",favourites:"Favourites",unmade:"Not made yet"};var Ct={newDrink:"New drink",editDrink:"Edit {name}",newVersion:"New version of {name}",basedOn:"Starts from {name}. Change what you like; the original stays as it is.",name:"Name",aliases:"Other names, with commas between",families:"Kind of drink",occasions:"Served as",riffOf:"A riff on",versionName:"Name of this version",versionHint:"e.g. Less sweet",firstVersion:"House",addLine:"Add an ingredient",addGarnish:"Add a garnish",amount:"Amount",unit:"Unit",badAmount:"Write a number, like 22.5 or 3/4",swap:"Swap {name}",more:"More about {name}",remove:"Remove {name}",up:"Move up",how:"What to do with it",optional:"Can be left out",note:"Comment, e.g. chilled",bottle:"Which bottle",anyBottle:"Any",pick:"Which ingredient?",glassText:"Which glass, in your own words",source:"Where it comes from",sourceHint:"A book, a bar, a person",changes:"What you have changed",save:"Save the version",saveDrink:"Save the drink",saved:"{name} saved",readOnly:"Only someone who can edit the bar can change recipes.",howMade:"How {name} was made",howMadeHint:"Change what was different this time. The recipe stays as it is."};var Tt={title:"Nothing here yet",menus:"Your menus will show here."};var Pt={sour:"Sour",stirred_strong:"Stirred and strong",highball:"Highball",fizz:"Fizz",spritz:"Spritz",tiki:"Tiki",flip:"Flip",punch:"Punch",frozen:"Frozen",creamy:"Creamy and coffee",hot:"Hot",shot:"Shot",non_alcoholic:"Alcohol-free"};var Mt={title:"Backup and files",backupHint:"A copy of everything in Swizzle: bars, bottles, recipes and the log, with the names and ratings of those in the household. Keep it to yourselves.",withPhotos:"With the photos",backup:"Save a backup",import:"Import a file",importHint:"A backup, or a recipe somebody has shared. You see what is in it before anything is written.",importRecipe:"A recipe somebody has shared. You see what is in it before anything is written. A backup can only be put back by an admin.",pick:"Pick a file",reading:"Reading it\u2026",look:"What is in the file",isBackup:"A backup",isRecipe:"A recipe",again:"Something changed here meanwhile. This is what the file would do now.",doImport:"Import",importing:"Importing\u2026",done:"Imported.",nothing:"Everything in it is here already.",onlyDiffers:"There is nothing new in it.",empty:"Your Swizzle is empty, so everything in the file is put back.",new:"This is added",here:{one:"{count} thing is here already, just the same.",other:"{count} things are here already, just the same."},differs:"This is here, but says something else",theirs:"Take the file's",theirsHint:"Unticked, it stays as it is here.",bars:{one:"{count} bar",other:"{count} bars"},items:{one:"{count} thing in the bars",other:"{count} things in the bars"},ingredients:{one:"{count} ingredient of your own",other:"{count} ingredients of your own"},changes:{one:"{count} change to what is built in",other:"{count} changes to what is built in"},drinks:{one:"{count} drink",other:"{count} drinks"},versions:{one:"{count} version",other:"{count} versions"},pours:{one:"{count} entry in the log",other:"{count} entries in the log"},wants:{one:"{count} on the Want to make list",other:"{count} on the Want to make list"},places:"Places: {names}",favourites:{one:"{count} favourite",other:"{count} favourites"},photos:{one:"{count} photo",other:"{count} photos"},missing:{one:"{count} photo isn't in the file and is left out.",other:"{count} photos aren't in the file and are left out."},readOnly:"May only look from now on: {names}",settings:"Settings",set_units:"what recipes are measured in",set_weights:"what is weighed in",set_scale:"the scale",set_shopping_list:"the shopping list",set_shopping_low:"what is offered for the shopping list",set_glass_ml:"how much is in a glass",people:"People who aren't here",peopleHint:"Say who they are here, and their drinks, ratings and favourites follow along.",who:"{name} is",nobody:"Nobody here",newDrink:"{name} is added, with {versions}.",newVersions:"{name} is here already and gets {versions}.",sameName:"You already have another drink called {name}. Both are kept.",newIngredients:"New ingredients: {names}",source:"From: {source}",rating:{one:"Rated {stars} by whoever shared it, once",other:"Rated {stars} on average where it comes from, {count} times"},share:"Share as a file",shareHint:"{version}, as a file another Swizzle can import. Nobody's name is in it, and no photos. Notes and the like only when you tick them.",shareAll:"All versions",shareNotes:"The notes",shareSource:"Where it is from",shareRating:"The rating, without whose it is",shareSave:"Save the file"};var Rt={title:"Use these first",none:"Nothing needs using up right now.",for:"For",fetch:"fetch something",dismiss:"Not now",dismissed:"{name}: left out until the next buying or opening",isDismissed:"It is left out of Use these first.",undismiss:"Show it there again",pastTitle:"Past its best",past:"Past its best: {reason}",close:"Use it soon: {reason}",one:"{name}, {reason}",opened:"opened {ago}",made:"opened or made {ago}",bought:"bought {ago}",bestBefore:"best before {date}",openedToday:"Opened today",madeToday:"Opened or made today",boughtToday:"Bought today",openedNew:"Opened a new one",keeps:"How long it keeps",keepsFor:"{name}, kept cold and closed",usual:"As Swizzle has it: {days}",itKeeps:"it keeps",ownDays:"A number of days",howMany:"How many days",days:{one:"{count} day",other:"{count} days"},hint:"A hint about taste, not food-safety advice. What the label says goes first."};var Et={mixed:"Mixed drinks and spirits",beer:"Beer",wine:"Wine"};var Lt={loading:"Loading the menu\u2026",ended:"The guest page has ended",endedText:"Ask your host for a new code.",tvTitle:"Show the menu on this screen",tvText:"Type this code in {app} on your phone: Guest page, under Show it on a TV.",unavailable:"Just ran out",stale:"No contact right now, so this may be out of date.",nothing:"Nothing on the menu right now.",help:"Help me choose",scan:"Scan the code to see this on your phone",close:"Close",skip:"Skip any question you like.",surprise:"Surprise me",another:"Another surprise",near:"Nothing fits every answer. These come closest."};var Nt={beer:"Beer",wine:"Wine",soft:"Alcohol-free",other:"As it is",strength:"{percent}%",about:"about {percent}%",noAlcohol:"Alcohol-free",alcohol:"With or without alcohol?",with:"With",without:"Without",strong:"How strong?",light:"Light",medium:"In between",full:"Strong",what:"What do you feel like?",kind_sour:"Something sour",kind_fizzy:"Something fizzy",kind_strong:"Stirred and strong",kind_fruity:"Fruity and tropical",kind_creamy:"Something creamy",kind_hot:"Something hot",kind_welcome:"A welcome drink",kind_beer:"A beer",kind_wine:"A glass of wine",kind_soft:"A soft drink",kind_other:"Something neat"};var Ht={none:"Goes in with the rest",muddle:"Muddled",float:"Floated on top",rim:"On the rim of the glass",drop:"Dropped in, in a shot glass",beside:"Served beside the drink"};var It={none:"No ice in the glass",cubes:"Ice cubes",one_large:"One large ice cube",crushed:"Crushed ice"};var Bt={gone:"This is no longer in the bar.",label:"Name on the label",labelHint:"e.g. Absolut",producer:"Producer",vintage:"Vintage",ingredient:"What it is",status:"How much there is",spares:"Unopened spares",count:"How many",countHint:"Leave empty if you don't count them",place:"Place",bought:"Bought or made",opened:"Opened",bestBefore:"Best before",abv:"Strength, %",serve:"Served as it is",serveHint:"Like a beer, a glass of wine or a cola. It can still go into a drink.",notes:"Notes",saved:"Saved",move:"Move",moveTo:"Move to",moveHow:"How much of it",moveAll:"All of it",moveSpares:{one:"{count} spare",other:"{count} spares"},moveCount:{one:"{count} of them",other:"{count} of them"},moved:"{name} moved to {bar}",nowShared:"{name} is shared by all bars",deleteHint:"If it has only run out, mark it as out instead.",deleted:"{name} deleted",glass:"Glass",glassAuto:"As usual for it: {glass}",glassEvery:"For all {name}, not only this one"};var Ot={spirit:"Spirits",liqueur:"Liqueurs",fortified_wine:"Fortified wine",wine:"Wine",beer_cider:"Beer and cider",bitters:"Bitters",syrup:"Syrups",juice:"Juices",mixer:"Mixers",fresh:"Fruit and herbs",dairy_egg:"Dairy and eggs",pantry:"Pantry",other:"Other"};var Dt={emptyTitle:"Nothing in the log yet",emptyText:"Tap Made it when you have made a drink, and it shows here.",what:"What",everything:"Everything",allDrinks:"All drinks",allServed:"Everything served as it is",who:"Made by",anyone:"Anyone",rating:"Rating",anyRating:"Any rating",stars:"{n} stars",andUp:"{n} stars and up",unrated:"Not rated by you",found:"{count} in the log",noMatch:"Nothing in the log matches.",more:"Show more",today:"Today",yesterday:"Yesterday",someone:"someone",drinks:{one:"{count} drink",other:"{count} drinks"},glasses:{one:"{count} glass",other:"{count} glasses"},bottles:{one:"{count} bottle or can",other:"{count} bottles or cans"},forWhom:"for {name}",changed:"made differently",madeIt:"Made it",log:"Log",logGlass:"Log a glass",logBottle:"Log a bottle or can",logGlassOf:"Log a glass of {name}",logBottleOf:"Log a bottle or can of {name}",logged:"{name} is in the log",deleted:"{name} is out of the log",gone:"This is no longer in the log.",yourRating:"Your rating",notRated:"not rated",unrate:"Remove your rating",for:"Who it was for",forHint:"e.g. a guest",when:"When",howManyDrinks:"How many drinks",howMany:"How many",serving:"Served as",glass:"A glass",bottle:"A bottle or can",version:"Which version",where:"At which bar",asRecipe:"Made as the recipe says",differently:"Made differently",differentlyHint:"Changed something this time? Write it down, and it can become a version of its own.",addChanges:"I made it differently",editChanges:"Edit what was different",noChanges:"It was as the recipe says",keep:"Save as a new version",took:"Taken from the bar",whole:{one:"{count} whole",other:"{count} whole"},deleteHint:"Deleting this puts back what it took from the bar.",past:"In the log",times:{one:"Logged {count} time",other:"Logged {count} times"},ratings:{one:"{count} rating",other:"{count} ratings"},showAll:"Show all"};var Ft={squeeze:"squeeze {from}",equal_parts:"make it: equal parts {from}",two_to_one:"make it: two parts {a} to one part {b}",blend:"blend {from} until smooth",separate:"take the white from {from}",spoon:"a teaspoon of {from} does the same",other:"make it from {from}"};var Wt={title:"Make",times:"How many times the recipe",total:{one:"Makes {count} drink",other:"Makes {count} drinks"},optional:"{name} (optional)",warm:"Warm the glass with hot water, then empty it.",chill:"Chill the glass.",rim:"Moisten the rim of the glass and dip it in {list}.",rinse:"Rinse the glass with {list} and pour out what is left.",muddleGlass:"Muddle {list} gently in the glass.",muddleMixing:"Muddle {list} in the mixing glass.",muddleShaker:"Muddle {list} in the shaker.",add:"Add {list}.",pour:"Pour {list} into the glass.",fill_cubes:"Fill the glass with ice.",fill_one_large:"Put one large ice cube in the glass.",fill_crushed:"Fill the glass with crushed ice.",swizzle:"Fill the glass with ice and swizzle until it frosts on the outside.",swizzleCrushed:"Fill the glass with crushed ice and swizzle until it frosts on the outside.",top:"Top up with {list}.",stirGently:"Stir gently.",shake:"Shake {list} with ice until the shaker is cold.",dryShake:"Shake {list} hard without ice.",shakeAgain:"Add ice and shake again until the shaker is cold.",stir:"Stir {list} with ice until cold.",throw:"Pour {list} with ice back and forth between two shakers until cold.",blend:"Blend {list} with ice until smooth.",pourOut:"Pour into the glass.",strain_none:"Strain into the glass.",strain_cubes:"Fill the glass with fresh ice and strain into it.",strain_one_large:"Strain into the glass over one large ice cube.",strain_crushed:"Fill the glass with crushed ice and strain into it.",float:"Float {list} on top: pour it slowly over the back of a spoon.",drop:"Pour {list} into a shot glass and drop it into the drink, glass and all.",beside:"Serve {list} beside it.",heat:"Heat {list} gently in a pot until it steams. Do not let it boil.",steep:"Take the pot off the heat and let it stand for a while, then strain.",bowl:"Mix {list} in a bowl or a jug.",bowlTop:"Add {list} just before serving.",serveMany:"Serve in the glasses.",serveManyIce:"Serve in glasses filled with ice.",garnish:"Garnish with {list}."};var Ut={shake:"Shaken",stir:"Stirred",build:"Built in the glass",blend:"Blended",muddle:"Muddled in the glass",swizzle:"Swizzled",throw:"Thrown",heat:"Heated in a pot"};var jt={label:"Swizzle sections",tonight:"Tonight",drinks:"Drinks",bar:"Bar",shopping:"Shopping",log:"Log",menus:"Menus",settings:"Settings"};var Gt={welcome:"Welcome drinks"};var qt={add:"Add a photo",addToDrink:"Add a photo of the drink",addToVersion:"Add a photo of this version",ofVersion:"This photo is of {name}. This version has none of its own.",ofDrink:"This photo is of the drink. This version has none of its own.",delete:"Delete the photo",adding:"Adding\u2026",open:"Open photo {n} of {all}",photo:"Photo",close:"Close"};var Vt={ready:"Ready",readyAt:"Ready at {bars}",fetch:"Fetch {list}",fetchAt:"At {bar}: fetch {list}",from:"{names} from {bar}",fetchFrom:"fetch from {bar}",short:{one:"One short: {list}",other:"Short by {count}: {list}"},missing:"not at home",missingBuy:"not at home: buy {name}",instead:"with {name} instead",strength:"Strong or light",anyStrength:"Strong and light",strong:"Strong, {percent}% and up",light:"Light, under {percent}%",notEnough:"not enough: {left} left"};var Kt={method:"Method",glass:"Glass",ice:"Ice",garnish:"Garnish",ingredients:"Ingredients",steps:"How to make it",notes:"Notes",serves:"Serves",strength:"about {percent}%, estimated",noAlcohol:"without alcohol",optional:"optional",standIn:"or: {glass}",other:"Something else",measure:"Measure in"};var Yt={beer:"Beer and cider",wine:"Wine",soft:"Soft drinks and water",other:"Other",tapWater:"A glass of water"};var Jt={bars:"Bars",barsHint:"A cabinet, a bar cart, a bar on the patio. Each has its own bottles.",barName:"Name",barIcon:"Icon",addBar:"Add a bar",editBar:"Edit {name}",putAway:"Put away",away:"Put away",bringBack:"Bring back",deleteBar:"Delete {name}",places:"Places",placesHint:"Where things stand in a bar. The list is the same for all bars.",placeName:"Place",addPlace:"Add a place",removePlace:"Remove {name}",own:"Your own ingredients",ownHint:"Those you have added yourself. One that is used can't be deleted.",flavoured:"flavoured",ownNone:"None yet. You can add one when you add something to a bar.",units:"Measure in",unitsHint:"Recipes are shown in this. What you write is kept as you wrote it.",amounts:"How much is left",amountsHint:"For those who keep track of how much is left in the bottles.",weights:"Weigh in",weight_g:"grams",weight_oz:"ounces (weight)",scale:"Scale",scaleHint:"It is read only when you tap Read the scale.",scaleNone:"Home Assistant has no sensor for weight. You can type what your scale shows.",glasses:"A glass of something served as it is, {unit}",glass_wine:"Wine",glass_fortified:"Fortified wine",glass_spirit:"Spirits and liqueurs",glass_beer:"Beer and cider",glass_soft:"Soft drinks, juice and water",shopping:"Shopping list",shoppingHint:"Swizzle keeps no list of its own. Pick a to-do list in Home Assistant, and what runs out can be added to it.",list:"To-do list",listNone:"Home Assistant has no to-do list that things can be added to. The Local to-do integration gives you one.",listGone:"This list no longer exists in Home Assistant. Pick another one.",listSilent:"This list isn't answering. Check it in Home Assistant.",listLow:"Offer it for what is running low too"};var Xt={out:"Out",outNone:"Nothing has run out.",has:"{bar} has {name}",sharedHas:"There is {name} for all bars",bought:"Bought",boughtOne:"{name} is back",next:"Buy next",nextHint:"What a single purchase would let you make, the most first.",nextNone:"No single purchase would open up another drink.",opens:{one:"Opens up {count} recipe",other:"Opens up {count} recipes"},away:"There is some at {bar}, which is put away",all:"Show all {count}",add:"Add to the shopping list",listed:"{name} is on the shopping list",listedAlready:"{name} was already on the shopping list"};var Zt={title:"Ready with a swap",one:"{use} for {for}",with:"With a swap: {list}",withAt:"At {bar}, with a swap: {list}",line:"swapped for {name}",settings:"Swaps",hint:"What may stand in for what in a recipe. Swizzle never swaps by itself, and always says when it does. With several for the same thing, the first one that is there is used.",asks:"When a recipe asks for",use:"this will do",atHome:"In your bars",allow:"Allow the swap",allowed:"{use} will do for {for}",removed:"{use} no longer stands in for {for}",offer:"Will something else do?",offerHint:"It is remembered and holds for every recipe. You can take it back in Settings."};var Qt={which:"Which bar",all:"All bars",ready:"Ready now",readyNone:"Nothing can be made here right now.",fetch:"Ready if you fetch something",short:"One short",filter:"Filter",surprise:"Surprise me",how:"How about this one?",another:"Another one",emptyTitle:"Your bar is empty",emptyText:"Add what you have at home, and the drinks you can make show here.",emptyAdd:"Fill the bar",noMatch:"Nothing that can be made matches the filter."};var ei={ml:"{n} ml",cl:"{n} cl",oz:"{n} oz",dash:{one:"{n} dash",other:"{n} dashes"},drop:{one:"{n} drop",other:"{n} drops"},barspoon:{one:"{n} barspoon",other:"{n} barspoons"},tsp:"{n} tsp",tbsp:"{n} tbsp",piece:"{n}",slice:{one:"{n} slice",other:"{n} slices"},wedge:{one:"{n} wedge",other:"{n} wedges"},twist:{one:"{n} twist",other:"{n} twists"},leaf:{one:"{n} leaf",other:"{n} leaves"},sprig:{one:"{n} sprig",other:"{n} sprigs"},pinch:{one:"{n} pinch",other:"{n} pinches"},top_up:"top up",rinse:"rinse"};var ti={ml:"ml",cl:"cl",oz:"oz",dash:"dashes",drop:"drops",barspoon:"barspoons",tsp:"tsp",tbsp:"tbsp",piece:"pieces",slice:"slices",wedge:"wedges",twist:"twists of peel",leaf:"leaves",sprig:"sprigs",pinch:"pinches",top_up:"top up",rinse:"rinse the glass"};var ii={slice:{one:"{n} {name} slice",other:"{n} {name} slices"},wedge:{one:"{n} {name} wedge",other:"{n} {name} wedges"},twist:{one:"{n} {name} twist",other:"{n} {name} twists"},leaf:{one:"{n} {name} leaf",other:"{n} {name} leaves"},sprig:{one:"{n} {name} sprig",other:"{n} {name} sprigs"}};var ni={title:"Want to make",hint:"Drinks to try, and beers and wines too. A drink here is marked in Tonight when it can be made.",none:"Nothing on the list yet.",listed:"On the Want to make list",what:"A drink, a beer, a wine\u2026",note:"Note",add:"Add",done:"Done",doneOn:"Done {date}",again:"Want again",remove:"Take {name} off the list",removed:"{name} is off the list",ticked:"{name} is done",added:"{name} is on the list",by:"Added by {name}",doneList:{one:"{count} done",other:"{count} done"}};var si={access:_t,add:vt,amount:kt,bar:xt,card:St,common:$t,diff:At,drinks:zt,edit:Ct,empty:Tt,family:Pt,files:Mt,fresh:Rt,glassGroup:Et,guest:Lt,guestMenu:Nt,how:Ht,ice:It,item:Bt,kind:Ot,log:Dt,made:Ft,make:Wt,method:Ut,nav:jt,occasion:Gt,photos:qt,ready:Vt,recipe:Kt,served:Yt,settings:Jt,shopping:Xt,swap:Zt,tonight:Qt,unit:ei,unitName:ti,unitOf:ii,want:ni};var ri=["sv"];var v={language:"en",texts:{}};function ce(i,e){v.texts[i]=e}var oi=i=>ri.find(e=>e.toLowerCase()===i);function pn(i){let e=(i||"en").toLowerCase().replace("_","-");return oi(e)??oi(e.split("-")[0])??"en"}var Pe;function li(i){Pe=i}function di(i){return i?Me(i.locale?.language||i.language):void 0}function Me(i){let e=pn(i);if(Pe)return Pe.use(e);v.language=e}function ai(i,e){let t=e.indexOf(".");return v.texts[i]?.areas[e.slice(0,t)]?.[e.slice(t+1)]}function hi(i,e){return e?i.replace(/\{(\w+)\}/g,(t,n)=>{let s=e[n];return s==null?t:String(s)}):i}function h(i,e){let t=v.language,n=ai(t,i);return n===void 0&&(n=ai(t="en",i)),n===void 0?i:(typeof n!="string"&&(n=n[new Intl.PluralRules(t).select(Number(e?.count??0))]??n.other),hi(n,e))}function ue(i,e=v.language){return v.texts[e]?.ingredients?.[i]??v.texts.en?.ingredients?.[i]??i}function ci(i){return v.texts[v.language]?.names?.one[i]??ue(i)}var ui=i=>(v.texts[v.language]??v.texts.en)?.names?.capital.includes(i)??!1;function Y(i,e,t=v.language){return v.texts[t]?.names?.[i][e]??v.texts.en?.names?.[i][e]??e}var k=()=>v.language;function pi(i){if(i&&typeof i=="object"){let e=i;if(e.translation_domain==="swizzle"&&e.translation_key){let t=v.texts[v.language]?.exceptions[e.translation_key]??v.texts.en?.exceptions[e.translation_key];if(t)return hi(t,e.translation_placeholders??void 0)}if("message"in e)return String(e.message)}return String(i)}var gn=4e3,mn=15e3,fn=6e5,pe=class{constructor(e,t=gn,n=mn,s=bn){this.loaded=new Set;this.busy=new Set;this.attempts=new Map;this.waits=new Map;this.wanted="en";this.fetch=e,this.patience=t,this.retry=n,this.changed=s}use(e){if(this.wanted=e,e==="en"||this.loaded.has(e)){this.apply(e);return}let t=this.waits.get(e);if(t)return t;if(this.attempts.has(e)){this.apply(e),this.busy.has(e)||this.start(e);return}let n,s=Promise.race([this.start(e),new Promise(r=>n=setTimeout(r,this.patience))]).then(()=>{clearTimeout(n),this.waits.delete(e),this.wanted===e&&this.apply(e)});return this.waits.set(e,s),s}async start(e){let t=(this.attempts.get(e)??0)+1;this.attempts.set(e,t),this.busy.add(e);try{ce(e,await this.fetch(e,t))}catch(n){console.warn(`Swizzle: couldn't load the "${e}" texts, showing English`,n),setTimeout(()=>{this.wanted===e?this.start(e):this.busy.delete(e)},Math.min(this.retry*2**(t-1),fn));return}this.busy.delete(e),this.loaded.add(e),!this.waits.has(e)&&this.wanted===e&&(this.apply(e),this.changed())}apply(e){v.language=v.texts[e]?e:"en"}};function bn(){let i=e=>{for(let t of e.querySelectorAll("*"))t.localName.startsWith("swizzle-")&&t.requestUpdate?.(),t.shadowRoot&&i(t.shadowRoot)};i(document)}var gi=async(i,e)=>{let t=`panel-${i}`,n=e>1?`&try=${e}`:"";return(await import(new URL(`./languages/${t}.js?v=${p[t]}${n}`,import.meta.url).href)).default};ce("en",{areas:si,exceptions:bt,ingredients:wt,names:yt});li(new pe(gi));var ge=globalThis,me=ge.ShadowRoot&&(ge.ShadyCSS===void 0||ge.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Re=Symbol(),mi=new WeakMap,ee=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==Re)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(me&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=mi.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&mi.set(t,e))}return e}toString(){return this.cssText}},fi=i=>new ee(typeof i=="string"?i:i+"",void 0,Re),x=(i,...e)=>{let t=i.length===1?i[0]:e.reduce((n,s,r)=>n+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+i[r+1],i[0]);return new ee(t,i,Re)},bi=(i,e)=>{if(me)i.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let n=document.createElement("style"),s=ge.litNonce;s!==void 0&&n.setAttribute("nonce",s),n.textContent=t.cssText,i.appendChild(n)}},Ee=me?i=>i:i=>i instanceof CSSStyleSheet?(e=>{let t="";for(let n of e.cssRules)t+=n.cssText;return fi(t)})(i):i;var{is:wn,defineProperty:yn,getOwnPropertyDescriptor:_n,getOwnPropertyNames:vn,getOwnPropertySymbols:kn,getPrototypeOf:xn}=Object,fe=globalThis,wi=fe.trustedTypes,Sn=wi?wi.emptyScript:"",$n=fe.reactiveElementPolyfillSupport,te=(i,e)=>i,Le={toAttribute(i,e){switch(e){case Boolean:i=i?Sn:null;break;case Object:case Array:i=i==null?i:JSON.stringify(i)}return i},fromAttribute(i,e){let t=i;switch(e){case Boolean:t=i!==null;break;case Number:t=i===null?null:Number(i);break;case Object:case Array:try{t=JSON.parse(i)}catch{t=null}}return t}},_i=(i,e)=>!wn(i,e),yi={attribute:!0,type:String,converter:Le,reflect:!1,useDefault:!1,hasChanged:_i};Symbol.metadata??=Symbol("metadata"),fe.litPropertyMetadata??=new WeakMap;var I=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=yi){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),s=this.getPropertyDescriptor(e,n,t);s!==void 0&&yn(this.prototype,e,s)}}static getPropertyDescriptor(e,t,n){let{get:s,set:r}=_n(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:s,set(o){let a=s?.call(this);r?.call(this,o),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??yi}static _$Ei(){if(this.hasOwnProperty(te("elementProperties")))return;let e=xn(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(te("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(te("properties"))){let t=this.properties,n=[...vn(t),...kn(t)];for(let s of n)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[n,s]of t)this.elementProperties.set(n,s)}this._$Eh=new Map;for(let[t,n]of this.elementProperties){let s=this._$Eu(t,n);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let s of n)t.unshift(Ee(s))}else e!==void 0&&t.push(Ee(e));return t}static _$Eu(e,t){let n=t.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return bi(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,n);if(s!==void 0&&n.reflect===!0){let r=(n.converter?.toAttribute!==void 0?n.converter:Le).toAttribute(t,n.type);this._$Em=e,r==null?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){let n=this.constructor,s=n._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let r=n.getPropertyOptions(s),o=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:Le;this._$Em=s;let a=o.fromAttribute(t,r.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(e,t,n,s=!1,r){if(e!==void 0){let o=this.constructor;if(s===!1&&(r=this[e]),n??=o.getPropertyOptions(e),!((n.hasChanged??_i)(r,t)||n.useDefault&&n.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,n))))return;this.C(e,t,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:s,wrapped:r},o){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),r!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,r]of this._$Ep)this[s]=r;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[s,r]of n){let{wrapped:o}=r,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,r,a)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(t)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};I.elementStyles=[],I.shadowRootOptions={mode:"open"},I[te("elementProperties")]=new Map,I[te("finalized")]=new Map,$n?.({ReactiveElement:I}),(fe.reactiveElementVersions??=[]).push("2.1.2");var Fe=globalThis,vi=i=>i,be=Fe.trustedTypes,ki=be?be.createPolicy("lit-html",{createHTML:i=>i}):void 0,Ci="$lit$",F=`lit$${Math.random().toFixed(9).slice(2)}$`,Ti="?"+F,An=`<${Ti}>`,q=document,ne=()=>q.createComment(""),se=i=>i===null||typeof i!="object"&&typeof i!="function",We=Array.isArray,zn=i=>We(i)||typeof i?.[Symbol.iterator]=="function",Ne=`[ 	
\f\r]`,ie=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,xi=/-->/g,Si=/>/g,j=RegExp(`>|${Ne}(?:([^\\s"'>=/]+)(${Ne}*=${Ne}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),$i=/'/g,Ai=/"/g,Pi=/^(?:script|style|textarea|title)$/i,Ue=i=>(e,...t)=>({_$litType$:i,strings:e,values:t}),g=Ue(1),Mi=Ue(2),Fo=Ue(3),V=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),zi=new WeakMap,G=q.createTreeWalker(q,129);function Ri(i,e){if(!We(i)||!i.hasOwnProperty("raw"))throw Error("invalid template strings array");return ki!==void 0?ki.createHTML(e):e}var Cn=(i,e)=>{let t=i.length-1,n=[],s,r=e===2?"<svg>":e===3?"<math>":"",o=ie;for(let a=0;a<t;a++){let l=i[a],c,u,d=-1,f=0;for(;f<l.length&&(o.lastIndex=f,u=o.exec(l),u!==null);)f=o.lastIndex,o===ie?u[1]==="!--"?o=xi:u[1]!==void 0?o=Si:u[2]!==void 0?(Pi.test(u[2])&&(s=RegExp("</"+u[2],"g")),o=j):u[3]!==void 0&&(o=j):o===j?u[0]===">"?(o=s??ie,d=-1):u[1]===void 0?d=-2:(d=o.lastIndex-u[2].length,c=u[1],o=u[3]===void 0?j:u[3]==='"'?Ai:$i):o===Ai||o===$i?o=j:o===xi||o===Si?o=ie:(o=j,s=void 0);let y=o===j&&i[a+1].startsWith("/>")?" ":"";r+=o===ie?l+An:d>=0?(n.push(c),l.slice(0,d)+Ci+l.slice(d)+F+y):l+F+(d===-2?a:y)}return[Ri(i,r+(i[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},re=class i{constructor({strings:e,_$litType$:t},n){let s;this.parts=[];let r=0,o=0,a=e.length-1,l=this.parts,[c,u]=Cn(e,t);if(this.el=i.createElement(c,n),G.currentNode=this.el.content,t===2||t===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(s=G.nextNode())!==null&&l.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let d of s.getAttributeNames())if(d.endsWith(Ci)){let f=u[o++],y=s.getAttribute(d).split(F),A=/([.?@])?(.*)/.exec(f);l.push({type:1,index:r,name:A[2],strings:y,ctor:A[1]==="."?Ie:A[1]==="?"?Be:A[1]==="@"?Oe:X}),s.removeAttribute(d)}else d.startsWith(F)&&(l.push({type:6,index:r}),s.removeAttribute(d));if(Pi.test(s.tagName)){let d=s.textContent.split(F),f=d.length-1;if(f>0){s.textContent=be?be.emptyScript:"";for(let y=0;y<f;y++)s.append(d[y],ne()),G.nextNode(),l.push({type:2,index:++r});s.append(d[f],ne())}}}else if(s.nodeType===8)if(s.data===Ti)l.push({type:2,index:r});else{let d=-1;for(;(d=s.data.indexOf(F,d+1))!==-1;)l.push({type:7,index:r}),d+=F.length-1}r++}}static createElement(e,t){let n=q.createElement("template");return n.innerHTML=e,n}};function J(i,e,t=i,n){if(e===V)return e;let s=n!==void 0?t._$Co?.[n]:t._$Cl,r=se(e)?void 0:e._$litDirective$;return s?.constructor!==r&&(s?._$AO?.(!1),r===void 0?s=void 0:(s=new r(i),s._$AT(i,t,n)),n!==void 0?(t._$Co??=[])[n]=s:t._$Cl=s),s!==void 0&&(e=J(i,s._$AS(i,e.values),s,n)),e}var He=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,s=(e?.creationScope??q).importNode(t,!0);G.currentNode=s;let r=G.nextNode(),o=0,a=0,l=n[0];for(;l!==void 0;){if(o===l.index){let c;l.type===2?c=new oe(r,r.nextSibling,this,e):l.type===1?c=new l.ctor(r,l.name,l.strings,this,e):l.type===6&&(c=new De(r,this,e)),this._$AV.push(c),l=n[++a]}o!==l?.index&&(r=G.nextNode(),o++)}return G.currentNode=q,s}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,t),t+=n.strings.length-2):n._$AI(e[t])),t++}},oe=class i{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,s){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=J(this,e,t),se(e)?e===m||e==null||e===""?(this._$AH!==m&&this._$AR(),this._$AH=m):e!==this._$AH&&e!==V&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):zn(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==m&&se(this._$AH)?this._$AA.nextSibling.data=e:this.T(q.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,s=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=re.createElement(Ri(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===s)this._$AH.p(t);else{let r=new He(s,this),o=r.u(this.options);r.p(t),this.T(o),this._$AH=r}}_$AC(e){let t=zi.get(e.strings);return t===void 0&&zi.set(e.strings,t=new re(e)),t}k(e){We(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,n,s=0;for(let r of e)s===t.length?t.push(n=new i(this.O(ne()),this.O(ne()),this,this.options)):n=t[s],n._$AI(r),s++;s<t.length&&(this._$AR(n&&n._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let n=vi(e).nextSibling;vi(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},X=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,s,r){this.type=1,this._$AH=m,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=m}_$AI(e,t=this,n,s){let r=this.strings,o=!1;if(r===void 0)e=J(this,e,t,0),o=!se(e)||e!==this._$AH&&e!==V,o&&(this._$AH=e);else{let a=e,l,c;for(e=r[0],l=0;l<r.length-1;l++)c=J(this,a[n+l],t,l),c===V&&(c=this._$AH[l]),o||=!se(c)||c!==this._$AH[l],c===m?e=m:e!==m&&(e+=(c??"")+r[l+1]),this._$AH[l]=c}o&&!s&&this.j(e)}j(e){e===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Ie=class extends X{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===m?void 0:e}},Be=class extends X{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==m)}},Oe=class extends X{constructor(e,t,n,s,r){super(e,t,n,s,r),this.type=5}_$AI(e,t=this){if((e=J(this,e,t,0)??m)===V)return;let n=this._$AH,s=e===m&&n!==m||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,r=e!==m&&(n===m||s);s&&this.element.removeEventListener(this.name,this,n),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},De=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){J(this,e)}};var Tn=Fe.litHtmlPolyfillSupport;Tn?.(re,oe),(Fe.litHtmlVersions??=[]).push("3.3.3");var Ei=(i,e,t)=>{let n=t?.renderBefore??e,s=n._$litPart$;if(s===void 0){let r=t?.renderBefore??null;n._$litPart$=s=new oe(e.insertBefore(ne(),r),r,void 0,t??{})}return s._$AI(i),s};var je=globalThis,E=class extends I{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ei(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return V}};E._$litElement$=!0,E.finalized=!0,je.litElementHydrateSupport?.({LitElement:E});var Pn=je.litElementPolyfillSupport;Pn?.({LitElement:E});(je.litElementVersions??=[]).push("4.2.2");var ae=["ready","swap","fetch","short"];var b=(i,e)=>(t,...n)=>t.callWS({type:`swizzle/${i}`,...e(...n)}),we={data:b("data",()=>({})),builtin:b("builtin",()=>({})),saveBar:b("bar/save",(i,e)=>({...i,...e&&{bar_id:e}})),putAway:b("bar/put_away",(i,e)=>({bar_id:i,away:e})),deleteBar:b("bar/delete",i=>({bar_id:i})),addItem:b("item/save",i=>i),saveItem:b("item/save",(i,e)=>({...e,item_id:i})),setStatus:b("item/status",(i,e)=>({item_id:i,status:e})),begin:b("item/begin",i=>({item_id:i})),openSpare:b("item/open_spare",i=>({item_id:i})),moveItem:b("item/move",(i,e,t)=>({item_id:i,bar_id:e,...t&&{quantity:t}})),deleteItem:b("item/delete",i=>({item_id:i})),saveIngredient:b("ingredient/save",(i,e)=>({...i,...e&&{ingredient_id:e}})),deleteIngredient:b("ingredient/delete",i=>({ingredient_id:i})),setGlass:b("ingredient/glass",(i,e)=>({ingredient_id:i,glass:e})),setFresh:b("ingredient/fresh",(i,e)=>({ingredient_id:i,days:e})),setSwaps:b("ingredient/swaps",(i,e)=>({ingredient_id:i,substitutes:e})),addDrink:b("drink/add",(i,e)=>({...i,version:e})),saveDrink:b("drink/save",(i,e)=>({...e,drink_id:i})),deleteDrink:b("drink/delete",i=>({drink_id:i})),hideDrink:b("drink/hide",(i,e)=>({drink_id:i,hidden:e})),setHouse:b("drink/house",i=>({version_id:i})),addVersion:b("version/add",(i,e,t,n)=>({...t,drink_id:i,based_on:e,...n&&{pour_id:n}})),saveVersion:b("version/save",(i,e)=>({...e,version_id:i})),deleteVersion:b("version/delete",i=>({version_id:i})),addWant:b("want/add",i=>i),saveWant:b("want/save",(i,e)=>({...e,want_id:i})),tickWant:b("want/tick",(i,e)=>({want_id:i,done:e})),deleteWant:b("want/delete",i=>({want_id:i})),setAmount:b("item/amount",(i,e)=>({item_id:i,remaining_ml:e})),weigh:b("item/amount",(i,e,t)=>({item_id:i,grams:e,weighed:t})),readScale:b("scale/read",()=>({})),setDensity:b("ingredient/density",(i,e)=>({ingredient_id:i,density:e})),logPour:b("pour/log",i=>i),savePour:b("pour/save",(i,e)=>({...e,pour_id:i})),ratePour:b("pour/rate",(i,e)=>({pour_id:i,rating:e})),deletePour:b("pour/delete",i=>({pour_id:i})),setFavourite:b("drink/favourite",(i,e)=>({drink_id:i,on:e})),setPhotos:b("photos/set",(i,e,t)=>({of:i,id_of:e,photo_ids:t})),addToList:b("shopping/add",i=>i),saveSettings:b("settings/save",i=>i),savePlaces:b("locations/save",i=>({locations:i})),users:b("access/users",()=>({})),saveReadOnly:b("access/save",i=>({read_only_users:i})),applyImport:b("import/apply",(i,e,t)=>({token:i,theirs:e,people:t}))};var Li=i=>i.normalize("NFD").replace(/[\p{M}'’]/gu,"").toLowerCase(),B=(i,e)=>i.name.localeCompare(e.name,k()),Ge=i=>i.split(/[^\p{L}\p{N}]+/u);function qe(i){let e=Li(i.trim()),t=Ge(e).filter(Boolean);return n=>{let s=Li(n);if(!(!t.length||!t.every(r=>Ge(s).some(o=>o.startsWith(r)))))return s===e?0:t.every(r=>Ge(s).includes(r))?1:s.startsWith(e)?2:3}}function _e(i,e){let t=e.map(i).filter(n=>n!==void 0);return t.length?Math.min(...t):void 0}var ye=class{constructor(e,t,n=[]){this.builtinDays=new Map;this.all=new Map;this.below=new Map;this.kinds=e.kinds,this.kindGlass=e.lists.kind_glass,this.kindDays=e.lists.kind_fresh_days;for(let s of e.ingredients)this.all.set(s.id,{...s,name:ue(s.id),builtin:!0});for(let s of t)this.all.set(s.id,{...s,name:s.name??"",builtin:!1});for(let{id:s,glass:r,fresh_days:o,substitutes:a}of n){let l=this.all.get(s);l&&(o!=null&&this.builtinDays.set(s,l.fresh_days??null),this.all.set(s,{...l,...r&&{glass:r},...o!=null&&{fresh_days:o},...a&&{substitutes:a}}))}for(let s of this.all.values()){let r=s.parent_id??null;this.below.set(r,[...this.below.get(r)??[],s])}for(let s of this.below.values())s.sort(B)}get(e){return this.all.get(e)}name(e){return this.all.get(e)?.name??""}own(){return[...this.all.values()].filter(e=>!e.builtin).sort(B)}above(e){let t=[];for(let n=this.up(this.all.get(e));n;n=this.up(n))t.unshift(n.name);return t}up(e){return e?.parent_id?this.all.get(e.parent_id):void 0}tree(e){let t=[],n=(s,r)=>{for(let o of s)t.push({one:o,depth:r}),n(this.below.get(o.id)??[],r+1)};return n((this.below.get(null)??[]).filter(s=>s.kind===e),0),t}search(e){let t=qe(e),n=[];for(let s of this.all.values()){let r=_e(t,this.names(s.id));if(r!==void 0){n.push({one:s,rank:r});continue}let o=s.aliases?.find(a=>t(a)!==void 0);o&&n.push({one:s,alias:o,rank:t(o)})}return n.sort((s,r)=>s.rank-r.rank||B(s.one,r.one)).map(({one:s,alias:r})=>({one:s,alias:r}))}names(e){let t=this.all.get(e);return t?[t.name,...t.builtin?[ue(e,"en")]:[]]:[]}one(e){return this.all.get(e)?.builtin?ci(e):this.name(e)}inline(e,t=this.name(e)){return this.all.get(e)?.builtin&&!ui(e)?t.charAt(0).toLocaleLowerCase(k())+t.slice(1):t}line(e){let t=[];for(let n=this.all.get(e);n;n=this.up(n))t.push(n);return t}root(e){return this.line(e).at(-1)}abv(e){return this.line(e).find(t=>t.abv!=null)?.abv??null}is(e,t){return this.line(e).some(n=>n[t])}keeps(e){return this.nearestDays(this.line(e))}saidKeeps(e){let t=this.all.get(e);return t&&(!t.builtin||this.builtinDays.has(e))?t.fresh_days??void 0:void 0}usuallyKeeps(e){let[t,...n]=this.line(e);if(!t)return null;let s=this.builtinDays.has(e)?this.builtinDays.get(e):t.builtin?t.fresh_days:null;return this.nearestDays([{...t,fresh_days:s},...n])}nearestDays(e){let t=e.find(n=>n.fresh_days!=null)?.fresh_days;return t===void 0?this.kindDays[e[0]?.kind]??null:t||null}swaps(e){return(this.all.get(e)?.substitutes??[]).flatMap(t=>this.all.get(t)??[])}swapped(){return[...this.all.values()].filter(e=>e.substitutes?.length).sort(B)}glass(e){let t=this.line(e);return t.find(n=>n.glass)?.glass??this.kindGlass[t[0]?.kind]??null}};function P(i,e){let t=i.label??e.name(i.ingredient_id);return i.vintage?`${t} ${i.vintage}`:t}var z=i=>i.bars.filter(e=>!e.away),_="all";function Mn(i,e){return e===_&&z(i).length>1?_:i.bars.find(t=>t.id===e)?.id??z(i)[0]?.id??""}function Ni(i,e){let t=Mn(i,e);return t===_||z(i).some(n=>n.id===t)?t:z(i)[0]?.id??""}var Z=i=>i!==!1;function Hi(i,e){let t=z(i);if(!e||e===_)return{choice:t.length===1?t[0].id:_};let n=i.bars.find(s=>s.id===e);return n?n.away?{away:n.name}:{choice:n.id}:{gone:!0}}function Q(i,e){let t=Math.floor(Number(e));return!(t>0)||i.length<=t+1?{shown:i,more:0}:{shown:i.slice(0,t),more:i.length-t}}var Ii=["past","out","low"];function Bi(i,e,t){let n=new Set(z(i).map(s=>s.id));return i.items.filter(s=>(t==="past"?i.fresh[s.id]?.state==="past":s.status===t)&&(s.bar_id===null||(e===_?n.has(s.bar_id):s.bar_id===e)))}var Rn=["tonight","drinks","bar","shopping","log","menus","settings"],En="/swizzle",S=(i,...e)=>[En,...i===Rn[0]?[]:[i],...e.map(encodeURIComponent)].join("/");function Ln(i,e){e?history.replaceState(history.state,"",i):history.pushState({swizzle:!0},"",i),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:e}}))}function Nn(i){Ln(i,!1)}var Hn=i=>i.ctrlKey||i.metaKey||i.shiftKey;function C(i,e,t=Nn){Hn(i)||(i.preventDefault(),t(e))}var In=i=>new Date(`${i}T12:00:00`).toLocaleDateString(k(),{day:"numeric",month:"short",year:"numeric"}),Bn=24*3600*1e3;function Oi(i,e=new Date){let[t,n,s]=i.split("-").map(Number),r=Math.round((Date.UTC(e.getFullYear(),e.getMonth(),e.getDate())-Date.UTC(t,n-1,s))/Bn),o=new Intl.RelativeTimeFormat(k(),{numeric:"auto"});return r<14?o.format(-r,"day"):r<60?o.format(-Math.floor(r/7),"week"):r<730?o.format(-Math.floor(r/30.44),"month"):o.format(-Math.floor(r/365.25),"year")}var On=(i,e)=>["syrup","juice"].includes(e.get(i.ingredient_id)?.kind??"");function le(i,e,t,n){return e.why==="best_before"?h("fresh.bestBefore",{date:In(e.until)}):e.why==="bought"?h("fresh.bought",{ago:Oi(i.bought_on,n)}):e.why==="opened"?h(On(i,t)?"fresh.made":"fresh.opened",{ago:Oi(i.opened_on,n)}):""}function Di(i,e,t,n){return i.flatMap(s=>{let[r,o]=[e.items.find(l=>l.id===s),e.fresh[s]];if(!r||!o)return[];let a=r.label?P(r,t):t.inline(r.ingredient_id);return[h("fresh.one",{name:a,reason:le(r,o,t,n)})]}).join("; ")}var K={ml:1,cl:10,oz:30},Fi=i=>i in K,Ve=i=>i!=="top_up"&&i!=="rinse",ve=i=>Math.round(i*1e4)/1e4;function ke({amount:i,unit:e},t,n=1){if(i===null)return{amount:i,unit:e};let s=ve(i*n);if(!Fi(e)||e===t)return{amount:s,unit:e};let r=s*K[e];if(e!=="oz"&&t!=="oz")return{amount:ve(r/K[t]),unit:t};let o=t==="oz"?K.oz/4:2.5;return{amount:ve(Math.max(1,Math.round(ve(r/o)))*o/K[t]),unit:t}}var Dn={...K,dash:1,drop:.05,barspoon:5,tsp:5,tbsp:15,rinse:2,top_up:60},Ke=({amount:i,unit:e})=>(Ve(e)?i??0:1)*(Dn[e]??0);var Wi=(i,e)=>e==="ml"?Math.round(i):Math.round(i/K[e]*10)/10;var Fn=[[1/8,"\u215B"],[1/4,"\xBC"],[1/3,"\u2153"],[1/2,"\xBD"],[2/3,"\u2154"],[3/4,"\xBE"]];function Ye(i,e){if(e!=="ml"&&e!=="cl"){let t=Math.floor(i),n=Fn.find(([s])=>Math.abs(i-t-s)<.004);if(n)return`${t||""}${n[1]}`}return i.toLocaleString(k(),{maximumFractionDigits:2,useGrouping:!1})}var ji="other",xe=class{constructor(e,t,n){this.byId=new Map;this.versions=new Map;this.catalog=n,this.lists=e.lists,this.data=t,this.made=new Set(t.pours.map(l=>l.drink_id)),this.glasses=new Map(e.lists.glasses.map(l=>[l.id,l]));let s=new Map(t.drink_overrides.map(l=>[l.id,l])),r=new Map(t.version_overrides.map(l=>[l.id,l.photo_ids??[]])),o=[...e.versions.map(l=>({...l,name:Y("versions",l.name),source:l.source&&Y("sources",l.source),photo_ids:r.get(l.id)??[],builtin:!0})),...t.versions.map(l=>({...l,photo_ids:l.photo_ids??[],builtin:!1,by:t.people[l.created_by??""]}))],a=new Map;for(let l of o)this.versions.set(l.id,l),a.set(l.drink_id,[...a.get(l.drink_id)??[],l]);for(let l of[...e.drinks,...t.drinks]){let c=a.get(l.id);if(!c)continue;let u=s.get(l.id),d=u?.house_version_id??l.house_version_id,f=c.find(y=>y.id===d)??c[0];this.byId.set(l.id,{id:l.id,name:l.name??Y("drinks",l.id),aliases:l.aliases,families:l.families,occasions:l.occasions??[],riff_of:l.riff_of,builtin:l.name==null,hidden:u?.hidden??!1,photo_ids:(l.name==null?u?.photo_ids:l.photo_ids)??[],versions:[f,...c.filter(y=>y!==f)],house:f,classic:c[0]})}this.drinks=[...this.byId.values()].sort(B)}drink(e){return e?this.byId.get(e):void 0}version(e){return e?this.versions.get(e):void 0}borrowed(e){let t=this.byId.get(e.drink_id);if(!(!t||e.photo_ids.length))return t.classic.photo_ids.length?{id:t.classic.photo_ids[0],of:t.classic}:t.photo_ids.length?{id:t.photo_ids[0],of:null}:void 0}photo(e){return e.photo_ids[0]??this.borrowed(e)?.id}cover(e,t=e.house){return(t===e.house?e.photo_ids[0]:void 0)??this.photo(t)}riffs(e){return this.drinks.filter(t=>t.riff_of===e&&!t.hidden)}spirits(e){let t=e.versions.flatMap(n=>n.lines.filter(s=>s.unit!=="rinse").map(s=>this.catalog.root(s.ingredient_id)));return[...new Set(t)].filter(n=>n?.kind==="spirit")}search(e,{family:t="",occasion:n="",spirit:s="",strong:r="",favourite:o=!1,unmade:a=!1}={}){let l=this.drinks.filter(d=>!d.hidden&&(!o||this.data.favourites.includes(d.id))&&(!a||!this.made.has(d.id))&&(!t||d.families.includes(t))&&(!n||d.occasions.includes(n))&&(!s||this.spirits(d).some(f=>f.id===s))&&(!r||d.versions.some(f=>jn(f,this)===r)));if(!e.trim())return l;let c=qe(e),u=d=>{let f=_e(c,[d.name,...d.builtin?[Y("drinks",d.id,"en")]:[],...d.aliases]);if(f!==void 0)return f;let y=d.versions.flatMap(A=>A.lines.flatMap(O=>this.catalog.names(O.ingredient_id)));return _e(c,y)===void 0?void 0:10};return l.map(d=>({drink:d,rank:u(d)})).filter(d=>d.rank!==void 0).sort((d,f)=>d.rank-f.rank).map(({drink:d})=>d)}glassName(e,t=null){return e===ji?t??"":e?Y("glasses",e):""}standIn(e){return this.glasses.get(e??"")?.stand_in}bottle(e){let t=e.item_id?this.data.items.find(n=>n.id===e.item_id):void 0;return t?P(t,this.catalog):""}},Je=i=>i!==null&&i<=1?1:i??1;function de({amount:i,unit:e}){return h(`unit.${e}`,{count:Je(i),n:i===null?"":Ye(i,e)})}function Se(i,e,t=i.amount){return(i.unit==="piece"?Je(t)>1:!["slice","wedge","twist","leaf","sprig"].includes(i.unit))?e.name(i.ingredient_id):e.one(i.ingredient_id)}function Ui(i,e,t,n=1){let s=ke(i,t,n),r=e.inline(i.ingredient_id,Se(i,e,s.amount));return Ve(i.unit)?["slice","wedge","twist","leaf","sprig"].includes(i.unit)?h(`unitOf.${i.unit}`,{count:Je(s.amount),n:Ye(s.amount??1,i.unit),name:r}):`${de(s)} ${r}`:r}var R=i=>new Intl.ListFormat(k(),{type:"conjunction"}).format(i);var Wn={shake:.25,stir:.2,throw:.2,blend:.4,swizzle:.35,build:.1,muddle:.1,heat:0},Un=["spirit","liqueur","fortified_wine","wine","beer_cider"];function Gi(i,e){let{catalog:t}=e,[n,s]=[0,0];for(let a of i.lines){let l=t.get(a.ingredient_id)?.kind;if(!l||l==="fresh"||l==="pantry"||a.optional||a.how==="beside")continue;let c=t.abv(a.ingredient_id);if(c===null&&Un.includes(l))return;let u=Ke(a);n+=u,s+=u*(c??0)/100}if(!n)return;let r=i.ice!=="none"||["shake","stir","throw","blend"].includes(i.method),o=i.lines.filter(a=>!Ki(a,t)&&a.how!=="beside").reduce((a,l)=>a+Ke(l),0);return 100*s/(n+(r?o*Wn[i.method]:0))}var qi=15;function jn(i,e){let t=Gi(i,e);return t===void 0?void 0:t<qi?"light":"strong"}function Vi(i,e){let t=Gi(i,e);return t===void 0?"":t<.5?h("recipe.noAlcohol"):h("recipe.strength",{percent:Math.round(t)})}var Gn=["piece","slice","wedge","twist","leaf","sprig"],Ki=(i,e)=>!i.how&&(i.unit==="top_up"||i.unit!=="rinse"&&e.is(i.ingredient_id,"fizzy"));function Yi(i,e,t,n=1){let{catalog:s}=e,{method:r,ice:o,lines:a,garnish:l}=i,c=[],u=w=>R(w.map(H=>{let ft=s.inline(H.ingredient_id,Se({...H,unit:H.unit==="piece"?"piece":"ml"},s,(H.amount??1)*n));return H.optional?h("make.optional",{name:ft}):ft})),d=(w,H)=>{H?H.length&&c.push(h(w,{list:u(H)})):c.push(h(w))},f=r==="heat",y=!["shake","stir","throw","blend","heat"].includes(r),A=r==="build"&&i.serves>1,O=i.glass==="heatproof"||i.glass==="coffee_mug",hn=O||f||e.drink(i.drink_id)?.families.includes("hot"),cn=w=>s.get(w.ingredient_id)?.kind,N=a.filter(w=>w.how==="muddle"&&r!=="blend");r==="muddle"&&!N.length&&(N=a.filter(w=>!w.how&&(cn(w)==="fresh"||s.root(w.ingredient_id)?.id==="sugar")));let ct=a.filter(w=>w.unit==="rinse"),ut=a.filter(w=>w.how==="float"),pt=[...a,...l.map(w=>({...w,optional:!1}))].filter(w=>w.how==="rim"),gt=a.filter(w=>w.how==="drop"),Te=a.filter(w=>w.how==="beside"),D=f?[]:a.filter(w=>Ki(w,s)&&!N.includes(w)),M=a.filter(w=>![...N,...ct,...ut,...pt,...gt,...Te,...D].includes(w));y&&o==="none"&&!M.length&&!N.length&&([M,D]=[D.slice(0,1),D.slice(1)]),O&&!f&&!A?d("make.warm"):o==="none"&&!hn&&!A&&d("make.chill"),d("make.rim",pt),d("make.rinse",ct),f||d(y?"make.muddleGlass":r==="stir"?"make.muddleMixing":"make.muddleShaker",N),f?(d("make.heat",M),M.some(w=>Gn.includes(w.unit))&&d("make.steep"),d(i.serves>1?"make.serveMany":"make.pourOut")):A?(d("make.bowl",M),d("make.bowlTop",D),d(o==="none"?"make.serveMany":"make.serveManyIce")):y?(d(N.length?"make.add":"make.pour",M),r==="swizzle"?d(o==="crushed"||o==="none"?"make.swizzleCrushed":"make.swizzle"):o!=="none"&&d(`make.fill_${o}`),d("make.top",D),r!=="swizzle"&&M.length+N.length+D.length>1&&M.length+N.length>0&&d("make.stirGently")):(r==="shake"&&M.some(w=>s.is(w.ingredient_id,"foams"))?(d("make.dryShake",M),d("make.shakeAgain")):d(`make.${r}`,M),d(r==="blend"?"make.pourOut":`make.strain_${o}`),d("make.top",D)),d("make.float",ut),d("make.drop",gt),Te.length&&c.push(h("make.beside",{list:R(Te.map(w=>Ui(w,s,t,n)))}));let mt=l.filter(w=>w.how!=="rim").map(w=>Ui(w,s,t,n));return mt.length&&c.push(h("make.garnish",{list:R(mt)})),c}var qn=3,Vn=["beer","wine","soft","other"],$e=class{constructor(e,t,n){this.data=e,this.catalog=t,this.book=n,this.matches=e.matches,this.used=z(e)}pick(e){return Ni(this.data,e)}bar(e){return this.data.bars.find(t=>t.id===e)}drink(e,t){let n=t===_?this.matches.drinks[e.id].at:[{bar_id:t,version_id:this.matches.bars[t].drinks[e.id]}],{bar_id:s,version_id:r}=n[0];return{version:this.book.version(r),match:this.matches.bars[s].versions[r],bar:this.bar(s),bars:n.map(o=>this.bar(o.bar_id))}}version(e,t){let n=t===_?this.used.map(a=>a.id):[t],s=a=>this.matches.bars[a].versions[e],r=Math.min(...n.map(a=>ae.indexOf(s(a).state))),o=n.filter(a=>ae.indexOf(s(a).state)===r);return{version:this.book.version(e),match:s(o[0]),bar:this.bar(o[0]),bars:o.map(a=>this.bar(a))}}thing({ingredient_id:e,item_id:t}){let n=this.data.items.find(s=>s.id===t);return n?n.label?P(n,this.catalog):this.catalog.inline(n.ingredient_id):this.catalog.inline(e)}from(e){return[...new Set(e.map(n=>n.bar_id))].map(n=>h("ready.from",{names:R(e.filter(s=>s.bar_id===n).map(s=>this.thing(s))),bar:this.bar(n).name})).join(", ")}names(e){return R(e.map(t=>this.catalog.inline(t)))}swaps(e){return R(e.map(t=>h("swap.one",{use:this.catalog.inline(t.use),for:this.catalog.inline(t.for)})))}past(e){let t=e?.length?Di(e,this.data,this.catalog):"";return t&&h("fresh.past",{reason:t})}text({match:e,bar:t,bars:n},s){let r=s===_&&this.used.length>1;if(e.state==="ready")return r?h("ready.readyAt",{bars:R(n.map(c=>c.name))}):h("ready.ready");let o=e.fetch.length?h(r?"ready.fetchAt":"ready.fetch",{list:this.from(e.fetch),bar:t.name}):"",a=e.buy.length?h("ready.short",{count:e.buy.length,list:this.names(e.buy)}):"",l=e.swaps.length?h(r&&e.state==="swap"?"swap.withAt":"swap.with",{list:this.swaps(e.swaps),bar:t.name}):"";return[a,o,l].filter(Boolean).join(" \xB7 ")}line(e,t){let n=a=>{let{made:l,from:c=[]}=this.catalog.get(a),u=c.map(d=>this.catalog.inline(d));return h(`made.${l??"other"}`,{from:R(u),a:u[0],b:u[1]})};if(e.how==="missing")return e.buy===t?h("ready.missing"):h("ready.missingBuy",{name:this.catalog.inline(e.buy)});if(e.how==="not_enough"){let a=this.data.settings.units;return h("ready.notEnough",{left:de({amount:Wi(e.left,a),unit:a})})}if(e.how==="made")return n(e.made);if(e.how==="other_bottle")return h("ready.instead",{name:this.thing({ingredient_id:"",item_id:e.item_id})});if(e.how==="there")return"";let s=[this.from(e.fetch),e.made?n(e.made):""];if(e.how==="fetch")return s.filter(Boolean).join(" \xB7 ");let r=e.fetch.length?void 0:this.data.items.find(a=>a.id===e.item_id),o=this.catalog.inline(e.use);return[h("swap.line",{name:r?.label?`${o} (${P(r,this.catalog)})`:o}),...s].filter(Boolean).join(" \xB7 ")}served(e){let t=new Map;for(let r of e===_?this.used:[this.bar(e)])for(let o of this.matches.bars[r.id].served){if(e===_&&o.state==="fetch")continue;let a=t.get(o.item_id);a?a.bars.push(r):t.set(o.item_id,{one:o,bars:[r]})}let n=[...t.values()].map(({one:r,bars:o})=>{let a=this.data.items.find(d=>d.id===r.item_id),l=r.state==="fetch"?h("ready.fetchFrom",{bar:this.bar(r.bar_id).name}):e===_&&o.length<this.used.length?o[0].name:"",c=a?.label?this.catalog.name(a.ingredient_id):"",u={id:r.item_id,name:a?P(a,this.catalog):h("served.tapWater"),about:[c,a?.producer,l].filter(Boolean).join(" \xB7 "),fetch:r.state==="fetch",glass:a?a.glass??this.catalog.glass(a.ingredient_id):this.catalog.glass("still_water"),photo:a?.photo_ids[0]};return{one:r,offer:u}}),s=r=>r.one.item_id===null?1:r.one.state==="fetch"?2:0;return n.sort((r,o)=>s(r)-s(o)||r.offer.name.localeCompare(o.offer.name,k())),Vn.map(r=>({group:r,items:n.filter(o=>o.one.group===r).map(o=>o.offer)})).filter(r=>r.items.length)}first(e){let t=new Map;for(let s of e===_?this.used:[this.bar(e)]){let{first:r,versions:o}=this.matches.bars[s.id];for(let{item_id:a,drinks:l}of r){let c=this.data.items.find(d=>d.id===a),u=t.get(a)??{item:c,drinks:[]};t.set(a,u);for(let{drink_id:d,version_id:f}of l)u.drinks.some(y=>y.version.drink_id===d)||u.drinks.push({version:this.book.version(f),match:o[f],bar:s,bars:[s]})}}let n=({item:s})=>this.data.fresh[s.id]?.until??"";return[...t.values()].map(({item:s,drinks:r})=>({item:s,drinks:r.sort((o,a)=>ae.indexOf(o.match.state)-ae.indexOf(a.match.state)).slice(0,qn)})).sort((s,r)=>n(s).localeCompare(n(r)))}versionName(e){let t=this.book.drink(e.drink_id);return t.versions.length>1?`${t.name} (${e.name})`:t.name}want(e){return this.data.wants.find(t=>t.drink_id===e&&!t.done_on)}};var Kn=200,Yn=1e4,Xe=class{constructor(){this.homeLanguage="";this.listeners=new Set;this.soon=()=>{clearTimeout(this.timer),this.timer=setTimeout(()=>{this.load()},Kn)}}get now(){if(!(!this.data||!this.builtin)){if(!this.home||this.homeLanguage!==k()){let e=new ye(this.builtin,this.data.ingredients,this.data.ingredient_overrides),t=new xe(this.builtin,this.data,e);this.home={data:this.data,catalog:e,book:t,ready:new $e(this.data,e,t)},this.homeLanguage=k()}return this.home}}attach(e,t){return this.hass=e,this.listeners.add(t),this.listeners.size===1&&this.start(),()=>{this.listeners.delete(t),this.listeners.size||this.end()}}start(){this.hass.connection?.addEventListener("ready",this.soon),this.subscribe(),this.load()}subscribe(){if(this.stop)return;let e=this.hass.connection?.subscribeMessage(this.soon,{type:"swizzle/subscribe"});this.stop=e,e?.catch(()=>this.stop=void 0)}end(){this.hass?.connection?.removeEventListener("ready",this.soon),this.stop?.then(e=>e()).catch(()=>{}),this.stop=void 0,clearTimeout(this.timer)}async load(){try{this.builtin??=await we.builtin(this.hass),this.data=await we.data(this.hass),this.home=void 0,this.error=void 0,this.subscribe()}catch(e){this.error=e,clearTimeout(this.timer),this.listeners.size&&(this.timer=setTimeout(()=>{this.load()},Yn))}for(let e of this.listeners)e()}},Ae=new Xe;function Jn(i){let e=i?.code;return e==="unknown_command"||e==="not_loaded"?h("card.notLoaded"):pi(i)}var ze=class extends E{constructor(){super(...arguments);this._tick=0;this._drawn=""}static{this.properties={hass:{attribute:!1},_config:{state:!0},_tick:{state:!0}}}setConfig(t){if(!t)throw new Error("No configuration");this._config=t}scheduleUpdate(){let t=di(this.hass);return t?t.then(()=>super.scheduleUpdate()):super.scheduleUpdate()}shouldUpdate(t){return!(t.size===1&&t.has("hass")&&this._detach&&this._drawn===k())}updated(){this._drawn=k(),this.follow()}connectedCallback(){super.connectedCallback(),this.hasUpdated&&this.follow()}disconnectedCallback(){super.disconnectedCallback(),this._detach?.(),this._detach=void 0}follow(){this.hass&&this.isConnected&&(this._detach??=Ae.attach(this.hass,()=>this._tick++))}get home(){return Ae.now}get problem(){return Ae.error?Jn(Ae.error):""}},T=class extends ze{getGridOptions(){return{columns:6,min_columns:4,rows:"auto"}}getCardSize(){return 4}at(e,t){return t!==_&&e.data.bars.length>1?e.data.bars.find(n=>n.id===t)?.name??"":""}render(){let{home:e,_config:t}=this;if(!t)return m;let n=e&&Hi(e.data,t.bar);if(!e||!n||this.problem)return this.frame(t.title,"",g`<p class="muted">${this.problem||h("common.loading")}</p>`);if(!("choice"in n)){let{title:o,path:a}=this.heading(e,_);return this.frame(t.title||o,a,g`<p class="muted">${"away"in n?h("card.barAway",{bar:n.away}):h("card.barGone")}</p>`)}let{title:s,path:r}=this.heading(e,n.choice);return this.frame(t.title||s,r,this.body(e,n.choice))}frame(e,t,n){return g`<ha-card>
      ${e?g`<h2>${t?g`<a href=${t} @click=${s=>C(s,t)}>${e}</a>`:e}</h2>`:m}
      ${n}
    </ha-card>`}more(e,t){return e?g`<a class="more" href=${t} @click=${n=>C(n,t)}>${h("card.more",{count:e})}</a>`:m}static{this.styles=x`
    :host {
      display: block;
      color: var(--primary-text-color);
    }
    ha-card {
      height: 100%;
      box-sizing: border-box;
      padding: 12px 16px;
      overflow: hidden;
    }
    h2 {
      margin: 0 0 8px;
      font-size: 20px;
      font-weight: 500;
      line-height: 28px;
      overflow-wrap: anywhere;
    }
    h2 a {
      color: inherit;
      text-decoration: none;
    }
    h2 a:hover {
      text-decoration: underline;
    }
    h3 {
      margin: 12px 0 4px;
      font-size: 14px;
      font-weight: 500;
      color: var(--secondary-text-color);
    }
    h2 + h3 {
      margin-top: 0;
    }
    p {
      margin: 0;
    }
    a:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
      border-radius: 4px;
    }
    .muted {
      color: var(--secondary-text-color);
      font-size: 14px;
    }
    .rows {
      display: grid;
      /* A wide card shows them side by side. */
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
      column-gap: 24px;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: 48px;
      padding: 4px 0;
      color: inherit;
      text-decoration: none;
    }
    .pic {
      flex: none;
      line-height: 0;
      color: var(--secondary-text-color);
    }
    .what {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      overflow-wrap: anywhere;
    }
    .what .muted {
      font-size: 13px;
    }
    .more {
      display: inline-block;
      padding: 10px 0 4px;
      font-size: 14px;
      font-weight: 500;
      color: var(--primary-color);
      text-decoration: none;
    }
  `}},L=class extends ze{change(e,t){let n={...this._config,[e]:t};(t===void 0||t==="")&&delete n[e],this._config=n,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:n},bubbles:!0,composed:!0}))}check(e,t,n=!0){return g`<label class="check">
      <input type="checkbox" .checked=${this._config[e]??n}
        @change=${s=>{let r=s.target.checked;this.change(e,r===n?void 0:r)}} />
      <span>${h(t)}</span>
    </label>`}select(e,t,n){let s=this._config[e]??"",r=n.some(([o])=>o===s)?n:[...n,[s,h("card.gone")]];return g`<label>${h(t)}
      <select @change=${o=>this.change(e,o.target.value)}>
        ${r.map(([o,a])=>g`<option value=${o} ?selected=${o===s}>${a}</option>`)}
      </select>
    </label>`}rows(e){return g`<label>${h("card.rows")}
      <input type="number" inputmode="numeric" min="1" max="200" .value=${String(this._config[e]??"")} @change=${t=>{let n=Math.floor(Number(t.target.value));this.change(e,n>0?n:void 0)}} />
      <span class="hint">${h("card.rowsHint")}</span>
    </label>`}render(){let{home:e,_config:t}=this;if(!t)return m;if(!e||this.problem)return g`<p class="hint">${this.problem||h("common.loading")}</p>`;let n=e.data.bars.map(s=>[s.id,s.away?`${s.name} (${h("settings.away").toLocaleLowerCase(k())})`:s.name]);return g`
      ${this.fields(e)}
      ${n.length>1||t.bar?this.select("bar","card.bar",[["",h("tonight.all")],...n]):m}
      <label>${h("card.title")}
        <input type="text" maxlength="80" .value=${t.title??""} @input=${s=>this.change("title",s.target.value)} />
        <span class="hint">${h("card.titleHint")}</span>
      </label>
    `}static{this.styles=x`
    :host {
      display: block;
    }
    label {
      display: block;
      margin-bottom: 16px;
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    input:not([type="checkbox"]),
    select {
      display: block;
      width: 100%;
      box-sizing: border-box;
      min-height: 44px;
      margin-top: 4px;
      padding: 8px 10px;
      font: inherit;
      font-size: 16px;
      color: var(--primary-text-color);
      background: var(--input-fill-color, var(--secondary-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 8px;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 32px;
      margin-bottom: 8px;
      color: var(--primary-text-color);
    }
    .check input {
      width: 20px;
      height: 20px;
      margin: 0;
      accent-color: var(--primary-color);
    }
    .hint {
      display: block;
      margin-top: 4px;
      font-size: 13px;
      color: var(--secondary-text-color);
    }
  `}};function W(i,e,t){let n=window.customCards??=[];n.some(s=>s.type===i)||n.push({type:i,get name(){return h(e)},get description(){return h(t)},preview:!0,documentationURL:"https://github.com/viktr68/ha-swizzle#dashboard-cards"})}function $(i,e){customElements.get(i)||customElements.define(i,e)}var U={half:75,height:245},Zi={rocks:{bowl:[[40,85],[36,0]],level:52},double_rocks:{bowl:[[46,98],[41,0]],level:62},highball:{bowl:[[34,142],[31,0]],level:116},collins:{bowl:[[30,165],[29,0]],level:138},coupe:{bowl:[[49,142],[47,124],[34,106],[15,98],[3,94]],round:!0,foot:36,level:128},nick_nora:{bowl:[[31,150],[34,128],[31,106],[17,90],[3,84]],round:!0,foot:33,level:132},cocktail:{bowl:[[56,165],[3,106]],foot:38,level:152},shot:{bowl:[[24,62],[18,0]],level:48},julep_cup:{bowl:[[42,105],[33,0]],level:92,bands:[99,6]},copper_mug:{bowl:[[41,98],[44,60],[42,12],[36,0]],round:!0,handle:[82,22,28],level:84},hurricane:{bowl:[[38,205],[32,172],[27,140],[35,96],[30,52],[9,30],[5,20]],round:!0,foot:34,level:176},tiki_mug:{bowl:[[36,160],[38,120],[35,80],[38,40],[35,0]],round:!0,level:145,bands:[122,82,40]},punch_cup:{bowl:[[42,68],[42,40],[32,12],[22,0]],round:!0,handle:[56,20,22],level:52},heatproof:{bowl:[[38,150],[38,100],[32,62],[14,42],[6,34]],round:!0,foot:33,handle:[126,66,26],level:128},coffee_mug:{bowl:[[41,96],[40,0]],handle:[80,20,28],level:80},snifter:{bowl:[[29,135],[41,104],[50,70],[38,40],[14,26],[4,22]],round:!0,foot:34,level:66},whisky_nosing:{bowl:[[22,118],[24,92],[33,56],[28,32],[12,20],[9,14]],round:!0,foot:24,level:50},pint:{bowl:[[44,150],[31,0]],level:134},pilsner:{bowl:[[36,215],[31,150],[24,80],[14,26],[10,14]],round:!0,foot:32,level:188},lager:{bowl:[[35,170],[31,60],[29,0]],round:!0,level:150},mug:{bowl:[[44,145],[46,0]],handle:[120,30,28],level:122,bands:[16]},wheat_beer:{bowl:[[38,238],[41,200],[35,130],[27,62],[29,20],[33,0]],round:!0,level:206},tulip:{bowl:[[41,175],[35,152],[44,110],[36,74],[13,56],[4,50]],round:!0,foot:36,level:142},goblet:{bowl:[[50,175],[54,140],[46,100],[22,76],[6,68]],round:!0,foot:39,level:156},stange:{bowl:[[25,172],[24,0]],level:152},ipa:{bowl:[[31,192],[41,150],[36,108],[24,78],[26,60],[23,44],[25,26],[28,0]],round:!0,level:158,bands:[60,26]},all_purpose:{bowl:[[33,212],[42,168],[39,132],[20,106],[3,98]],round:!0,foot:36,level:146},large_red:{bowl:[[35,238],[47,180],[45,140],[24,110],[3,100]],round:!0,foot:40,level:150},wide_red:{bowl:[[36,228],[50,186],[57,152],[38,114],[3,98]],round:!0,foot:41,level:142},small_white:{bowl:[[29,200],[36,160],[32,126],[16,106],[3,98]],round:!0,foot:33,level:142},wide_white:{bowl:[[41,202],[49,164],[45,130],[24,106],[3,98]],round:!0,foot:38,level:142},flute:{bowl:[[25,232],[28,180],[23,128],[10,100],[3,92]],round:!0,foot:32,level:208},sparkling_tulip:{bowl:[[24,238],[35,190],[30,140],[12,106],[3,96]],round:!0,foot:34,level:194},dessert_wine:{bowl:[[25,165],[32,134],[28,106],[13,90],[3,84]],round:!0,foot:30,level:122},port:{bowl:[[22,155],[30,122],[27,98],[13,82],[3,76]],round:!0,foot:29,level:112},sherry:{bowl:[[18,162],[26,118],[23,94],[11,78],[3,72]],round:!0,foot:27,level:114}},he=i=>Math.round(i*10)/10,Ji=10;function Xn({bowl:i,round:e}){if(!e)return[...i];let t=i.slice(1).map(([o,a],l)=>Math.hypot(o-i[l][0],a-i[l][1])),n=t.map((o,a)=>[0,1].map(l=>(i[a+1][l]-i[a][l])/o)),s=i.map((o,a)=>{let[l,c]=[n[a-1],n[a]];return!l||!c?l??c:[0,1].map(u=>(l[u]*t[a]+c[u]*t[a-1])/(t[a-1]+t[a]))}),r=[i[0]];return t.forEach((o,a)=>{for(let l=1;l<=Ji;l++){let c=l/Ji,u=d=>(2*c**3-3*c**2+1)*i[a][d]+(c**3-2*c**2+c)*o*s[a][d]+(3*c**2-2*c**3)*i[a+1][d]+(c**3-c**2)*o*s[a+1][d];r.push([Math.max(0,u(0)),u(1)])}}),r}function Ze(i,e){let t=i.findIndex(([,a])=>a<=e);if(t<=0)return i;let[[n,s],[r,o]]=[i[t-1],i[t]];return[[n+(r-n)*(s-e)/(s-o||1),e],...i.slice(t)]}var Xi=i=>[...i,...i.slice().reverse().map(([e,t])=>[-e,t])].map(([e,t],n)=>`${n?"L":"M"}${he(e)} ${he(U.height-t)}`).join("");function Qi(i){let e=Xn(i),t=o=>he(U.height-o),[n]=e[0],s=e[e.length-1],r=`${Xi(e)}M${-n} ${t(e[0][1])}H${n}`;if(i.foot&&(r+=`M0 ${t(s[1])}V${t(5)}M${-i.foot} ${t(1)}Q0 ${t(8)} ${i.foot} ${t(1)}Z`),i.handle){let[o,a,l]=i.handle,c=u=>he(Ze(e,u)[0][0]);r+=`M${c(o)} ${t(o)}C${c(o)+l*1.3} ${t(o)} ${c(a)+l*1.3} ${t(a)} ${c(a)} ${t(a)}`}for(let o of i.bands??[]){let a=he(Ze(e,o)[0][0]);r+=`M${-a} ${t(o)}H${a}`}return{drink:`${Xi(Ze(e,i.level))}Z`,glass:r}}function Ce(i,e){let t=Zi[i??""];if(!t)return m;let{drink:n,glass:s}=Qi(t);return g`<svg class="glass" aria-hidden="true" height=${e} width=${e*U.half*2/U.height} viewBox=${`${-U.half} -3 ${U.half*2} ${U.height+6}`}>
    ${Mi`<path d=${n} fill="var(--primary-color)" fill-opacity="0.35" />
    <path d=${s} fill="none" stroke="currentColor" stroke-width=${e<80?4:2.5} stroke-linejoin="round" stroke-linecap="round" />`}
  </svg>`}var Zn="/api/swizzle/photos",Qn=24*3600,es=12*3600*1e3,Qe=new Map;function ts(i,e,t){let n=`${Zn}/${e}${t?"/thumb":""}`,s=Qe.get(n);if(s&&Date.now()-s.at<es)return s.url;let r=i.callWS({type:"auth/sign_path",path:n,expires:Qn}).then(o=>o.path);return r.catch(()=>Qe.delete(n)),Qe.set(n,{at:Date.now(),url:r}),r}var et=class extends E{constructor(){super(...arguments);this.photoId="";this.small=!0;this._src="";this._of=""}static{this.properties={hass:{attribute:!1},photoId:{attribute:!1},small:{attribute:!1},_src:{state:!0}}}willUpdate(){let t=`${this.photoId}/${this.small}`;t!==this._of&&(this._of=t,this._src="",ts(this.hass,this.photoId,this.small).then(n=>{t===this._of&&(this._src=n)},()=>{}))}render(){return this._src?g`<img src=${this._src} alt="" />`:m}static{this.styles=x`
    :host {
      display: block;
      overflow: hidden;
      border-radius: 8px;
      background: var(--secondary-background-color);
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: var(--swizzle-photo-fit, cover);
    }
  `}};$("swizzle-photo",et);function tt(i,e,t,n){return g`<span class="pic">${e?g`<swizzle-photo .hass=${i} .photoId=${e}></swizzle-photo>`:Ce(t,n)}</span>`}var it=class extends T{static{this.getConfigElement=()=>document.createElement("swizzle-tonight-card-editor")}static{this.getStubConfig=()=>({})}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:4,rows:"auto"}}heading(e,t){let n=this.at(e,t);return{title:n?`${h("nav.tonight")} \xB7 ${n}`:h("nav.tonight"),path:S("tonight")}}body(e,t){let{book:n,ready:s}=e,r=n.drinks.filter(u=>!u.hidden&&["ready","swap"].includes(s.drink(u,t).match.state)),{shown:o,more:a}=Q(r,this._config.rows),l=this._config.view==="tiles",c=Z(this._config.show_served)?s.served(t).map(({group:u,items:d})=>({group:u,items:d.filter(f=>!f.fetch)})).filter(u=>u.items.length):[];return g`
      ${o.length?g`<div class=${l?"tiles":"rows"}>${o.map(u=>this.drink(e,u,t,l))}</div>`:g`<p class="muted">${h("card.nothingReady")}</p>`}
      ${this.more(a,S("tonight"))}
      ${c.map(({group:u,items:d})=>g`<h3>${h(`served.${u}`)}</h3>
        <p>${d.map((f,y)=>g`${y?", ":""}${f.name}`)}</p>`)}
    `}drink({book:e,catalog:t,ready:n},s,r,o){let{version:a,bars:l,match:c}=n.drink(s,r),u=S("drinks","drink",s.id),d=r===_&&n.used.length>1?R(l.map(y=>y.name)):"",f=a.lines.map(y=>t.inline(y.ingredient_id)).join(", ");return g`<a class=${o?"tile":"row"} href=${u} @click=${y=>C(y,u)}>
      ${tt(this.hass,e.cover(s,a),a.glass,o?84:48)}
      <span class="what">
        <span>${s.name}</span>
        <span class="muted">${f.charAt(0).toLocaleUpperCase(k())+f.slice(1)}</span>
        ${c.swaps.length?g`<span class="muted">${h("swap.with",{list:n.swaps(c.swaps)})}</span>`:m}
        ${d?g`<span class="muted">${d}</span>`:m}
      </span>
    </a>`}static{this.styles=[T.styles,x`
      .tiles {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(132px, 1fr));
        gap: 12px;
      }
      .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 12px 8px;
        text-align: center;
        color: inherit;
        text-decoration: none;
        border: 1px solid var(--divider-color);
        border-radius: 12px;
      }
      .tile .what {
        width: 100%;
      }
      .tile .pic {
        width: 100%;
        text-align: center;
      }
      .tile swizzle-photo {
        aspect-ratio: 4 / 3;
      }
      .row .pic {
        min-width: 48px;
        text-align: center;
      }
      .row swizzle-photo {
        width: 48px;
        height: 48px;
      }
    `]}},nt=class extends L{fields(){return g`
      ${this.select("view","card.view",[["",h("card.viewList")],["tiles",h("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_served","card.showServed")}
    `}};$("swizzle-tonight-card",it);$("swizzle-tonight-card-editor",nt);W("swizzle-tonight-card","card.tonightName","card.tonightAbout");var is={past:"card.nothingPast",out:"card.nothingOut",low:"card.nothingLow"},st=class extends T{static{this.getConfigElement=()=>document.createElement("swizzle-bar-card-editor")}static{this.getStubConfig=()=>({})}heading(e,t){return{title:this.at(e,t)||h("nav.bar"),path:S("bar")}}body(e,t){let n=Ii.filter(r=>Z(this._config[`show_${r}`])),s=n.map(r=>({status:r,items:Bi(e.data,t,r)})).filter(r=>r.items.length);return s.length?g`${s.map(({status:r,items:o})=>this.section(e,t,r,o))}`:g`<p class="muted">${h(n.length===1?is[n[0]]:n.length===2&&!n.includes("past")?"card.nothingWrong":"card.nothingAtAll")}</p>`}section({data:e,catalog:t},n,s,r){let o=n===_&&z(e).length>1,a=r.map(u=>({item:u,name:P(u,t)})).sort((u,d)=>u.name.localeCompare(d.name,k())),{shown:l,more:c}=Q(a,this._config.rows);return g`<h3>${h(s==="past"?"fresh.pastTitle":`bar.${s}`)} · ${r.length}</h3>
      <div class="rows">
        ${l.map(({item:u,name:d})=>{let f=S("bar","item",u.id),y=o?e.bars.find(O=>O.id===u.bar_id)?.name??h("common.shared"):"",A=[u.label?t.name(u.ingredient_id):"",s==="past"?le(u,e.fresh[u.id],t):"",y].filter(Boolean).join(" \xB7 ");return g`<a class="row" href=${f} @click=${O=>C(O,f)}>
            <span class="what"><span>${d}</span>${A?g`<span class="muted">${A}</span>`:m}</span>
          </a>`})}
      </div>
      ${this.more(c,S(s==="out"?"shopping":"bar"))}`}},rt=class extends L{fields(){return g`${this.check("show_past","card.showPast")} ${this.check("show_out","card.showOut")} ${this.check("show_low","card.showLow")} ${this.rows("rows")}`}};$("swizzle-bar-card",st);$("swizzle-bar-card-editor",rt);W("swizzle-bar-card","card.barName","card.barAbout");function en(i,{item:e,drinks:t},n,s){let{data:r,catalog:o}=i,a=S("bar","item",e.id),l=P(e,o),c=n===_&&z(r).length>1?r.bars.find(d=>d.id===e.bar_id)?.name??h("common.shared"):"",u=[e.label?o.name(e.ingredient_id):"",le(e,r.fresh[e.id],o),c].filter(Boolean).join(" \xB7 ");return g`<div class="use">
    <span class="what">
      <a class="thing" href=${a} @click=${d=>C(d,a)}><span>${l}</span><span class="muted">${u}</span></a>
      ${t.length?g`<span class="for">${h("fresh.for")} ${t.map((d,f)=>g`${f?", ":""}${ns(i,d)}`)}</span>`:m}
    </span>
    ${s?g`<button class="icon" title=${h("fresh.dismiss")} aria-label=${`${h("fresh.dismiss")}: ${l}`} @click=${()=>s(e)}><ha-icon icon="mdi:close"></ha-icon></button>`:m}
  </div>`}function ns({book:i,ready:e},{version:t,match:n}){let s=S("drinks","drink",t.drink_id),r=[n.fetch.length?h("fresh.fetch"):"",n.swaps.length?e.swaps(n.swaps):""].filter(Boolean).join(", ");return g`<a href=${s} @click=${o=>C(o,s)}>${i.drink(t.drink_id).name}</a>${r?g` <span class="muted">(${r})</span>`:m}`}var tn=x`
  .use {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .use .what {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .use .thing {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 44px;
    color: inherit;
    text-decoration: none;
  }
  .use .muted {
    font-size: 13px;
  }
  .use .for {
    font-size: 14px;
    line-height: 28px;
  }
  .use .for a {
    color: var(--primary-color);
  }
  .use .icon {
    flex: none;
    width: 44px;
    min-height: 44px;
    padding: 0;
    border-radius: 50%;
  }
`;var ot=class extends T{static{this.getConfigElement=()=>document.createElement("swizzle-first-card-editor")}static{this.getStubConfig=()=>({})}heading(e,t){let n=this.at(e,t);return{title:n?`${h("fresh.title")} \xB7 ${n}`:h("fresh.title"),path:S("tonight")}}body(e,t){let{shown:n,more:s}=Q(e.ready.first(t),this._config.rows);return n.length?g`<div class="rows">${n.map(r=>en(e,r,t))}</div>
      ${this.more(s,S("tonight"))}`:g`<p class="muted">${h("fresh.none")}</p>`}static{this.styles=[T.styles,tn,x`
      .rows {
        row-gap: 4px;
      }
      .use {
        align-items: flex-start;
      }
    `]}},at=class extends L{fields(){return this.rows("rows")}};$("swizzle-first-card",ot);$("swizzle-first-card-editor",at);W("swizzle-first-card","card.firstName","card.firstAbout");var ss={ready:"mdi:check-circle",swap:"mdi:swap-horizontal-circle",fetch:"mdi:walk",short:"mdi:cart-outline"};function nn({ready:i},e,t){return g`<span class="state ${e.match.state}"><ha-icon icon=${ss[e.match.state]}></ha-icon><span>${i.text(e,t)}</span></span>`}function sn({ready:i},{match:e}){let t=i.past(e.past);return t?g`<span class="state past"><ha-icon icon="mdi:clock-alert-outline"></ha-icon><span>${t}</span></span>`:m}var rn=x`
  .state {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    font-size: 14px;
    line-height: 20px;
  }
  .state ha-icon {
    flex: none;
    --mdc-icon-size: 18px;
    height: 20px;
    display: inline-flex;
    align-items: center;
    color: var(--secondary-text-color);
  }
  .state.past ha-icon {
    color: var(--warning-color, #b45309);
  }
  .state.ready ha-icon,
  .state.swap ha-icon {
    color: var(--success-color, #2e7d32);
  }
  .state.want ha-icon {
    color: var(--primary-color);
  }
`,ql=x`
  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 0 12px;
  }
  .choices.more {
    margin: 8px 0 4px;
  }
  .list {
    padding: 0;
    overflow: hidden;
  }
  .list summary {
    padding: 0 16px;
    line-height: 48px;
    cursor: pointer;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px 8px 12px;
    min-height: 56px;
    box-sizing: border-box;
    color: inherit;
    text-decoration: none;
  }
  .row + .row,
  summary + .row {
    border-top: 1px solid var(--divider-color);
  }
  .row:focus-visible {
    outline-offset: -2px;
  }
  .pic {
    flex: none;
    min-width: 48px;
    text-align: center;
    line-height: 0;
    color: var(--secondary-text-color);
  }
  .pic swizzle-photo {
    width: 48px;
    height: 56px;
  }
  .row .what {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow-wrap: anywhere;
  }
  .row .what .muted {
    font-size: 13px;
  }
`;function lt(i,e,t,n=1,s){return i.map((r,o)=>{let a=s?.found[o],l=ke(r,t,n),c=[r.how?h(`how.${r.how}`):"",e.bottle(r),r.note,r.optional?h("recipe.optional"):""].filter(Boolean);return g`<li>
      <span class="amount">${de(l)}</span>
      <span class="what">${Se(r,e.catalog,l.amount)}${c.length?g` <span class="about">${c.join(" \xB7 ")}</span>`:m}
        ${a&&a.how!=="there"?g`<span class="atbar ${a.how}">${s.ready.line(a,r.ingredient_id)}</span>`:m}
        ${a?.past?g`<span class="atbar">${s.ready.past(a.past)}</span>`:m}</span>
    </li>`})}function on(i,e,t){let n=e.standIn(i.glass);return g`<div class="glassblock">
    ${Ce(i.glass,t)}
    <span>${e.glassName(i.glass,i.glass_text)}</span>
    ${n?g`<span class="about">${h("recipe.standIn",{glass:e.glassName(n)})}</span>`:m}
  </div>`}var nd=x`
  :host {
    display: block;
    color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, sans-serif));
  }
  .card {
    background: var(--ha-card-background, var(--card-background-color));
    border-radius: var(--ha-card-border-radius, 12px);
    border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color));
    box-shadow: var(--ha-card-box-shadow, none);
    padding: 16px;
    margin-bottom: 12px;
  }
  h2 {
    font-size: 20px;
    font-weight: 500;
    margin: 0 0 4px;
  }
  .muted {
    color: var(--secondary-text-color);
    font-size: 14px;
  }
  .error-box {
    background: rgba(219, 68, 55, 0.12);
    color: var(--error-color, #db4437);
    border-radius: 8px;
    padding: 10px 12px;
    margin: 8px 0;
  }
  button,
  .button {
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    box-sizing: border-box;
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid var(--divider-color);
    border-radius: 20px;
    background: none;
    color: var(--primary-color);
    text-decoration: none;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  button.primary,
  .button.primary {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: var(--text-primary-color);
  }
  button.danger {
    color: var(--error-color, #db4437);
  }
  button:focus-visible,
  a:focus-visible,
  summary:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .choices button {
    min-height: 36px;
    color: var(--primary-text-color);
  }
  .choices button[aria-pressed="true"] {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: var(--text-primary-color);
  }
  label,
  .field {
    display: block;
    font-size: 14px;
    color: var(--secondary-text-color);
    margin: 0 0 14px;
  }
  input:not([type="checkbox"]),
  select,
  textarea {
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-height: 44px;
    margin-top: 4px;
    padding: 8px 12px;
    font: inherit;
    font-size: 16px; /* smaller, and iPhones zoom in on a tap */
    color: var(--primary-text-color);
    background: var(--input-fill-color, var(--secondary-background-color));
    border: 1px solid var(--divider-color);
    border-radius: 8px;
  }
  input:focus,
  select:focus,
  textarea:focus {
    outline: 2px solid var(--primary-color);
    outline-offset: -1px;
  }
  .check {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--primary-text-color);
  }
  .check input {
    width: 20px;
    height: 20px;
    margin: 0;
    accent-color: var(--primary-color);
  }
  .hint {
    display: block;
    font-size: 13px;
    color: var(--secondary-text-color);
  }
  .keeps {
    margin: 0 0 14px;
  }
  .keeps summary {
    min-height: 32px;
    line-height: 32px;
    font-size: 14px;
    color: var(--secondary-text-color);
    cursor: pointer;
  }
  .keeps .pair {
    margin-top: 4px;
  }
  .keeps .hint {
    margin: 0;
  }
  [hidden] {
    display: none !important;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
    column-gap: 12px;
  }
`,an=x`
  h2,
  h3 {
    overflow-wrap: anywhere;
  }
  h3 {
    font-size: 17px;
    font-weight: 500;
    margin: 0 0 4px;
  }
  h4 {
    font-size: 14px;
    font-weight: 500;
    color: var(--secondary-text-color);
    margin: 12px 0 0;
  }
  .about {
    font-size: 14px;
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  .lines {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
  }
  .lines li {
    display: flex;
    gap: 12px;
    padding: 4px 0;
  }
  .lines .amount {
    flex: 0 0 84px;
    font-weight: 500;
  }
  .lines .what {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .lines .atbar {
    display: block;
    font-size: 14px;
    color: var(--secondary-text-color);
  }
  .lines .atbar.missing,
  .lines .atbar.not_enough {
    color: var(--error-color, #db4437);
  }
  .steps {
    margin: 0;
    padding-inline-start: 24px;
  }
  .steps li {
    padding: 3px 0;
  }
  .glassblock {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    max-width: 120px;
    text-align: center;
    font-size: 15px;
  }
`;var dt=class extends T{static{this.getConfigElement=()=>document.createElement("swizzle-drink-card-editor")}static{this.getStubConfig=()=>({drink:"negroni"})}getCardSize(){return 5}getGridOptions(){return{columns:12,min_columns:6,rows:"auto"}}drink(e){return this._config.drink?e.book.drink(this._config.drink):void 0}heading(e){let t=this.drink(e);return{title:t?.name??h("card.drinkName"),path:t?S("drinks","drink",t.id):S("drinks")}}body(e,t){let{book:n,data:s,ready:r}=e,o=this.drink(e);if(!o)return g`<p class="muted">${h(this._config.drink?"card.drinkGone":"card.drinkPick")}</p>`;let a=o.versions.find(y=>y.id===this._config.version)??o.house,l=r.version(a.id,t),c=s.settings.units,u=S("drinks","make",a.id),d=Vi(a,n),f=n.photo(a);return g`
      ${f?g`<swizzle-photo .hass=${this.hass} .photoId=${f} .small=${!1}></swizzle-photo>`:m}
      <div class="top">
        <div class="about-it">
          ${o.versions.length>1?g`<div class="muted">${a.name}</div>`:m}
          ${d?g`<div class="muted">${d}</div>`:m}
          ${nn(e,l,t)}
          ${sn(e,l)}
        </div>
        ${on(a,n,84)}
      </div>
      ${Z(this._config.show_ingredients)?g`<ul class="lines">${lt(a.lines,n,c)}</ul>
            ${a.garnish.length?g`<h3>${h("recipe.garnish")}</h3><ul class="lines">${lt(a.garnish,n,c)}</ul>`:m}`:m}
      ${this._config.show_steps?g`<h3>${h("recipe.steps")}</h3><ol class="steps">${Yi(a,n,c).map(y=>g`<li>${y}</li>`)}</ol>`:m}
      <a class="make" href=${u} @click=${y=>C(y,u)}>${h("drinks.make")}</a>
    `}static{this.styles=[an,rn,T.styles,x`
      swizzle-photo {
        height: 200px;
        margin-bottom: 12px;
      }
      .top {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 8px 12px;
      }
      .about-it {
        flex: 1 1 130px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .lines .amount {
        flex-basis: 64px;
      }
      .make {
        display: inline-flex;
        align-items: center;
        min-height: 40px;
        margin-top: 12px;
        padding: 0 18px;
        border-radius: 20px;
        font-size: 14px;
        font-weight: 500;
        text-decoration: none;
        background: var(--primary-color);
        color: var(--text-primary-color);
      }
    `]}},ht=class extends L{fields({book:e}){let t=e.drinks.filter(s=>!s.hidden||s.id===this._config.drink).sort(B),n=e.drink(this._config.drink??"")?.versions??[];return g`
      ${this.select("drink","card.drink",[["",h("card.drinkNone")],...t.map(s=>[s.id,s.name])])}
      ${n.length>1?this.select("version","card.version",[["",h("card.versionHouse")],...n.map(s=>[s.id,s.name])]):m}
      ${this.check("show_ingredients","card.showIngredients")}
      ${this.check("show_steps","card.showSteps",!1)}
    `}change(e,t){if(e==="drink"&&this._config.version){let{version:n,...s}=this._config;this._config=s}super.change(e,t)}};$("swizzle-drink-card",dt);$("swizzle-drink-card-editor",ht);W("swizzle-drink-card","card.drinkName","card.drinkAbout");var ln=document.documentElement,dn=()=>{Me(ln.lang)};new MutationObserver(dn).observe(ln,{attributeFilter:["lang"]});dn();
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
