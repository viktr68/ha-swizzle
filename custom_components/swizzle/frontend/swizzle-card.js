var p={"panel-de":"3a54cf1db65f","panel-en-GB":"814cc4cba2a5","panel-es":"9a3079386b99","panel-fr":"6c848e74b410","panel-it":"13644f4120e0","panel-nl":"1fefdc2d55bd","panel-sv":"81e01e34a607"};await Promise.race([customElements.whenDefined("home-assistant"),new Promise(n=>setTimeout(n,1e4))]);var St={not_loaded:"Swizzle is not loaded",read_only:"An admin has made you read-only, so you can't change this",not_found:"That no longer exists. Someone may have removed it",name_missing:"Give it a name first",kind_missing:"Choose what kind of ingredient it is",last_bar:"At least one bar has to stay in use",bar_has_items:"Move, share or delete what is in this bar first",ingredient_in_use:"Something still uses this ingredient",under_itself:"An ingredient can't be placed under itself",no_spares:"There are no spares left",same_bar:"It is already there",bad_quantity:"There aren't that many to move",amount_missing:"Say how much of each ingredient",lines_missing:"A recipe needs at least one ingredient",glass_missing:"Choose a glass, or describe it in a few words",riff_of_itself:"A drink can't be a riff on itself",last_version:"This is the drink's only version. Delete the drink instead",want_missing:"Pick a drink, or write what you want to try",not_yours:"You can only change what you logged yourself",in_the_future:"That is in the future. Check the date and time",not_measured:"Only what is poured can be measured: spirits, liqueurs, wine, beer, syrups, juice and mixers",counted:"This is counted in whole ones. Clear the count first to keep track of how much is left in one",size_missing:"Say how big the bottle is first",more_than_full:"That is more than the bottle holds",empty_unknown:"Swizzle doesn't know what the empty bottle weighs yet. Weigh one when it is new, or when it is empty",weight_too_low:"That is less than the empty bottle weighs. Is it the right bottle, and is the scale set to zero?",weight_too_high:"That is more than the bottle weighs when it is full. Is it the right bottle and size?",looks_empty:"That is what the empty bottle weighs. Is it out?",weight_not_full:"A full bottle of this size weighs more than that",weight_too_heavy:"No bottle of this size is that heavy. Check the weight and the size",weights_disagree:"The full and the empty weight don't fit together for a bottle of this size. Check them both",no_scale:"Pick a scale in Settings first",scale_silent:"The scale isn't answering. Check it in Home Assistant",scale_nothing:"The scale shows nothing. Put the bottle on it and try again",photo_unreadable:"That isn't a photo Swizzle can read. Use a JPEG, PNG or WebP",photo_too_big:"That photo is too big",photos_enough:"There is no room for more photos here",no_list:"Pick a shopping list in Settings first",list_gone:"The shopping list picked in Settings no longer exists in Home Assistant. Pick another one",list_silent:"The shopping list isn't answering. Check it in Home Assistant",list_locked:"Nothing can be added to the list picked in Settings. Pick another one",list_failed:"Home Assistant couldn't add to the shopping list. Try again",drink_unknown:"There is no drink called {name}",version_unknown:"Say which version of {drink}: {list}",item_unknown:"There is nothing called {name}",bar_unknown:"There is no bar called {name}",bar_away:"{bar} is put away",which_drink:"{name} could be {list}. Say which",which_bar:"Say which bar: {list}",which_item:"{name} could be {list}. Say which",several_alike:"There are several called {name} there. Use the id of the right one",admins_only:"Only an admin can do this",swap_itself:"An ingredient can't stand in for itself",import_not_ours:"This isn't a file from Swizzle",import_damaged:"This file is damaged or was changed by hand, so nothing was imported",import_newer:"This file comes from a newer version of Swizzle. Update Swizzle here first",import_too_big:"This file is too big",import_unknown_ingredient:"This file uses an ingredient that this version of Swizzle doesn't have: {name}. Update Swizzle and try again",import_loop:"With this file, {name} would be placed under itself. Nothing was imported",import_gone:"It was too long ago that this file was chosen. Choose it again",evening_on:"An evening is already on at this bar. End that one first",evening_overlaps:"Another evening was on at this bar then",evening_backwards:"An evening can't end before it starts",guest_hours:"A guest page lasts 3, 6, 12 or 24 hours",guest_remote_off:"A guest page can use the remote address only once an admin has allowed it in Settings",guest_no_remote:"Home Assistant has no remote address",guest_not_running:"No guest page is running",guest_no_screen:"No screen is showing that code. Codes last 10 minutes; type the one on the screen now",guest_options:"Choose which bar the guest page is for"},$t={whiskey:"Whiskey",bourbon:"Bourbon",rye_whiskey:"Rye whiskey",tennessee_whiskey:"Tennessee whiskey",irish_whiskey:"Irish whiskey",canadian_whisky:"Canadian whisky",japanese_whisky:"Japanese whisky",scotch:"Scotch",blended_scotch:"Blended Scotch",single_malt_scotch:"Single malt Scotch",islay_scotch:"Smoky Islay Scotch",gin:"Gin",london_dry_gin:"London dry gin",plymouth_gin:"Plymouth gin",old_tom_gin:"Old Tom gin",navy_strength_gin:"Navy strength gin",genever:"Genever",vodka:"Vodka",citrus_vodka:"Citrus vodka",vanilla_vodka:"Vanilla vodka",rum:"Rum",white_rum:"White rum",aged_rum:"Aged rum",dark_rum:"Dark rum",jamaican_rum:"Jamaican rum",overproof_rum:"Overproof rum",spiced_rum:"Spiced rum",rhum_agricole:"Rhum agricole",cachaca:"Cacha\xE7a",agave_spirit:"Agave spirit",tequila:"Tequila",blanco_tequila:"Blanco tequila",reposado_tequila:"Reposado tequila",anejo_tequila:"A\xF1ejo tequila",mezcal:"Mezcal",brandy:"Brandy",cognac:"Cognac",armagnac:"Armagnac",pisco:"Pisco",grappa:"Grappa",apple_brandy:"Apple brandy",calvados:"Calvados",fruit_brandy:"Fruit brandy (eau de vie)",kirsch:"Kirsch",aquavit:"Aquavit",absinthe:"Absinthe",pastis:"Pastis",shochu:"Shochu",orange_liqueur:"Orange liqueur",triple_sec:"Triple sec",dry_curacao:"Dry cura\xE7ao",blue_curacao:"Blue cura\xE7ao",cognac_orange_liqueur:"Cognac orange liqueur",bitter_aperitif:"Bitter aperitif",campari:"Campari",aperol:"Aperol",amaro:"Amaro",fernet:"Fernet",cynar:"Cynar",herbal_liqueur:"Herbal liqueur",green_chartreuse:"Green Chartreuse",yellow_chartreuse:"Yellow Chartreuse",benedictine:"B\xE9n\xE9dictine",galliano:"Galliano",drambuie:"Drambuie",licor_43:"Licor 43",jagermeister:"J\xE4germeister",fruit_liqueur:"Fruit liqueur",cherry_liqueur:"Cherry liqueur",maraschino_liqueur:"Maraschino liqueur",creme_de_cassis:"Cr\xE8me de cassis",creme_de_mure:"Cr\xE8me de m\xFBre",raspberry_liqueur:"Raspberry liqueur",peach_liqueur:"Peach liqueur",apricot_liqueur:"Apricot liqueur",melon_liqueur:"Melon liqueur",banana_liqueur:"Banana liqueur",passion_fruit_liqueur:"Passion fruit liqueur",sloe_gin:"Sloe gin",limoncello:"Limoncello",apple_liqueur:"Sour apple liqueur",pimms:"Pimm's No. 1",elderflower_liqueur:"Elderflower liqueur",creme_de_violette:"Cr\xE8me de violette",creme_de_cacao:"Cr\xE8me de cacao",creme_de_menthe:"Cr\xE8me de menthe",coffee_liqueur:"Coffee liqueur",amaretto:"Amaretto",hazelnut_liqueur:"Hazelnut liqueur",ginger_liqueur:"Ginger liqueur",coconut_liqueur:"Coconut liqueur",allspice_dram:"Allspice dram",falernum:"Falernum",swedish_punsch:"Swedish punsch",sambuca:"Sambuca",cream_liqueur:"Cream liqueur",irish_cream:"Irish cream",advocaat:"Advocaat",vermouth:"Vermouth",sweet_vermouth:"Sweet vermouth",dry_vermouth:"Dry vermouth",bianco_vermouth:"Bianco vermouth",aromatized_wine:"Aperitif wine",lillet_blanc:"Lillet Blanc",cocchi_americano:"Cocchi Americano",sherry:"Sherry",fino_sherry:"Fino sherry",amontillado_sherry:"Amontillado sherry",oloroso_sherry:"Oloroso sherry",px_sherry:"Pedro Xim\xE9nez sherry",port:"Port",ruby_port:"Ruby port",tawny_port:"Tawny port",white_port:"White port",madeira:"Madeira",marsala:"Marsala",red_wine:"Red wine",cabernet_sauvignon:"Cabernet Sauvignon",merlot:"Merlot",syrah:"Syrah / Shiraz",rioja:"Rioja",malbec:"Malbec",sangiovese:"Sangiovese (Chianti)",nebbiolo:"Nebbiolo (Barolo)",pinot_noir:"Pinot Noir",gamay:"Gamay (Beaujolais)",white_wine:"White wine",riesling:"Riesling",sauvignon_blanc:"Sauvignon Blanc",chardonnay:"Chardonnay",pinot_grigio:"Pinot Grigio",rose_wine:"Ros\xE9",sparkling_wine:"Sparkling wine",champagne:"Champagne",cremant:"Cr\xE9mant",cava:"Cava",prosecco:"Prosecco",dessert_wine:"Dessert wine",sake:"Sake",mulled_wine:"Mulled wine",alcohol_free_wine:"Alcohol-free wine",alcohol_free_sparkling_wine:"Alcohol-free sparkling wine",beer:"Beer",lager:"Lager",pilsner:"Pilsner",dark_lager:"Dark lager",marzen:"M\xE4rzen",ale:"Ale",pale_ale:"Pale ale",ipa:"IPA",bitter_ale:"Bitter",brown_ale:"Brown ale",kolsch:"K\xF6lsch",altbier:"Altbier",wheat_beer:"Wheat beer",saison:"Saison",belgian_strong_ale:"Belgian strong ale",dubbel:"Dubbel",tripel:"Tripel",quadrupel:"Quadrupel",barley_wine:"Barley wine",sour_beer:"Sour beer",porter:"Porter",stout:"Stout",imperial_stout:"Imperial stout",alcohol_free_beer:"Alcohol-free beer",cider:"Cider",pear_cider:"Pear cider",aromatic_bitters:"Aromatic bitters",orange_bitters:"Orange bitters",peychauds_bitters:"Peychaud's bitters",chocolate_bitters:"Chocolate bitters",celery_bitters:"Celery bitters",grapefruit_bitters:"Grapefruit bitters",simple_syrup:"Simple syrup",rich_simple_syrup:"Rich simple syrup",demerara_syrup:"Demerara syrup",honey_syrup:"Honey syrup",agave_syrup:"Agave syrup",maple_syrup:"Maple syrup",grenadine:"Grenadine",orgeat:"Orgeat",ginger_syrup:"Ginger syrup",cinnamon_syrup:"Cinnamon syrup",vanilla_syrup:"Vanilla syrup",raspberry_syrup:"Raspberry syrup",passion_fruit_syrup:"Passion fruit syrup",elderflower_cordial:"Elderflower cordial",lime_cordial:"Lime cordial",lemon_juice:"Lemon juice",lime_juice:"Lime juice",orange_juice:"Orange juice",grapefruit_juice:"Grapefruit juice",pineapple_juice:"Pineapple juice",cranberry_juice:"Cranberry juice",tomato_juice:"Tomato juice",apple_juice:"Apple juice",pomegranate_juice:"Pomegranate juice",blackcurrant_juice:"Blackcurrant juice",peach_puree:"Peach pur\xE9e",strawberry_puree:"Strawberry pur\xE9e",passion_fruit_puree:"Passion fruit pur\xE9e",soda_water:"Soda water",tonic_water:"Tonic water",ginger_beer:"Ginger beer",ginger_ale:"Ginger ale",cola:"Cola",lemon_lime_soda:"Lemon-lime soda",grapefruit_soda:"Grapefruit soda",root_beer:"Root beer",energy_drink:"Energy drink",still_water:"Bottled still water",sparkling_water:"Sparkling water",coconut_water:"Coconut water",sour_mix:"Sour mix",coffee:"Coffee",espresso:"Espresso",milk_coffee:"Coffee with milk",tea:"Tea",black_tea:"Black tea",smoked_tea:"Smoked tea",green_tea:"Green tea",mate:"Mate",hot_chocolate:"Hot chocolate",lemon:"Lemons",lime:"Limes",orange:"Oranges",grapefruit:"Grapefruit",mint:"Mint",basil:"Basil",rosemary:"Rosemary",thyme:"Thyme",cucumber:"Cucumber",ginger:"Fresh ginger",celery:"Celery",chili:"Chili",pineapple:"Pineapple",strawberry:"Strawberries",raspberry:"Raspberries",blackberry:"Blackberries",blueberry:"Blueberries",apple:"Apples",peach:"Peaches",banana:"Bananas",passion_fruit:"Passion fruit",watermelon:"Watermelon",egg:"Eggs",egg_white:"Egg white",cream:"Cream",milk:"Milk",butter:"Butter",egg_yolk:"Egg yolk",sugar:"Sugar",sugar_cube:"Sugar cubes",demerara_sugar:"Demerara sugar",salt:"Salt",honey:"Honey",vanilla_sugar:"Vanilla sugar",vanilla_extract:"Vanilla extract",orange_flower_water:"Orange flower water",olive:"Olives",olive_brine:"Olive brine",pickle_brine:"Pickle brine",cocktail_cherry:"Cocktail cherries",cocktail_onion:"Cocktail onions",candied_ginger:"Candied ginger",coconut_cream:"Cream of coconut",coconut_milk:"Coconut milk",hot_sauce:"Hot sauce",worcestershire_sauce:"Worcestershire sauce",black_pepper:"Black pepper",celery_salt:"Celery salt",nutmeg:"Nutmeg",cinnamon_stick:"Cinnamon sticks",clove:"Cloves",star_anise:"Star anise",cardamom:"Cardamom pods",bitter_orange_peel:"Dried bitter orange peel",dried_ginger:"Dried ginger",raisin:"Raisins",almond:"Blanched almonds",cocoa_powder:"Cocoa powder",coffee_beans:"Coffee beans",aquafaba:"Aquafaba",water:"Water",hot_water:"Hot water",ice:"Ice",lemon_sorbet:"Lemon sorbet"},At={one:{lemon:"Lemon",lime:"Lime",orange:"Orange",strawberry:"Strawberry",raspberry:"Raspberry",blackberry:"Blackberry",blueberry:"Blueberry",apple:"Apple",peach:"Peach",banana:"Banana",egg:"Egg",sugar_cube:"Sugar cube",olive:"Olive",cocktail_cherry:"Cocktail cherry",cocktail_onion:"Cocktail onion",cinnamon_stick:"Cinnamon stick",clove:"Clove",coffee_beans:"Coffee bean",celery:"Celery stalk",candied_ginger:"Piece of candied ginger",cardamom:"Cardamom pod",bitter_orange_peel:"Piece of dried bitter orange peel",dried_ginger:"Piece of dried ginger"},capital:["tennessee_whiskey","irish_whiskey","canadian_whisky","japanese_whisky","scotch","london_dry_gin","plymouth_gin","old_tom_gin","campari","aperol","cynar","benedictine","galliano","drambuie","licor_43","jagermeister","pimms","swedish_punsch","irish_cream","lillet_blanc","cocchi_americano","px_sherry","cabernet_sauvignon","merlot","syrah","rioja","malbec","sangiovese","nebbiolo","pinot_noir","gamay","riesling","sauvignon_blanc","chardonnay","pinot_grigio","champagne","jamaican_rum","ipa","marzen","kolsch","belgian_strong_ale","peychauds_bitters","worcestershire_sauce"],drinks:{americano:"Americano",daiquiri:"Daiquiri",dry_martini:"Dry Martini",manhattan:"Manhattan",negroni:"Negroni",boulevardier:"Boulevardier",old_fashioned:"Old Fashioned",sazerac:"Sazerac",whiskey_sour:"Whiskey Sour",sidecar:"Sidecar",margarita:"Margarita",cosmopolitan:"Cosmopolitan",clover_club:"Clover Club",last_word:"Last Word",pisco_sour:"Pisco Sour",penicillin:"Penicillin",bramble:"Bramble",caipirinha:"Caipirinha",mai_tai:"Mai Tai",queens_park_swizzle:"Queen's Park Swizzle",pina_colada:"Pi\xF1a Colada",gin_and_tonic:"Gin and Tonic",tom_collins:"Tom Collins",gin_fizz:"Gin Fizz",mojito:"Mojito",moscow_mule:"Moscow Mule",dark_n_stormy:"Dark 'n' Stormy",cuba_libre:"Cuba Libre",paloma:"Paloma",bloody_mary:"Bloody Mary",mint_julep:"Mint Julep",aperol_spritz:"Aperol Spritz",french_75:"French 75",bellini:"Bellini",espresso_martini:"Espresso Martini",white_russian:"White Russian",irish_coffee:"Irish Coffee",shirley_temple:"Shirley Temple",virgin_mojito:"Virgin Mojito",virgin_mary:"Virgin Mary",alexander:"Alexander",aviation:"Aviation",bees_knees:"Bee's Knees",between_the_sheets:"Between the Sheets",black_russian:"Black Russian",brandy_crusta:"Brandy Crusta",champagne_cocktail:"Champagne Cocktail",chartreuse_swizzle:"Chartreuse Swizzle",corpse_reviver_2:"Corpse Reviver No. 2",fernandito:"Fernandito",french_connection:"French Connection",french_martini:"French Martini",garibaldi:"Garibaldi",gin_basil_smash:"Gin Basil Smash",grasshopper:"Grasshopper",hanky_panky:"Hanky Panky",hemingway_special:"Hemingway Special",horses_neck:"Horse's Neck",jungle_bird:"Jungle Bird",kir:"Kir",lemon_drop:"Lemon Drop",long_island_iced_tea:"Long Island Iced Tea",martinez:"Martinez",mary_pickford:"Mary Pickford",mimosa:"Mimosa",monkey_gland:"Monkey Gland",naked_and_famous:"Naked and Famous",new_york_sour:"New York Sour",old_cuban:"Old Cuban",paper_plane:"Paper Plane",passion_fruit_martini:"Passion Fruit Martini",porto_flip:"Porto Flip",ramos_fizz:"Ramos Gin Fizz",russian_spring_punch:"Russian Spring Punch",rusty_nail:"Rusty Nail",sea_breeze:"Sea Breeze",sex_on_the_beach:"Sex on the Beach",singapore_sling:"Singapore Sling",south_side:"South Side",stinger:"Stinger",suffering_bastard:"Suffering Bastard",tequila_sunrise:"Tequila Sunrise",tipperary:"Tipperary",tommys_margarita:"Tommy's Margarita",vesper:"Vesper",vieux_carre:"Vieux Carr\xE9",white_lady:"White Lady",zombie:"Zombie",amaretto_sour:"Amaretto Sour",b_52:"B-52",dirty_martini:"Dirty Martini",eggnog:"Eggnog",frozen_margarita:"Frozen Margarita",gimlet:"Gimlet",gold_rush:"Gold Rush",hot_toddy:"Hot Toddy",hugo_spritz:"Hugo Spritz",kamikaze:"Kamikaze",kir_royale:"Kir Royale",michelada:"Michelada",negroni_sbagliato:"Negroni Sbagliato",oaxaca_old_fashioned:"Oaxaca Old Fashioned",pimms_cup:"Pimm's Cup",planters_punch:"Planter's Punch",rob_roy:"Rob Roy",sangria:"Sangria",sherry_cobbler:"Sherry Cobbler",strawberry_daiquiri:"Strawberry Daiquiri",whisky_highball:"Whisky Highball",lemon_drop_shot:"Lemon Drop Shot",tequila_salt_lime:"Tequila with Salt and Lime",tequila_slammer:"Tequila Slammer",jagerbomb:"J\xE4gerbomb",baby_guinness:"Baby Guinness",green_tea_shot:"Green Tea Shot",pickleback:"Pickleback",washington_apple:"Washington Apple",mind_eraser:"Mind Eraser",chocolate_cake_shot:"Chocolate Cake Shot",boilermaker:"Boilermaker",hot_shot:"Hot Shot",kopstootje:"Kopstootje",rossini:"Rossini",limoncello_spritz:"Limoncello Spritz",campari_spritz:"Campari Spritz",bicicletta:"Bicicletta",tinto_de_verano:"Tinto de Verano",rebujito:"Rebujito",white_port_and_tonic:"White Port and Tonic",vermouth_and_soda:"Vermouth and Soda",poinsettia:"Poinsettia",sgroppino:"Sgroppino",black_velvet:"Black Velvet",lillet_spritz:"Lillet Spritz",rum_punch:"Rum Punch",mulled_wine:"Mulled Wine",glogg:"Gl\xF6gg",cinderella:"Cinderella",espresso_tonic:"Espresso Tonic",fresh_lime_soda:"Fresh Lime Soda",hot_ginger_and_lemon:"Hot Ginger and Lemon",iced_tea_lemonade:"Iced Tea Lemonade",lemonade:"Lemonade",roy_rogers:"Roy Rogers",virgin_hugo:"Virgin Hugo",virgin_pina_colada:"Virgin Pi\xF1a Colada",virgin_strawberry_daiquiri:"Virgin Strawberry Daiquiri",virgin_bellini:"Virgin Bellini",fruit_punch:"Fruit Punch",virgin_glogg:"Alcohol-free Gl\xF6gg"},versions:{classic:"Classic",fifty_fifty:"Fifty-fifty",perfect:"Perfect (sweet and dry)",rye:"With rye",fresh_lime:"With fresh lime",bucks_fizz:"Buck's Fizz"},sources:{iba:"After the IBA's official recipe",common:"The way it is commonly made"},glasses:{rocks:"Rocks glass",double_rocks:"Double rocks glass",highball:"Highball glass",collins:"Collins glass",coupe:"Coupe",nick_nora:"Nick & Nora glass",cocktail:"Martini glass",shot:"Shot glass",julep_cup:"Julep cup",copper_mug:"Copper mug",hurricane:"Hurricane glass",tiki_mug:"Tiki mug",punch_cup:"Punch cup",heatproof:"Heatproof glass",coffee_mug:"Coffee mug",snifter:"Snifter",whisky_nosing:"Whisky nosing glass",pint:"Pint glass",pilsner:"Pilsner glass",lager:"Straight lager glass",mug:"Beer mug",wheat_beer:"Wheat beer glass",tulip:"Beer tulip",goblet:"Beer goblet",stange:"Small cylinder (stange)",ipa:"IPA glass",all_purpose:"All-purpose wine glass",large_red:"Large red wine glass (Bordeaux)",wide_red:"Wide red wine glass (Burgundy)",small_white:"Small white wine glass",wide_white:"Wide white wine glass",flute:"Flute",sparkling_tulip:"Sparkling wine tulip",dessert_wine:"Dessert wine glass",port:"Port glass",sherry:"Sherry glass (copita)"}};var zt={title:"Who may only look",hint:"Those you tick see everything and can log and rate their own drinks, and change nothing else.",nobody:"There is nobody in this Home Assistant but admins.",admins:"Admins can always change everything: {names}",looking:"You can look at everything and log your own drinks. An admin decides who can change the rest."};var Ct={title:"Add to the bar",to:"Add to",search:"Search, e.g. gin or limes",addOne:"Add {name}",there:"In the bar",thereOut:"Out",added:"{name} added",details:"Details",staple:"assumed to be at home",noMatch:"Nothing by that name.",own:"Add \u201C{name}\u201D as your own",ownName:"Name",ownUnder:"What is it?",ownPick:"Choose\u2026",ownOther:"{kind}: something else",flavoured:"Flavored",flavouredHint:"Like a pepper vodka. A recipe that asks for {name} then isn't met by it, only one that asks for this.",ownHint:"Choose what it is closest to. A recipe asking for gin is then met by your own gin too."};var Tt={title:"How much is left",hint:"If you want to keep track, say how big the bottle is. Drinks you log then lower what is left.",sizeTitle:"Size",sizeHintCounted:"How big each one is, so that drinks you log take the right number.",size:"Size of the bottle, {unit}",sizeEach:"Size of each, {unit}",unknown:"Not set yet",of:"About {left} of {size}",byEye:"By eye",typed:"Or type it, {unit}",stop:"Stop keeping track",now:"As it is now",nowLeft:"{name}: {amount} left",new:"New, unopened",empty:"Empty",weigh:"Weigh it",which:"What you are weighing",emptyKnown:"The empty bottle weighs {weight}.",emptyWorkedOut:"The empty bottle weighs about {weight}, worked out from a full one.",emptyUnknown:"Weigh the bottle once when it is new, or when it is empty. After that, its weight says how much is left.",grams:"{n} g",ounces:"{n} oz",shownGrams:"What the scale shows, g",shownOunces:"What the scale shows, oz (weight)",read:"Read the scale",looksEmpty:"That is what the empty bottle weighs. Is it out?",markOut:"Mark as out",alike:"Weigh it the same way each time: with or without the cap or pourer.",density:"How heavy it is",densityHint:"Used to turn weight into ml. It holds for all {name}.",perMl:"Grams per ml",densityUsual:"Back to the usual"};var Mt={which:"Which bar",all:"Everything",add:"Add",groupBy:"Group by",byKind:"By kind",byPlace:"By place",noPlace:"No place set",have:"Have",low:"Low",out:"Out",statusOf:"How much there is of {name}",spares:{one:"{count} spare",other:"{count} spares"},count:{one:"{count} left",other:"{count} left"},opened:"opened {date}",bestBefore:"best before {date}",sparesLeft:{one:"There is a spare.",other:"There are {count} spares."},openSpare:"Open one",statusSet:"{name}: {status}",emptyTitle:"This bar is empty",emptyText:"Add what you have: bottles, mixers, limes. Tap once for each.",emptyAdd:"Add the first things",awayTitle:"Put away",awayNote:"This bar is put away. What is in it counts nowhere until it is back.",bringBack:"Bring it back",broughtBack:"{name} is back. Check what is still good.",items:{one:"{count} thing",other:"{count} things"},left:"{amount} left"};var Pt={notLoaded:"Swizzle isn't running. Check it under Devices & services.",barAway:"{bar} is put away. What is in it counts nowhere until it is back.",barGone:"The bar this card was for is gone. Pick another one in the card's settings.",gone:"No longer there",more:{one:"and {count} more",other:"and {count} more"},nothingReady:"Nothing can be made right now.",nothingAtAll:"Nothing is out, running low or past its best.",nothingPast:"Nothing is past its best.",nothingWrong:"Nothing is out or running low.",nothingOut:"Nothing has run out.",nothingLow:"Nothing is running low.",tonightName:"Swizzle: Tonight",tonightAbout:"What can be made now, as a list or as a menu for guests",barName:"Swizzle: Bar status",barAbout:"What is out, running low or past its best",firstName:"Swizzle: Use these first",firstAbout:"What is close to past its best, and what to make with it",drinkName:"Swizzle: A drink",drinkAbout:"One recipe, such as the drink of the week",bar:"Bar",title:"Title",titleHint:"Leave empty for the usual one.",rows:"Show at most",rowsHint:"Leave empty to show all.",view:"Show the drinks as",viewList:"A list",viewTiles:"Tiles",showServed:"Show what is served as it is",showPast:"Show what is past its best",showOut:"Show what is out",showLow:"Show what is running low",menuName:"Swizzle: A menu",menuAbout:"One of your menus, with what can be made now",menu:"Menu",menuNone:"Pick a menu",menuPick:"Pick a menu in the card's settings.",menuGone:"This menu is no longer here. Pick another one in the card's settings.",menuEmpty:"Nothing on this menu can be made right now.",drink:"Drink",drinkNone:"Pick a drink",drinkPick:"Pick a drink in the card's settings.",drinkGone:"This drink is no longer here. Pick another one in the card's settings.",version:"Version",versionHouse:"The house version",showIngredients:"Show the ingredients",showSteps:"Show how to make it"};var Et={loading:"Loading\u2026",back:"Back",save:"Save",cancel:"Cancel",undo:"Undo",delete:"Delete",deleteSure:"Delete for good?",keep:"Keep it",none:"None",shared:"Shared by all bars"};var Lt={about:"{what}: {change}",nowOptional:"now optional",notOptional:"no longer optional",noNote:"note removed",anyBottle:"any bottle",from:"Changed from {name}",none:"No difference in the recipe.",compare:"Compare with",nothing:"Nothing"};var Rt={search:"Search a drink or an ingredient",family:"Kind of drink",allFamilies:"All kinds",occasion:"Occasion",allOccasions:"Any occasion",spirit:"Made on",allSpirits:"Any spirit",add:"New drink",noMatch:"No drink matches.",found:{one:"{count} drink",other:"{count} drinks"},versions:{one:"{count} version",other:"{count} versions"},hidden:{one:"{count} hidden drink",other:"{count} hidden drinks"},gone:"This drink is no longer here.",which:"Versions",house:"house version",setHouse:"Set as house version",houseSet:"{name} is now the house version",alsoCalled:"Also called {names}",riffOf:"A riff on",riffs:"Riffs on it",by:"By {name}",make:"Make",tweak:"New version",editVersion:"Edit version",editDrink:"Edit name and kind",deleteVersion:"Delete this version",deleteDrink:"Delete the drink and its versions",versionDeleted:"{name} deleted",hide:"Hide this drink",show:"Show again",isHidden:"{name} is hidden",hiddenNote:"This drink is hidden from the list.",favourite:"Favorite",favourites:"Favorites",unmade:"Not made yet"};var Nt={newDrink:"New drink",editDrink:"Edit {name}",newVersion:"New version of {name}",basedOn:"Starts from {name}. Change what you like; the original stays as it is.",name:"Name",aliases:"Other names, with commas between",families:"Kind of drink",occasions:"Served as",riffOf:"A riff on",versionName:"Name of this version",versionHint:"e.g. Less sweet",firstVersion:"House",addLine:"Add an ingredient",addGarnish:"Add a garnish",amount:"Amount",unit:"Unit",badAmount:"Write a number, like 22.5 or 3/4",swap:"Swap {name}",more:"More about {name}",remove:"Remove {name}",up:"Move up",how:"What to do with it",optional:"Can be left out",note:"Comment, e.g. chilled",bottle:"Which bottle",anyBottle:"Any",pick:"Which ingredient?",glassText:"Which glass, in your own words",source:"Where it comes from",sourceHint:"A book, a bar, a person",changes:"What you have changed",save:"Save the version",saveDrink:"Save the drink",saved:"{name} saved",readOnly:"Only someone who can edit the bar can change recipes.",howMade:"How {name} was made",howMadeHint:"Change what was different this time. The recipe stays as it is."};var Ht={title:"Evenings",none:"Start an evening when guests come: what you make while it is on is kept together, with photos and ratings.",start:"Start an evening",startHint:"What you make at this bar joins it, until you end it.",past:"Add one that has been",add:"Add",edit:"Edit the evening",gone:"This evening is no longer here.",since:"On since {time}",on:"On now",end:"End the evening",endSure:"End it now?",ended:"{name} is over",started:"The evening has started",name:"What to call it",nameHint:"Leave empty, and it is its date",bar:"Bar",menu:"Menu",noMenu:"No menu",from:"Started",to:"Ended",toHint:"Leave empty while it is on.",notes:"Notes",made:"What was made",madeNone:"Nothing yet. What you make shows here by itself.",count:{one:"{count} logged",other:"{count} logged"},rated:"What everybody thought",photos:"Photos",delete:"Delete the evening",deleteHint:"What was made stays in the log.",deleted:"{name} deleted",partOf:"Part of",guestPage:"Guest page"};var Ot={sour:"Sour",stirred_strong:"Stirred and strong",highball:"Highball",fizz:"Fizz",spritz:"Spritz",tiki:"Tiki",flip:"Flip",punch:"Punch",frozen:"Frozen",creamy:"Creamy and coffee",hot:"Hot",shot:"Shot",non_alcoholic:"Alcohol-free"};var It={title:"Backup and files",backupHint:"A copy of everything in Swizzle: bars, bottles, recipes and the log, with the names and ratings of those in the household. Keep it to yourselves.",withPhotos:"With the photos",backup:"Save a backup",import:"Import a file",importHint:"A backup, or a recipe somebody has shared. You see what is in it before anything is written.",importRecipe:"A recipe somebody has shared. You see what is in it before anything is written. A backup can only be put back by an admin.",pick:"Pick a file",reading:"Reading it\u2026",look:"What is in the file",isBackup:"A backup",isRecipe:"A recipe",again:"Something changed here meanwhile. This is what the file would do now.",doImport:"Import",importing:"Importing\u2026",done:"Imported.",nothing:"Everything in it is here already.",onlyDiffers:"There is nothing new in it.",empty:"Your Swizzle is empty, so everything in the file is put back.",new:"This is added",here:{one:"{count} thing is here already, just the same.",other:"{count} things are here already, just the same."},differs:"This is here, but says something else",theirs:"Take the file's",theirsHint:"Unticked, it stays as it is here.",bars:{one:"{count} bar",other:"{count} bars"},items:{one:"{count} thing in the bars",other:"{count} things in the bars"},ingredients:{one:"{count} ingredient of your own",other:"{count} ingredients of your own"},changes:{one:"{count} change to what is built in",other:"{count} changes to what is built in"},drinks:{one:"{count} drink",other:"{count} drinks"},versions:{one:"{count} version",other:"{count} versions"},pours:{one:"{count} entry in the log",other:"{count} entries in the log"},wants:{one:"{count} on the Want to make list",other:"{count} on the Want to make list"},menus:{one:"{count} menu",other:"{count} menus"},evenings:{one:"{count} evening",other:"{count} evenings"},places:"Places: {names}",favourites:{one:"{count} favorite",other:"{count} favorites"},photos:{one:"{count} photo",other:"{count} photos"},missing:{one:"{count} photo isn't in the file and is left out.",other:"{count} photos aren't in the file and are left out."},readOnly:"May only look from now on: {names}",settings:"Settings",set_units:"what recipes are measured in",set_weights:"what is weighed in",set_scale:"the scale",set_shopping_list:"the shopping list",set_shopping_low:"what is offered for the shopping list",set_glass_ml:"how much is in a glass",people:"People who aren't here",peopleHint:"Say who they are here, and their drinks, ratings and favorites follow along.",who:"{name} is",nobody:"Nobody here",newDrink:"{name} is added, with {versions}.",newVersions:"{name} is here already and gets {versions}.",sameName:"You already have another drink called {name}. Both are kept.",newIngredients:"New ingredients: {names}",source:"From: {source}",rating:{one:"Rated {stars} by whoever shared it, once",other:"Rated {stars} on average where it comes from, {count} times"},share:"Share as a file",shareHint:"{version}, as a file another Swizzle can import. Nobody's name is in it, and no photos. Notes and the like only when you tick them.",shareAll:"All versions",shareNotes:"The notes",shareSource:"Where it is from",shareRating:"The rating, without whose it is",shareSave:"Save the file"};var Dt={title:"Use these first",none:"Nothing needs using up right now.",for:"For",fetch:"fetch something",dismiss:"Not now",dismissed:"{name}: left out until the next buying or opening",isDismissed:"It is left out of Use these first.",undismiss:"Show it there again",pastTitle:"Past its best",past:"Past its best: {reason}",close:"Use it soon: {reason}",one:"{name}, {reason}",opened:"opened {ago}",made:"opened or made {ago}",bought:"bought {ago}",bestBefore:"best before {date}",openedToday:"Opened today",madeToday:"Opened or made today",boughtToday:"Bought today",openedNew:"Opened a new one",keeps:"How long it keeps",keepsFor:"{name}, kept cold and closed",usual:"As Swizzle has it: {days}",itKeeps:"it keeps",ownDays:"A number of days",howMany:"How many days",days:{one:"{count} day",other:"{count} days"},hint:"A hint about taste, not food-safety advice. What the label says goes first."};var Bt={mixed:"Mixed drinks and spirits",beer:"Beer",wine:"Wine"};var Ft={loading:"Loading the menu\u2026",ended:"The guest page has ended",endedText:"Ask your host for a new code.",tvTitle:"Show the menu on this screen",tvText:"Type this code in {app} on your phone: Guest page, under Show it on a TV.",unavailable:"Just ran out",stale:"No contact right now, so this may be out of date.",nothing:"Nothing on the menu right now.",help:"Help me choose",scan:"Scan the code to see this on your phone",close:"Close",skip:"Skip any question you like.",surprise:"Surprise me",another:"Another surprise",near:"Nothing fits every answer. These come closest."};var Wt={title:"Guest page",intro:"Tonight's drinks on a TV and on your guests' own phones. They scan the code and see the menu, with help to choose: no app, account or login. They never see amounts, notes, ratings, the log or people.",menu:"What is on it",makeable:"Whatever can be made",drop:"Leave out what can't be made, instead of marking it",bar:"At which bar",leaveOut:"Leave out",water:"Water",hours:"Ends by itself after",hoursN:"{hours} hours",offMenuHint:"To keep something off it, open the drink or the bottle and tick \u201CNot on the guest menu\u201D.",address:"Where the link works",atHome:"Only at home",anywhere:"From anywhere",wifi:"Guests must be on a Wi-Fi that reaches Home Assistant. Many guest networks are set up not to, so try the link on yours first.",anywhereText:"The page can be reached from the internet, without a login, by anyone who has the link, until it ends.",start:"Start the guest page",startAgain:"Start again with a new code",confirmAgain:"Start again? The link your guests have now stops working.",running:"The guest page is on",endsAt:"Ends {time}",scan:"Guests scan the code, or open the link.",copyLink:"Copy link",copied:"Copied",copyFailed:"Couldn't copy; select the link and copy it by hand.",openLarge:"Open the large view",end:"End the guest page",confirmEnd:"End the guest page? The link stops working at once.",tvTitle:"Show it on a TV",tvText:"Open this address in the TV's web browser. It shows a code; type it here.",tvCode:"Code on the TV",letIn:"Show the menu",letInDone:"Done. The TV shows the menu in a few seconds.",settingsHint:"Tonight's menu for guests, on a TV and on their own phones, without a login. You start it when guests come.",open:"Open the guest page",remoteCheck:"Allow the guest page on the remote address",remoteText:"Off, the link only works at home. On, whoever starts a guest page can choose to let its link work from the internet: anyone who has the link then sees the menu without a login, until the page ends. Only an admin can change this.",proxyText:"If you reach Home Assistant through your own proxy or tunnel, make sure it passes on the visitor's address. Otherwise everyone looks as if they were at home, and the link works from the internet even when this is off.",noRemote:"Home Assistant has no remote address set, so there is nothing to use yet."};var Gt={beer:"Beer",wine:"Wine",soft:"Alcohol-free",other:"As it is",strength:"{percent}%",about:"about {percent}%",noAlcohol:"Alcohol-free",alcohol:"With or without alcohol?",with:"With",without:"Without",strong:"How strong?",light:"Light",medium:"In between",full:"Strong",what:"What do you feel like?",kind_sour:"Something sour",kind_fizzy:"Something fizzy",kind_strong:"Stirred and strong",kind_fruity:"Fruity and tropical",kind_creamy:"Something creamy",kind_hot:"Something hot",kind_welcome:"A welcome drink",kind_beer:"A beer",kind_wine:"A glass of wine",kind_soft:"A soft drink",kind_other:"Something neat"};var Ut={none:"Goes in with the rest",muddle:"Muddled",float:"Floated on top",rim:"On the rim of the glass",drop:"Dropped in, in a shot glass",beside:"Served beside the drink"};var jt={none:"No ice in the glass",cubes:"Ice cubes",one_large:"One large ice cube",crushed:"Crushed ice"};var Vt={gone:"This is no longer in the bar.",label:"Name on the label",labelHint:"e.g. Absolut",producer:"Producer",vintage:"Vintage",ingredient:"What it is",status:"How much there is",spares:"Unopened spares",count:"How many",countHint:"Leave empty if you don't count them",place:"Place",bought:"Bought or made",opened:"Opened",bestBefore:"Best before",abv:"Strength, %",serve:"Served as it is",serveHint:"Like a beer, a glass of wine or a cola. It can still go into a drink.",notes:"Notes",saved:"Saved",move:"Move",moveTo:"Move to",moveHow:"How much of it",moveAll:"All of it",moveSpares:{one:"{count} spare",other:"{count} spares"},moveCount:{one:"{count} of them",other:"{count} of them"},moved:"{name} moved to {bar}",nowShared:"{name} is shared by all bars",deleteHint:"If it has only run out, mark it as out instead.",deleted:"{name} deleted",glass:"Glass",glassAuto:"As usual for it: {glass}",glassEvery:"For all {name}, not only this one"};var qt={spirit:"Spirits",liqueur:"Liqueurs",fortified_wine:"Fortified wine",wine:"Wine",beer_cider:"Beer and cider",bitters:"Bitters",syrup:"Syrups",juice:"Juices",mixer:"Mixers",fresh:"Fruit and herbs",dairy_egg:"Dairy and eggs",pantry:"Pantry",other:"Other"};var Kt={title:"More like this",filter:"Something like\u2026",any:"Like any drink",like:"Like {name}",base:"Also on {name}",with:"Also with {names}",tastes:"Tastes: {tastes}",onHand:"What you have at home."};var Yt={emptyTitle:"Nothing in the log yet",emptyText:"Tap Made it when you have made a drink, and it shows here.",what:"What",everything:"Everything",allDrinks:"All drinks",allServed:"Everything served as it is",who:"Made by",anyone:"Anyone",rating:"Rating",anyRating:"Any rating",stars:"{n} stars",andUp:"{n} stars and up",unrated:"Not rated by you",found:"{count} in the log",noMatch:"Nothing in the log matches.",more:"Show more",today:"Today",yesterday:"Yesterday",someone:"someone",drinks:{one:"{count} drink",other:"{count} drinks"},glasses:{one:"{count} glass",other:"{count} glasses"},bottles:{one:"{count} bottle or can",other:"{count} bottles or cans"},forWhom:"for {name}",changed:"made differently",madeIt:"Made it",log:"Log",logGlass:"Log a glass",logBottle:"Log a bottle or can",logGlassOf:"Log a glass of {name}",logBottleOf:"Log a bottle or can of {name}",logged:"{name} is in the log",deleted:"{name} is out of the log",gone:"This is no longer in the log.",yourRating:"Your rating",notRated:"not rated",unrate:"Remove your rating",for:"Who it was for",forHint:"e.g. a guest",when:"When",howManyDrinks:"How many drinks",howMany:"How many",serving:"Served as",glass:"A glass",bottle:"A bottle or can",version:"Which version",where:"At which bar",asRecipe:"Made as the recipe says",differently:"Made differently",differentlyHint:"Changed something this time? Write it down, and it can become a version of its own.",addChanges:"I made it differently",editChanges:"Edit what was different",noChanges:"It was as the recipe says",keep:"Save as a new version",took:"Taken from the bar",whole:{one:"{count} whole",other:"{count} whole"},deleteHint:"Deleting this puts back what it took from the bar.",past:"In the log",times:{one:"Logged {count} time",other:"Logged {count} times"},ratings:{one:"{count} rating",other:"{count} ratings"},showAll:"Show all"};var Jt={squeeze:"squeeze {from}",equal_parts:"make it: equal parts {from}",two_to_one:"make it: two parts {a} to one part {b}",blend:"blend {from} until smooth",separate:"take the white from {from}",spoon:"a teaspoon of {from} does the same",other:"make it from {from}"};var Xt={title:"Make",times:"How many times the recipe",total:{one:"Makes {count} drink",other:"Makes {count} drinks"},optional:"{name} (optional)",warm:"Warm the glass with hot water, then empty it.",chill:"Chill the glass.",rim:"Moisten the rim of the glass and dip it in {list}.",rinse:"Rinse the glass with {list} and pour out what is left.",muddleGlass:"Muddle {list} gently in the glass.",muddleMixing:"Muddle {list} in the mixing glass.",muddleShaker:"Muddle {list} in the shaker.",add:"Add {list}.",pour:"Pour {list} into the glass.",fill_cubes:"Fill the glass with ice.",fill_one_large:"Put one large ice cube in the glass.",fill_crushed:"Fill the glass with crushed ice.",swizzle:"Fill the glass with ice and swizzle until it frosts on the outside.",swizzleCrushed:"Fill the glass with crushed ice and swizzle until it frosts on the outside.",top:"Top up with {list}.",stirGently:"Stir gently.",shake:"Shake {list} with ice until the shaker is cold.",dryShake:"Shake {list} hard without ice.",shakeAgain:"Add ice and shake again until the shaker is cold.",stir:"Stir {list} with ice until cold.",throw:"Pour {list} with ice back and forth between two shakers until cold.",blend:"Blend {list} with ice until smooth.",pourOut:"Pour into the glass.",strain_none:"Strain into the glass.",strain_cubes:"Fill the glass with fresh ice and strain into it.",strain_one_large:"Strain into the glass over one large ice cube.",strain_crushed:"Fill the glass with crushed ice and strain into it.",float:"Float {list} on top: pour it slowly over the back of a spoon.",drop:"Pour {list} into a shot glass and drop it into the drink, glass and all.",beside:"Serve {list} beside it.",heat:"Heat {list} gently in a pot until it steams. Do not let it boil.",steep:"Take the pot off the heat and let it stand for a while, then strain.",bowl:"Mix {list} in a bowl or a jug.",bowlTop:"Add {list} just before serving.",serveMany:"Serve in the glasses.",serveManyIce:"Serve in glasses filled with ice.",garnish:"Garnish with {list}."};var Zt={title:"Menus",none:"A menu is a list of drinks, beers and wines for guests: on their phones, on a TV, on a dashboard or on paper.",add:"New menu",count:{one:"{count} thing on it",other:"{count} things on it"},makeable:"{n} of {all} can be made now",gone:"This menu is no longer here.",empty:"There is nothing on this menu yet.",edit:"Edit",offNow:"Not on the guest menu, so guests don't see it",out:"Out",fetch:"Fetch it from {bar}",there:"Ready",name:"What the menu is called",nameHint:"e.g. Summer evening",what:"What is on it",search:"Add a drink, a beer or a wine",noMatch:"Nothing matches.",addOne:"Add {name}",remove:"Take away {name}",up:"Move {name} up",down:"Move {name} down",version:"Version of {name}",onlyMakeable:"Show guests only what can be made now",onlyMakeableHint:"Unticked, what can't be made is still on the menu, marked as out.",notes:"Notes for yourselves",notesHint:"Guests never see them.",delete:"Delete the menu",deleted:"{name} deleted",saved:"Saved",forGuests:"For guests",forGuestsHint:"What it takes if everybody has one of each. Change a number to have more of one and less of another. Nothing is saved.",guests:"How many guests",howMany:"How many {name}",atBar:"At which bar",takes:"What it takes",nothing:"Nothing to make.",have_there:"You have it",have_elsewhere:"At another bar",have_little:"Too little",have_buy:"To buy",optional:"can be left out",buyAll:"Add what's missing to the shopping list",offMenu:"Not on the guest menu",offMenuHint:"Left out of everything guests look at: the guest page, the cards and a printed menu.",isOff:"{name} is off the guest menu",isOnAgain:"{name} is on the guest menu again"};var Qt={shake:"Shaken",stir:"Stirred",build:"Built in the glass",blend:"Blended",muddle:"Muddled in the glass",swizzle:"Swizzled",throw:"Thrown",heat:"Heated in a pot"};var en={label:"Swizzle sections",tonight:"Tonight",drinks:"Drinks",bar:"Bar",shopping:"Shopping",log:"Log",menus:"Menus",settings:"Settings"};var tn={welcome:"Welcome drinks"};var nn={add:"Add a photo",addToDrink:"Add a photo of the drink",addToVersion:"Add a photo of this version",ofVersion:"This photo is of {name}. This version has none of its own.",ofDrink:"This photo is of the drink. This version has none of its own.",delete:"Delete the photo",adding:"Adding\u2026",open:"Open photo {n} of {all}",photo:"Photo",close:"Close"};var sn={title:"Print the menu",style:"Style",classic:"Classic",plain:"Plain",heading:"Heading",ingredients:"Ingredients",glass:"Glass",strength:"Strength",drawing:"Drawing of the glass",print:"Print",share:"Share as an image",save:"Save as an image",making:"Making the image\u2026",failed:"The image couldn't be made.",madeHere:"It is made on this device. Nothing is uploaded.",hold:"If it isn't saved, press and hold the image.",inApp:"The Home Assistant app can't print. Save it as an image, or open Swizzle in a web browser.",card:"Recipe card",cardHint:"The recipe as an image, to send to a friend.",look:"Colors",light:"Light",dark:"Dark",picture:"Picture",photo:"Photo",drawn:"Drawing of the glass",also:"Also show",tickVersion:"What the version is called"};var rn={ready:"Ready",readyAt:"Ready at {bars}",fetch:"Fetch {list}",fetchAt:"At {bar}: fetch {list}",from:"{names} from {bar}",fetchFrom:"fetch from {bar}",short:{one:"One short: {list}",other:"Short by {count}: {list}"},missing:"not at home",missingBuy:"not at home: buy {name}",instead:"with {name} instead",strength:"Strong or light",anyStrength:"Strong and light",strong:"Strong, {percent}% and up",light:"Light, under {percent}%",notEnough:"not enough: {left} left"};var on={method:"Method",glass:"Glass",ice:"Ice",garnish:"Garnish",ingredients:"Ingredients",steps:"How to make it",notes:"Notes",serves:"Serves",strength:"about {percent}%, estimated",noAlcohol:"without alcohol",optional:"optional",standIn:"or: {glass}",other:"Something else",measure:"Measure in"};var an={beer:"Beer and cider",wine:"Wine",soft:"Soft drinks and water",other:"Other",tapWater:"A glass of water"};var ln={bars:"Bars",barsHint:"A cabinet, a bar cart, a bar on the patio. Each has its own bottles.",barName:"Name",barIcon:"Icon",addBar:"Add a bar",editBar:"Edit {name}",putAway:"Put away",away:"Put away",bringBack:"Bring back",deleteBar:"Delete {name}",places:"Places",placesHint:"Where things stand in a bar. The list is the same for all bars.",placeName:"Place",addPlace:"Add a place",removePlace:"Remove {name}",own:"Your own ingredients",ownHint:"Those you have added yourself. One that is used can't be deleted.",flavoured:"flavored",ownNone:"None yet. You can add one when you add something to a bar.",units:"Measure in",unitsHint:"Recipes are shown in this. What you write is kept as you wrote it.",amounts:"How much is left",amountsHint:"For those who keep track of how much is left in the bottles.",weights:"Weigh in",weight_g:"grams",weight_oz:"ounces (weight)",scale:"Scale",scaleHint:"It is read only when you tap Read the scale.",scaleNone:"Home Assistant has no sensor for weight. You can type what your scale shows.",glasses:"A glass of something served as it is, {unit}",glass_wine:"Wine",glass_fortified:"Fortified wine",glass_spirit:"Spirits and liqueurs",glass_beer:"Beer and cider",glass_soft:"Soft drinks, juice and water",shopping:"Shopping list",shoppingHint:"Swizzle keeps no list of its own. Pick a to-do list in Home Assistant, and what runs out can be added to it.",list:"To-do list",listNone:"Home Assistant has no to-do list that things can be added to. The Local to-do integration gives you one.",listGone:"This list no longer exists in Home Assistant. Pick another one.",listSilent:"This list isn't answering. Check it in Home Assistant.",listLow:"Offer it for what is running low too"};var dn={out:"Out",outNone:"Nothing has run out.",has:"{bar} has {name}",sharedHas:"There is {name} for all bars",bought:"Bought",boughtOne:"{name} is back",next:"Buy next",nextHint:"What a single purchase would let you make, the most first.",nextNone:"No single purchase would open up another drink.",opens:{one:"Opens up {count} recipe",other:"Opens up {count} recipes"},away:"There is some at {bar}, which is put away",all:"Show all {count}",add:"Add to the shopping list",listed:"{name} is on the shopping list",listedMany:"On the shopping list: {names}",listedAlready:"{name} was already on the shopping list"};var hn={title:"Ready with a swap",one:"{use} for {for}",with:"With a swap: {list}",withAt:"At {bar}, with a swap: {list}",line:"swapped for {name}",settings:"Swaps",hint:"What may stand in for what in a recipe. Swizzle never swaps by itself, and always says when it does. With several for the same thing, the first one that is there is used.",asks:"When a recipe asks for",use:"this will do",atHome:"In your bars",allow:"Allow the swap",allowed:"{use} will do for {for}",removed:"{use} no longer stands in for {for}",offer:"Will something else do?",offerHint:"It is remembered and holds for every recipe. You can take it back in Settings."};var un={sour:"sour",sweet:"sweet",bitter:"bitter",herbal:"herbal",fruity:"fruity",spicy:"spicy",smoky:"smoky",creamy:"creamy"};var cn={which:"Which bar",all:"All bars",ready:"Ready now",readyNone:"Nothing can be made here right now.",fetch:"Ready if you fetch something",short:"One short",filter:"Filter",surprise:"Surprise me",how:"How about this one?",another:"Another one",emptyTitle:"Your bar is empty",emptyText:"Add what you have at home, and the drinks you can make show here.",emptyAdd:"Fill the bar",noMatch:"Nothing that can be made matches the filter."};var pn={ml:"{n} ml",cl:"{n} cl",oz:"{n} oz",dash:{one:"{n} dash",other:"{n} dashes"},drop:{one:"{n} drop",other:"{n} drops"},barspoon:{one:"{n} barspoon",other:"{n} barspoons"},tsp:"{n} tsp",tbsp:"{n} tbsp",piece:"{n}",slice:{one:"{n} slice",other:"{n} slices"},wedge:{one:"{n} wedge",other:"{n} wedges"},twist:{one:"{n} twist",other:"{n} twists"},leaf:{one:"{n} leaf",other:"{n} leaves"},sprig:{one:"{n} sprig",other:"{n} sprigs"},pinch:{one:"{n} pinch",other:"{n} pinches"},top_up:"top up",rinse:"rinse"};var gn={ml:"ml",cl:"cl",oz:"oz",dash:"dashes",drop:"drops",barspoon:"barspoons",tsp:"tsp",tbsp:"tbsp",piece:"pieces",slice:"slices",wedge:"wedges",twist:"twists of peel",leaf:"leaves",sprig:"sprigs",pinch:"pinches",top_up:"top up",rinse:"rinse the glass"};var mn={slice:{one:"{n} {name} slice",other:"{n} {name} slices"},wedge:{one:"{n} {name} wedge",other:"{n} {name} wedges"},twist:{one:"{n} {name} twist",other:"{n} {name} twists"},leaf:{one:"{n} {name} leaf",other:"{n} {name} leaves"},sprig:{one:"{n} {name} sprig",other:"{n} {name} sprigs"},measure:"{amount} {name}"};var fn={title:"Want to make",hint:"Drinks to try, and beers and wines too. A drink here is marked in Tonight when it can be made.",none:"Nothing on the list yet.",listed:"On the Want to make list",what:"A drink, a beer, a wine\u2026",note:"Note",add:"Add",done:"Done",doneOn:"Done {date}",again:"Want again",remove:"Take {name} off the list",removed:"{name} is off the list",ticked:"{name} is done",added:"{name} is on the list",by:"Added by {name}",doneList:{one:"{count} done",other:"{count} done"}};var wn={access:zt,add:Ct,amount:Tt,bar:Mt,card:Pt,common:Et,diff:Lt,drinks:Rt,edit:Nt,evening:Ht,family:Ot,files:It,fresh:Dt,glassGroup:Bt,guest:Ft,guestHost:Wt,guestMenu:Gt,how:Ut,ice:jt,item:Vt,kind:qt,like:Kt,log:Yt,made:Jt,make:Xt,menus:Zt,method:Qt,nav:en,occasion:tn,photos:nn,print:sn,ready:rn,recipe:on,served:an,settings:ln,shopping:dn,swap:hn,taste:un,tonight:cn,unit:pn,unitName:gn,unitOf:mn,want:fn};var bn=["sv","es","de","fr","nl","it","en-GB"];var k={language:"en",texts:{}};function pe(n,e){k.texts[n]=e}var yn=n=>bn.find(e=>e.toLowerCase()===n);function zi(n){let e=(n||"en").toLowerCase().replace("_","-");return yn(e)??yn(e.split("-")[0])??"en"}var Ne;function vn(n){Ne=n}function kn(n){return n?He(n.locale?.language||n.language):void 0}function He(n){let e=zi(n);if(Ne)return Ne.use(e);k.language=e}function _n(n,e){let t=e.indexOf(".");return k.texts[n]?.areas[e.slice(0,t)]?.[e.slice(t+1)]}var Ci=/^[aeiouàâäéèêëîïôöùûüœæ]/i;function xn(n,e,t=k.language){return e?n.replace(/(\b(?:d|qu)e )?\{(\w+)\}/gi,(i,s,r)=>{let o=e[r];return o==null?i:(s&&t==="fr"&&Ci.test(String(o))?`${s.slice(0,-2)}'`:s??"")+String(o)}):n}function h(n,e){let t=k.language,i=_n(t,n);return i===void 0&&(i=_n(t="en",n)),i===void 0?n:(typeof i!="string"&&(i=i[new Intl.PluralRules(t).select(Number(e?.count??0))]??i.other),xn(i,e,t))}function ge(n,e=k.language){return k.texts[e]?.ingredients?.[n]??k.texts.en?.ingredients?.[n]??n}function Sn(n){return(k.texts[k.language]?.names??k.texts.en?.names)?.one[n]??ge(n)}var $n=n=>(k.texts[k.language]?.names??k.texts.en?.names)?.capital.includes(n)??!1;function Q(n,e,t=k.language){return k.texts[t]?.names?.[n][e]??k.texts.en?.names?.[n][e]??e}var v=()=>k.language;function An(n){if(n&&typeof n=="object"){let e=n;if(e.translation_domain==="swizzle"&&e.translation_key){let t=k.texts[k.language]?.exceptions[e.translation_key]??k.texts.en?.exceptions[e.translation_key];if(t)return xn(t,e.translation_placeholders??void 0)}if("message"in e)return String(e.message)}return String(n)}var Ti=4e3,Mi=15e3,Pi=6e5,me=class{constructor(e,t=Ti,i=Mi,s=Ei){this.loaded=new Set;this.busy=new Set;this.attempts=new Map;this.waits=new Map;this.wanted="en";this.fetch=e,this.patience=t,this.retry=i,this.changed=s}use(e){if(this.wanted=e,e==="en"||this.loaded.has(e)){this.apply(e);return}let t=this.waits.get(e);if(t)return t;if(this.attempts.has(e)){this.apply(e),this.busy.has(e)||this.start(e);return}let i,s=Promise.race([this.start(e),new Promise(r=>i=setTimeout(r,this.patience))]).then(()=>{clearTimeout(i),this.waits.delete(e),this.wanted===e&&this.apply(e)});return this.waits.set(e,s),s}async start(e){let t=(this.attempts.get(e)??0)+1;this.attempts.set(e,t),this.busy.add(e);try{pe(e,await this.fetch(e,t))}catch(i){console.warn(`Swizzle: couldn't load the "${e}" texts, showing English`,i),setTimeout(()=>{this.wanted===e?this.start(e):this.busy.delete(e)},Math.min(this.retry*2**(t-1),Pi));return}this.busy.delete(e),this.loaded.add(e),!this.waits.has(e)&&this.wanted===e&&(this.apply(e),this.changed())}apply(e){k.language=k.texts[e]?e:"en"}};function Ei(){let n=e=>{for(let t of e.querySelectorAll("*"))t.localName.startsWith("swizzle-")&&t.requestUpdate?.(),t.shadowRoot&&n(t.shadowRoot)};n(document)}var zn=async(n,e)=>{let t=`panel-${n}`,i=e>1?`&try=${e}`:"";return(await import(new URL(`./languages/${t}.js?v=${p[t]}${i}`,import.meta.url).href)).default};pe("en",{areas:wn,exceptions:St,ingredients:$t,names:At});vn(new me(zn));var fe=globalThis,we=fe.ShadowRoot&&(fe.ShadyCSS===void 0||fe.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Oe=Symbol(),Cn=new WeakMap,ne=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==Oe)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(we&&e===void 0){let i=t!==void 0&&t.length===1;i&&(e=Cn.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&Cn.set(t,e))}return e}toString(){return this.cssText}},Tn=n=>new ne(typeof n=="string"?n:n+"",void 0,Oe),S=(n,...e)=>{let t=n.length===1?n[0]:e.reduce((i,s,r)=>i+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[r+1],n[0]);return new ne(t,n,Oe)},Mn=(n,e)=>{if(we)n.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let i=document.createElement("style"),s=fe.litNonce;s!==void 0&&i.setAttribute("nonce",s),i.textContent=t.cssText,n.appendChild(i)}},Ie=we?n=>n:n=>n instanceof CSSStyleSheet?(e=>{let t="";for(let i of e.cssRules)t+=i.cssText;return Tn(t)})(n):n;var{is:Li,defineProperty:Ri,getOwnPropertyDescriptor:Ni,getOwnPropertyNames:Hi,getOwnPropertySymbols:Oi,getPrototypeOf:Ii}=Object,be=globalThis,Pn=be.trustedTypes,Di=Pn?Pn.emptyScript:"",Bi=be.reactiveElementPolyfillSupport,ie=(n,e)=>n,De={toAttribute(n,e){switch(e){case Boolean:n=n?Di:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,e){let t=n;switch(e){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},Ln=(n,e)=>!Li(n,e),En={attribute:!0,type:String,converter:De,reflect:!1,useDefault:!1,hasChanged:Ln};Symbol.metadata??=Symbol("metadata"),be.litPropertyMetadata??=new WeakMap;var B=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=En){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(e,i,t);s!==void 0&&Ri(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){let{get:s,set:r}=Ni(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:s,set(o){let a=s?.call(this);r?.call(this,o),this.requestUpdate(e,a,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??En}static _$Ei(){if(this.hasOwnProperty(ie("elementProperties")))return;let e=Ii(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(ie("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ie("properties"))){let t=this.properties,i=[...Hi(t),...Oi(t)];for(let s of i)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[i,s]of t)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[t,i]of this.elementProperties){let s=this._$Eu(t,i);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let i=new Set(e.flat(1/0).reverse());for(let s of i)t.unshift(Ie(s))}else e!==void 0&&t.push(Ie(e));return t}static _$Eu(e,t){let i=t.attribute;return i===!1?void 0:typeof i=="string"?i:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Mn(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){let i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(s!==void 0&&i.reflect===!0){let r=(i.converter?.toAttribute!==void 0?i.converter:De).toAttribute(t,i.type);this._$Em=e,r==null?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){let i=this.constructor,s=i._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let r=i.getPropertyOptions(s),o=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:De;this._$Em=s;let a=o.fromAttribute(t,r.type);this[s]=a??this._$Ej?.get(s)??a,this._$Em=null}}requestUpdate(e,t,i,s=!1,r){if(e!==void 0){let o=this.constructor;if(s===!1&&(r=this[e]),i??=o.getPropertyOptions(e),!((i.hasChanged??Ln)(r,t)||i.useDefault&&i.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,i))))return;this.C(e,t,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:r},o){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),r!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,r]of this._$Ep)this[s]=r;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,r]of i){let{wrapped:o}=r,a=this[s];o!==!0||this._$AL.has(s)||a===void 0||this.C(s,void 0,r,a)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(t)):this._$EM()}catch(i){throw e=!1,this._$EM(),i}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};B.elementStyles=[],B.shadowRootOptions={mode:"open"},B[ie("elementProperties")]=new Map,B[ie("finalized")]=new Map,Bi?.({ReactiveElement:B}),(be.reactiveElementVersions??=[]).push("2.1.2");var Ve=globalThis,Rn=n=>n,ye=Ve.trustedTypes,Nn=ye?ye.createPolicy("lit-html",{createHTML:n=>n}):void 0,Fn="$lit$",G=`lit$${Math.random().toFixed(9).slice(2)}$`,Wn="?"+G,Fi=`<${Wn}>`,Y=document,re=()=>Y.createComment(""),oe=n=>n===null||typeof n!="object"&&typeof n!="function",qe=Array.isArray,Wi=n=>qe(n)||typeof n?.[Symbol.iterator]=="function",Be=`[ 	
\f\r]`,se=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Hn=/-->/g,On=/>/g,q=RegExp(`>|${Be}(?:([^\\s"'>=/]+)(${Be}*=${Be}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),In=/'/g,Dn=/"/g,Gn=/^(?:script|style|textarea|title)$/i,Ke=n=>(e,...t)=>({_$litType$:n,strings:e,values:t}),g=Ke(1),Un=Ke(2),Sa=Ke(3),J=Symbol.for("lit-noChange"),f=Symbol.for("lit-nothing"),Bn=new WeakMap,K=Y.createTreeWalker(Y,129);function jn(n,e){if(!qe(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return Nn!==void 0?Nn.createHTML(e):e}var Gi=(n,e)=>{let t=n.length-1,i=[],s,r=e===2?"<svg>":e===3?"<math>":"",o=se;for(let a=0;a<t;a++){let l=n[a],u,c,d=-1,m=0;for(;m<l.length&&(o.lastIndex=m,c=o.exec(l),c!==null);)m=o.lastIndex,o===se?c[1]==="!--"?o=Hn:c[1]!==void 0?o=On:c[2]!==void 0?(Gn.test(c[2])&&(s=RegExp("</"+c[2],"g")),o=q):c[3]!==void 0&&(o=q):o===q?c[0]===">"?(o=s??se,d=-1):c[1]===void 0?d=-2:(d=o.lastIndex-c[2].length,u=c[1],o=c[3]===void 0?q:c[3]==='"'?Dn:In):o===Dn||o===In?o=q:o===Hn||o===On?o=se:(o=q,s=void 0);let b=o===q&&n[a+1].startsWith("/>")?" ":"";r+=o===se?l+Fi:d>=0?(i.push(u),l.slice(0,d)+Fn+l.slice(d)+G+b):l+G+(d===-2?a:b)}return[jn(n,r+(n[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),i]},ae=class n{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let r=0,o=0,a=e.length-1,l=this.parts,[u,c]=Gi(e,t);if(this.el=n.createElement(u,i),K.currentNode=this.el.content,t===2||t===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(s=K.nextNode())!==null&&l.length<a;){if(s.nodeType===1){if(s.hasAttributes())for(let d of s.getAttributeNames())if(d.endsWith(Fn)){let m=c[o++],b=s.getAttribute(d).split(G),z=/([.?@])?(.*)/.exec(m);l.push({type:1,index:r,name:z[2],strings:b,ctor:z[1]==="."?We:z[1]==="?"?Ge:z[1]==="@"?Ue:te}),s.removeAttribute(d)}else d.startsWith(G)&&(l.push({type:6,index:r}),s.removeAttribute(d));if(Gn.test(s.tagName)){let d=s.textContent.split(G),m=d.length-1;if(m>0){s.textContent=ye?ye.emptyScript:"";for(let b=0;b<m;b++)s.append(d[b],re()),K.nextNode(),l.push({type:2,index:++r});s.append(d[m],re())}}}else if(s.nodeType===8)if(s.data===Wn)l.push({type:2,index:r});else{let d=-1;for(;(d=s.data.indexOf(G,d+1))!==-1;)l.push({type:7,index:r}),d+=G.length-1}r++}}static createElement(e,t){let i=Y.createElement("template");return i.innerHTML=e,i}};function ee(n,e,t=n,i){if(e===J)return e;let s=i!==void 0?t._$Co?.[i]:t._$Cl,r=oe(e)?void 0:e._$litDirective$;return s?.constructor!==r&&(s?._$AO?.(!1),r===void 0?s=void 0:(s=new r(n),s._$AT(n,t,i)),i!==void 0?(t._$Co??=[])[i]=s:t._$Cl=s),s!==void 0&&(e=ee(n,s._$AS(n,e.values),s,i)),e}var Fe=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??Y).importNode(t,!0);K.currentNode=s;let r=K.nextNode(),o=0,a=0,l=i[0];for(;l!==void 0;){if(o===l.index){let u;l.type===2?u=new le(r,r.nextSibling,this,e):l.type===1?u=new l.ctor(r,l.name,l.strings,this,e):l.type===6&&(u=new je(r,this,e)),this._$AV.push(u),l=i[++a]}o!==l?.index&&(r=K.nextNode(),o++)}return K.currentNode=Y,s}p(e){let t=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}},le=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=f,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=ee(this,e,t),oe(e)?e===f||e==null||e===""?(this._$AH!==f&&this._$AR(),this._$AH=f):e!==this._$AH&&e!==J&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Wi(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==f&&oe(this._$AH)?this._$AA.nextSibling.data=e:this.T(Y.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:i}=e,s=typeof i=="number"?this._$AC(e):(i.el===void 0&&(i.el=ae.createElement(jn(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{let r=new Fe(s,this),o=r.u(this.options);r.p(t),this.T(o),this._$AH=r}}_$AC(e){let t=Bn.get(e.strings);return t===void 0&&Bn.set(e.strings,t=new ae(e)),t}k(e){qe(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,i,s=0;for(let r of e)s===t.length?t.push(i=new n(this.O(re()),this.O(re()),this,this.options)):i=t[s],i._$AI(r),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let i=Rn(e).nextSibling;Rn(e).remove(),e=i}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},te=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,r){this.type=1,this._$AH=f,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=f}_$AI(e,t=this,i,s){let r=this.strings,o=!1;if(r===void 0)e=ee(this,e,t,0),o=!oe(e)||e!==this._$AH&&e!==J,o&&(this._$AH=e);else{let a=e,l,u;for(e=r[0],l=0;l<r.length-1;l++)u=ee(this,a[i+l],t,l),u===J&&(u=this._$AH[l]),o||=!oe(u)||u!==this._$AH[l],u===f?e=f:e!==f&&(e+=(u??"")+r[l+1]),this._$AH[l]=u}o&&!s&&this.j(e)}j(e){e===f?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},We=class extends te{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===f?void 0:e}},Ge=class extends te{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==f)}},Ue=class extends te{constructor(e,t,i,s,r){super(e,t,i,s,r),this.type=5}_$AI(e,t=this){if((e=ee(this,e,t,0)??f)===J)return;let i=this._$AH,s=e===f&&i!==f||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,r=e!==f&&(i===f||s);s&&this.element.removeEventListener(this.name,this,i),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},je=class{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){ee(this,e)}};var Ui=Ve.litHtmlPolyfillSupport;Ui?.(ae,le),(Ve.litHtmlVersions??=[]).push("3.3.3");var Vn=(n,e,t)=>{let i=t?.renderBefore??e,s=i._$litPart$;if(s===void 0){let r=t?.renderBefore??null;i._$litPart$=s=new le(e.insertBefore(re(),r),r,void 0,t??{})}return s._$AI(n),s};var Ye=globalThis,H=class extends B{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Vn(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return J}};H._$litElement$=!0,H.finalized=!0,Ye.litElementHydrateSupport?.({LitElement:H});var ji=Ye.litElementPolyfillSupport;ji?.({LitElement:H});(Ye.litElementVersions??=[]).push("4.2.2");var de=["ready","swap","fetch","short"];var w=(n,e)=>(t,...i)=>t.callWS({type:`swizzle/${n}`,...e(...i)}),_e={data:w("data",()=>({})),builtin:w("builtin",()=>({})),saveBar:w("bar/save",(n,e)=>({...n,...e&&{bar_id:e}})),putAway:w("bar/put_away",(n,e)=>({bar_id:n,away:e})),deleteBar:w("bar/delete",n=>({bar_id:n})),addItem:w("item/save",n=>n),saveItem:w("item/save",(n,e)=>({...e,item_id:n})),setStatus:w("item/status",(n,e)=>({item_id:n,status:e})),begin:w("item/begin",n=>({item_id:n})),openSpare:w("item/open_spare",n=>({item_id:n})),moveItem:w("item/move",(n,e,t)=>({item_id:n,bar_id:e,...t&&{quantity:t}})),deleteItem:w("item/delete",n=>({item_id:n})),saveIngredient:w("ingredient/save",(n,e)=>({...n,...e&&{ingredient_id:e}})),deleteIngredient:w("ingredient/delete",n=>({ingredient_id:n})),setGlass:w("ingredient/glass",(n,e)=>({ingredient_id:n,glass:e})),setFresh:w("ingredient/fresh",(n,e)=>({ingredient_id:n,days:e})),setSwaps:w("ingredient/swaps",(n,e)=>({ingredient_id:n,substitutes:e})),addDrink:w("drink/add",(n,e)=>({...n,version:e})),saveDrink:w("drink/save",(n,e)=>({...e,drink_id:n})),deleteDrink:w("drink/delete",n=>({drink_id:n})),hideDrink:w("drink/hide",(n,e)=>({drink_id:n,hidden:e})),setHouse:w("drink/house",n=>({version_id:n})),addVersion:w("version/add",(n,e,t,i)=>({...t,drink_id:n,based_on:e,...i&&{pour_id:i}})),saveVersion:w("version/save",(n,e)=>({...e,version_id:n})),deleteVersion:w("version/delete",n=>({version_id:n})),addWant:w("want/add",n=>n),saveWant:w("want/save",(n,e)=>({...e,want_id:n})),tickWant:w("want/tick",(n,e)=>({want_id:n,done:e})),deleteWant:w("want/delete",n=>({want_id:n})),setAmount:w("item/amount",(n,e)=>({item_id:n,remaining_ml:e})),weigh:w("item/amount",(n,e,t)=>({item_id:n,grams:e,weighed:t})),readScale:w("scale/read",()=>({})),setDensity:w("ingredient/density",(n,e)=>({ingredient_id:n,density:e})),logPour:w("pour/log",n=>n),savePour:w("pour/save",(n,e)=>({...e,pour_id:n})),ratePour:w("pour/rate",(n,e)=>({pour_id:n,rating:e})),deletePour:w("pour/delete",n=>({pour_id:n})),setOffMenu:w("drink/off_menu",(n,e)=>({drink_id:n,off:e})),saveMenu:w("menu/save",(n,e)=>({...n,...e&&{menu_id:e}})),deleteMenu:w("menu/delete",n=>({menu_id:n})),planMenu:w("menu/plan",(n,e)=>({bar_id:n,drinks:e})),saveEvening:w("evening/save",(n,e)=>({...n,...e&&{evening_id:e}})),endEvening:w("evening/end",n=>({evening_id:n})),deleteEvening:w("evening/delete",n=>({evening_id:n})),setFavourite:w("drink/favourite",(n,e)=>({drink_id:n,on:e})),setPhotos:w("photos/set",(n,e,t)=>({of:n,id_of:e,photo_ids:t})),addToList:w("shopping/add",n=>n),saveSettings:w("settings/save",n=>n),savePlaces:w("locations/save",n=>({locations:n})),users:w("access/users",()=>({})),saveReadOnly:w("access/save",n=>({read_only_users:n})),applyImport:w("import/apply",(n,e,t)=>({token:n,theirs:e,people:t}))};var qn=n=>n.normalize("NFD").replace(/[\p{M}'’]/gu,"").toLowerCase(),F=(n,e)=>n.name.localeCompare(e.name,v()),Je=n=>n.split(/[^\p{L}\p{N}]+/u);function Xe(n){let e=qn(n.trim()),t=Je(e).filter(Boolean);return i=>{let s=qn(i);if(!(!t.length||!t.every(r=>Je(s).some(o=>o.startsWith(r)))))return s===e?0:t.every(r=>Je(s).includes(r))?1:s.startsWith(e)?2:3}}function ke(n,e){let t=e.map(n).filter(i=>i!==void 0);return t.length?Math.min(...t):void 0}var ve=class{constructor(e,t,i=[]){this.builtinDays=new Map;this.all=new Map;this.below=new Map;this.kinds=e.kinds,this.kindGlass=e.lists.kind_glass,this.kindDays=e.lists.kind_fresh_days;for(let s of e.ingredients)this.all.set(s.id,{...s,name:ge(s.id),builtin:!0});for(let s of t)this.all.set(s.id,{...s,name:s.name??"",builtin:!1});for(let{id:s,glass:r,fresh_days:o,substitutes:a}of i){let l=this.all.get(s);l&&(o!=null&&this.builtinDays.set(s,l.fresh_days??null),this.all.set(s,{...l,...r&&{glass:r},...o!=null&&{fresh_days:o},...a&&{substitutes:a}}))}for(let s of this.all.values()){let r=s.parent_id??null;this.below.set(r,[...this.below.get(r)??[],s])}for(let s of this.below.values())s.sort(F)}get(e){return this.all.get(e)}name(e){return this.all.get(e)?.name??""}own(){return[...this.all.values()].filter(e=>!e.builtin).sort(F)}above(e){let t=[];for(let i=this.up(this.all.get(e));i;i=this.up(i))t.unshift(i.name);return t}up(e){return e?.parent_id?this.all.get(e.parent_id):void 0}tree(e){let t=[],i=(s,r)=>{for(let o of s)t.push({one:o,depth:r}),i(this.below.get(o.id)??[],r+1)};return i((this.below.get(null)??[]).filter(s=>s.kind===e),0),t}search(e){let t=Xe(e),i=[];for(let s of this.all.values()){let r=ke(t,this.names(s.id));if(r!==void 0){i.push({one:s,rank:r});continue}let o=s.aliases?.find(a=>t(a)!==void 0);o&&i.push({one:s,alias:o,rank:t(o)})}return i.sort((s,r)=>s.rank-r.rank||F(s.one,r.one)).map(({one:s,alias:r})=>({one:s,alias:r}))}names(e){let t=this.all.get(e);return t?[t.name,...t.builtin?[ge(e,"en")]:[]]:[]}one(e){return this.all.get(e)?.builtin?Sn(e):this.name(e)}inline(e,t=this.name(e)){if(!this.all.get(e)?.builtin||$n(e))return t;let i=t.startsWith("IJ")?2:1;return t.slice(0,i).toLocaleLowerCase(v())+t.slice(i)}line(e){let t=[];for(let i=this.all.get(e);i;i=this.up(i))t.push(i);return t}root(e){return this.line(e).at(-1)}abv(e){return this.line(e).find(t=>t.abv!=null)?.abv??null}tastes(e){return this.line(e).find(t=>t.tastes)?.tastes}is(e,t){return this.line(e).some(i=>i[t])}keeps(e){return this.nearestDays(this.line(e))}saidKeeps(e){let t=this.all.get(e);return t&&(!t.builtin||this.builtinDays.has(e))?t.fresh_days??void 0:void 0}usuallyKeeps(e){let[t,...i]=this.line(e);if(!t)return null;let s=this.builtinDays.has(e)?this.builtinDays.get(e):t.builtin?t.fresh_days:null;return this.nearestDays([{...t,fresh_days:s},...i])}nearestDays(e){let t=e.find(i=>i.fresh_days!=null)?.fresh_days;return t===void 0?this.kindDays[e[0]?.kind]??null:t||null}swaps(e){return(this.all.get(e)?.substitutes??[]).flatMap(t=>this.all.get(t)??[])}swapped(){return[...this.all.values()].filter(e=>e.substitutes?.length).sort(F)}glass(e){let t=this.line(e);return t.find(i=>i.glass)?.glass??this.kindGlass[t[0]?.kind]??null}};function C(n,e){let t=n.label??e.name(n.ingredient_id);return n.vintage?`${t} ${n.vintage}`:t}var P=n=>n.bars.filter(e=>!e.away),_="all";function Vi(n,e){return e===_&&P(n).length>1?_:n.bars.find(t=>t.id===e)?.id??P(n)[0]?.id??""}function Kn(n,e){let t=Vi(n,e);return t===_||P(n).some(i=>i.id===t)?t:P(n)[0]?.id??""}var U=n=>n!==!1;function Yn(n,e){let t=P(n);if(!e||e===_)return{choice:t.length===1?t[0].id:_};let i=n.bars.find(s=>s.id===e);return i?i.away?{away:i.name}:{choice:i.id}:{gone:!0}}function j(n,e){let t=Math.floor(Number(e));return!(t>0)||n.length<=t+1?{shown:n,more:0}:{shown:n.slice(0,t),more:n.length-t}}var Jn=["past","out","low"];function Xn(n,e,t){let i=new Set(P(n).map(s=>s.id));return n.items.filter(s=>(t==="past"?n.fresh[s.id]?.state==="past":s.status===t)&&(s.bar_id===null||(e===_?i.has(s.bar_id):s.bar_id===e)))}var qi=["tonight","drinks","bar","shopping","log","menus","settings"],Ki="/swizzle",x=(n,...e)=>[Ki,...n===qi[0]?[]:[n],...e.map(encodeURIComponent)].join("/");function Yi(n,e){e?history.replaceState(history.state,"",n):history.pushState({swizzle:!0},"",n),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:e}}))}function Ji(n){Yi(n,!1)}var Xi=n=>n.ctrlKey||n.metaKey||n.shiftKey;function T(n,e,t=Ji){Xi(n)||(n.preventDefault(),t(e))}var Qn=n=>new Date(`${n}T12:00:00`).toLocaleDateString(v(),{day:"numeric",month:"short",year:"numeric"}),Zi=24*3600*1e3;function Zn(n,e=new Date){let[t,i,s]=n.split("-").map(Number),r=Math.round((Date.UTC(e.getFullYear(),e.getMonth(),e.getDate())-Date.UTC(t,i-1,s))/Zi),o=new Intl.RelativeTimeFormat(v(),{numeric:"auto"});return r<14?o.format(-r,"day"):r<60?o.format(-Math.floor(r/7),"week"):r<730?o.format(-Math.floor(r/30.44),"month"):o.format(-Math.floor(r/365.25),"year")}var Qi=(n,e)=>["syrup","juice"].includes(e.get(n.ingredient_id)?.kind??"");function he(n,e,t,i){return e.why==="best_before"?h("fresh.bestBefore",{date:Qn(e.until)}):e.why==="bought"?h("fresh.bought",{ago:Zn(n.bought_on,i)}):e.why==="opened"?h(Qi(n,t)?"fresh.made":"fresh.opened",{ago:Zn(n.opened_on,i)}):""}function ei(n,e,t,i){return n.flatMap(s=>{let[r,o]=[e.items.find(l=>l.id===s),e.fresh[s]];if(!r||!o)return[];let a=r.label?C(r,t):t.inline(r.ingredient_id);return[h("fresh.one",{name:a,reason:he(r,o,t,i)})]}).join("; ")}var X={ml:1,cl:10,oz:30},ti=n=>n in X,Ze=n=>n!=="top_up"&&n!=="rinse",xe=n=>Math.round(n*1e4)/1e4;function Se({amount:n,unit:e},t,i=1){if(n===null)return{amount:n,unit:e};let s=xe(n*i);if(!ti(e)||e===t)return{amount:s,unit:e};let r=s*X[e];if(e!=="oz"&&t!=="oz")return{amount:xe(r/X[t]),unit:t};let o=t==="oz"?X.oz/4:2.5;return{amount:xe(Math.max(1,Math.round(xe(r/o)))*o/X[t]),unit:t}}var es={...X,dash:1,drop:.05,barspoon:5,tsp:5,tbsp:15,rinse:2,top_up:60},Qe=({amount:n,unit:e})=>(Ze(e)?n??0:1)*(es[e]??0);var et=(n,e)=>e==="ml"?Math.round(n):Math.round(n/X[e]*10)/10;var ts=[[1/8,"\u215B"],[1/4,"\xBC"],[1/3,"\u2153"],[1/2,"\xBD"],[2/3,"\u2154"],[3/4,"\xBE"]];function tt(n,e){if(e!=="ml"&&e!=="cl"){let t=Math.floor(n),i=ts.find(([s])=>Math.abs(n-t-s)<.004);if(i)return`${t||""}${i[1]}`}return n.toLocaleString(v(),{maximumFractionDigits:2,useGrouping:!1})}var ii="other",$e=class{constructor(e,t,i){this.byId=new Map;this.versions=new Map;this.catalog=i,this.lists=e.lists,this.data=t,this.made=new Set(t.pours.map(l=>l.drink_id)),this.glasses=new Map(e.lists.glasses.map(l=>[l.id,l]));let s=new Map(t.drink_overrides.map(l=>[l.id,l])),r=new Map(t.version_overrides.map(l=>[l.id,l.photo_ids??[]])),o=[...e.versions.map(l=>({...l,name:Q("versions",l.name),source:l.source&&Q("sources",l.source),photo_ids:r.get(l.id)??[],builtin:!0})),...t.versions.map(l=>({...l,photo_ids:l.photo_ids??[],builtin:!1,by:t.people[l.created_by??""]}))],a=new Map;for(let l of o)this.versions.set(l.id,l),a.set(l.drink_id,[...a.get(l.drink_id)??[],l]);for(let l of[...e.drinks,...t.drinks]){let u=a.get(l.id);if(!u)continue;let c=s.get(l.id),d=c?.house_version_id??l.house_version_id,m=u.find(b=>b.id===d)??u[0];this.byId.set(l.id,{id:l.id,name:l.name??Q("drinks",l.id),aliases:l.aliases,families:l.families,occasions:l.occasions??[],riff_of:l.riff_of,builtin:l.name==null,hidden:c?.hidden??!1,off_menu:(l.name==null?c?.off_menu:l.off_menu)??!1,photo_ids:(l.name==null?c?.photo_ids:l.photo_ids)??[],versions:[m,...u.filter(b=>b!==m)],house:m,classic:u[0]})}this.drinks=[...this.byId.values()].sort(F)}drink(e){return e?this.byId.get(e):void 0}version(e){return e?this.versions.get(e):void 0}borrowed(e){let t=this.byId.get(e.drink_id);if(!(!t||e.photo_ids.length))return t.classic.photo_ids.length?{id:t.classic.photo_ids[0],of:t.classic}:t.photo_ids.length?{id:t.photo_ids[0],of:null}:void 0}photo(e){return e.photo_ids[0]??this.borrowed(e)?.id}cover(e,t=e.house){return(t===e.house?e.photo_ids[0]:void 0)??this.photo(t)}riffs(e){return this.drinks.filter(t=>t.riff_of===e&&!t.hidden)}spirits(e){let t=e.versions.flatMap(i=>i.lines.filter(s=>s.unit!=="rinse").map(s=>this.catalog.root(s.ingredient_id)));return[...new Set(t)].filter(i=>i?.kind==="spirit")}search(e,{family:t="",occasion:i="",spirit:s="",strong:r="",favourite:o=!1,unmade:a=!1}={}){let l=this.drinks.filter(d=>!d.hidden&&(!o||this.data.favourites.includes(d.id))&&(!a||!this.made.has(d.id))&&(!t||d.families.includes(t))&&(!i||d.occasions.includes(i))&&(!s||this.spirits(d).some(m=>m.id===s))&&(!r||d.versions.some(m=>ss(m,this)===r)));if(!e.trim())return l;let u=Xe(e),c=d=>{let m=ke(u,[d.name,...d.builtin?[Q("drinks",d.id,"en")]:[],...d.aliases]);if(m!==void 0)return m;let b=d.versions.flatMap(z=>z.lines.flatMap(N=>this.catalog.names(N.ingredient_id)));return ke(u,b)===void 0?void 0:10};return l.map(d=>({drink:d,rank:c(d)})).filter(d=>d.rank!==void 0).sort((d,m)=>d.rank-m.rank).map(({drink:d})=>d)}glassName(e,t=null){return e===ii?t??"":e?Q("glasses",e):""}standIn(e){return this.glasses.get(e??"")?.stand_in}bottle(e){let t=e.item_id?this.data.items.find(i=>i.id===e.item_id):void 0;return t?C(t,this.catalog):""}},nt=n=>n!==null&&n<=1?1:n??1;function Z({amount:n,unit:e}){return h(`unit.${e}`,{count:nt(n),n:n===null?"":tt(n,e)})}function Ae(n,e,t=n.amount){return(n.unit==="piece"?nt(t)>1:!["slice","wedge","twist","leaf","sprig"].includes(n.unit))?e.name(n.ingredient_id):e.one(n.ingredient_id)}function ni(n,e,t,i=1){let s=Se(n,t,i),r=e.inline(n.ingredient_id,Ae(n,e,s.amount));return Ze(n.unit)?["slice","wedge","twist","leaf","sprig"].includes(n.unit)?h(`unitOf.${n.unit}`,{count:nt(s.amount),n:tt(s.amount??1,n.unit),name:r}):n.unit==="piece"?`${Z(s)} ${r}`:h("unitOf.measure",{amount:Z(s),name:r}):r}var E=n=>new Intl.ListFormat(v(),{type:"conjunction"}).format(n);var ns={shake:.25,stir:.2,throw:.2,blend:.4,swizzle:.35,build:.1,muddle:.1,heat:0},is=["spirit","liqueur","fortified_wine","wine","beer_cider"];function si(n,e){let{catalog:t}=e,[i,s]=[0,0];for(let a of n.lines){let l=t.get(a.ingredient_id)?.kind;if(!l||l==="fresh"||l==="pantry"||a.optional||a.how==="beside")continue;let u=t.abv(a.ingredient_id);if(u===null&&is.includes(l))return;let c=Qe(a);i+=c,s+=c*(u??0)/100}if(!i)return;let r=n.ice!=="none"||["shake","stir","throw","blend"].includes(n.method),o=n.lines.filter(a=>!ai(a,t)&&a.how!=="beside").reduce((a,l)=>a+Qe(l),0);return 100*s/(i+(r?o*ns[n.method]:0))}var ri=15;function ss(n,e){let t=si(n,e);return t===void 0?void 0:t<ri?"light":"strong"}function oi(n,e){let t=si(n,e);return t===void 0?"":t<.5?h("recipe.noAlcohol"):h("recipe.strength",{percent:Math.round(t)})}var rs=["piece","slice","wedge","twist","leaf","sprig"],ai=(n,e)=>!n.how&&(n.unit==="top_up"||n.unit!=="rinse"&&e.is(n.ingredient_id,"fizzy"));function li(n,e,t,i=1){let{catalog:s}=e,{method:r,ice:o,lines:a,garnish:l}=n,u=[],c=y=>E(y.map(D=>{let xt=s.inline(D.ingredient_id,Ae({...D,unit:D.unit==="piece"?"piece":"ml"},s,(D.amount??1)*i));return D.optional?h("make.optional",{name:xt}):xt})),d=(y,D)=>{D?D.length&&u.push(h(y,{list:c(D)})):u.push(h(y))},m=r==="heat",b=!["shake","stir","throw","blend","heat"].includes(r),z=r==="build"&&n.serves>1,N=n.glass==="heatproof"||n.glass==="coffee_mug",M=N||m||e.drink(n.drink_id)?.families.includes("hot"),Le=y=>s.get(y.ingredient_id)?.kind,I=a.filter(y=>y.how==="muddle"&&r!=="blend");r==="muddle"&&!I.length&&(I=a.filter(y=>!y.how&&(Le(y)==="fresh"||s.root(y.ingredient_id)?.id==="sugar")));let bt=a.filter(y=>y.unit==="rinse"),yt=a.filter(y=>y.how==="float"),_t=[...a,...l.map(y=>({...y,optional:!1}))].filter(y=>y.how==="rim"),vt=a.filter(y=>y.how==="drop"),Re=a.filter(y=>y.how==="beside"),W=m?[]:a.filter(y=>ai(y,s)&&!I.includes(y)),R=a.filter(y=>![...I,...bt,...yt,..._t,...vt,...Re,...W].includes(y));b&&o==="none"&&!R.length&&!I.length&&([R,W]=[W.slice(0,1),W.slice(1)]),N&&!m&&!z?d("make.warm"):o==="none"&&!M&&!z&&d("make.chill"),d("make.rim",_t),d("make.rinse",bt),m||d(b?"make.muddleGlass":r==="stir"?"make.muddleMixing":"make.muddleShaker",I),m?(d("make.heat",R),R.some(y=>rs.includes(y.unit))&&d("make.steep"),d(n.serves>1?"make.serveMany":"make.pourOut")):z?(d("make.bowl",R),d("make.bowlTop",W),d(o==="none"?"make.serveMany":"make.serveManyIce")):b?(d(I.length?"make.add":"make.pour",R),r==="swizzle"?d(o==="crushed"||o==="none"?"make.swizzleCrushed":"make.swizzle"):o!=="none"&&d(`make.fill_${o}`),d("make.top",W),r!=="swizzle"&&R.length+I.length+W.length>1&&R.length+I.length>0&&d("make.stirGently")):(r==="shake"&&R.some(y=>s.is(y.ingredient_id,"foams"))?(d("make.dryShake",R),d("make.shakeAgain")):d(`make.${r}`,R),d(r==="blend"?"make.pourOut":`make.strain_${o}`),d("make.top",W)),d("make.float",yt),d("make.drop",vt),Re.length&&u.push(h("make.beside",{list:E(Re.map(y=>ni(y,s,t,i)))}));let kt=l.filter(y=>y.how!=="rim").map(y=>ni(y,s,t,i));return kt.length&&u.push(h("make.garnish",{list:E(kt)})),u}var os=3,as=["beer","wine","soft","other"],ze=class{constructor(e,t,i){this.data=e,this.catalog=t,this.book=i,this.matches=e.matches,this.used=P(e)}pick(e){return Kn(this.data,e)}bar(e){return this.data.bars.find(t=>t.id===e)}drink(e,t){let i=t===_?this.matches.drinks[e.id].at:[{bar_id:t,version_id:this.matches.bars[t].drinks[e.id]}],{bar_id:s,version_id:r}=i[0];return{version:this.book.version(r),match:this.matches.bars[s].versions[r],bar:this.bar(s),bars:i.map(o=>this.bar(o.bar_id))}}version(e,t){let i=t===_?this.used.map(a=>a.id):[t],s=a=>this.matches.bars[a].versions[e],r=Math.min(...i.map(a=>de.indexOf(s(a).state))),o=i.filter(a=>de.indexOf(s(a).state)===r);return{version:this.book.version(e),match:s(o[0]),bar:this.bar(o[0]),bars:o.map(a=>this.bar(a))}}thing({ingredient_id:e,item_id:t}){let i=this.data.items.find(s=>s.id===t);return i?i.label?C(i,this.catalog):this.catalog.inline(i.ingredient_id):this.catalog.inline(e)}from(e){return[...new Set(e.map(i=>i.bar_id))].map(i=>h("ready.from",{names:E(e.filter(s=>s.bar_id===i).map(s=>this.thing(s))),bar:this.bar(i).name})).join(", ")}names(e){return E(e.map(t=>this.catalog.inline(t)))}swaps(e){return E(e.map(t=>h("swap.one",{use:this.catalog.inline(t.use),for:this.catalog.inline(t.for)})))}past(e){let t=e?.length?ei(e,this.data,this.catalog):"";return t&&h("fresh.past",{reason:t})}text({match:e,bar:t,bars:i},s){let r=s===_&&this.used.length>1;if(e.state==="ready")return r?h("ready.readyAt",{bars:E(i.map(u=>u.name))}):h("ready.ready");let o=e.fetch.length?h(r?"ready.fetchAt":"ready.fetch",{list:this.from(e.fetch),bar:t.name}):"",a=e.buy.length?h("ready.short",{count:e.buy.length,list:this.names(e.buy)}):"",l=e.swaps.length?h(r&&e.state==="swap"?"swap.withAt":"swap.with",{list:this.swaps(e.swaps),bar:t.name}):"";return[a,o,l].filter(Boolean).join(" \xB7 ")}line(e,t){let i=a=>{let{made:l,from:u=[]}=this.catalog.get(a),c=u.map(d=>this.catalog.inline(d));return h(`made.${l??"other"}`,{from:E(c),a:c[0],b:c[1]})};if(e.how==="missing")return e.buy===t?h("ready.missing"):h("ready.missingBuy",{name:this.catalog.inline(e.buy)});if(e.how==="not_enough"){let a=this.data.settings.units;return h("ready.notEnough",{left:Z({amount:et(e.left,a),unit:a})})}if(e.how==="made")return i(e.made);if(e.how==="other_bottle")return h("ready.instead",{name:this.thing({ingredient_id:"",item_id:e.item_id})});if(e.how==="there")return"";let s=[this.from(e.fetch),e.made?i(e.made):""];if(e.how==="fetch")return s.filter(Boolean).join(" \xB7 ");let r=e.fetch.length?void 0:this.data.items.find(a=>a.id===e.item_id),o=this.catalog.inline(e.use);return[h("swap.line",{name:r?.label?`${o} (${C(r,this.catalog)})`:o}),...s].filter(Boolean).join(" \xB7 ")}served(e){let t=new Map;for(let r of e===_?this.used:[this.bar(e)])for(let o of this.matches.bars[r.id].served){if(e===_&&o.state==="fetch")continue;let a=t.get(o.item_id);a?a.bars.push(r):t.set(o.item_id,{one:o,bars:[r]})}let i=[...t.values()].map(({one:r,bars:o})=>{let a=this.data.items.find(d=>d.id===r.item_id),l=r.state==="fetch"?h("ready.fetchFrom",{bar:this.bar(r.bar_id).name}):e===_&&o.length<this.used.length?o[0].name:"",u=a?.label?this.catalog.name(a.ingredient_id):"",c={id:r.item_id,name:a?C(a,this.catalog):h("served.tapWater"),about:[u,a?.producer,l].filter(Boolean).join(" \xB7 "),fetch:r.state==="fetch",off:!!a?.off_menu,glass:a?a.glass??this.catalog.glass(a.ingredient_id):this.catalog.glass("still_water"),photo:a?.photo_ids[0]};return{one:r,offer:c}}),s=r=>r.one.item_id===null?1:r.one.state==="fetch"?2:0;return i.sort((r,o)=>s(r)-s(o)||r.offer.name.localeCompare(o.offer.name,v())),as.map(r=>({group:r,items:i.filter(o=>o.one.group===r).map(o=>o.offer)})).filter(r=>r.items.length)}first(e){let t=new Map;for(let s of e===_?this.used:[this.bar(e)]){let{first:r,versions:o}=this.matches.bars[s.id];for(let{item_id:a,drinks:l}of r){let u=this.data.items.find(d=>d.id===a),c=t.get(a)??{item:u,drinks:[]};t.set(a,c);for(let{drink_id:d,version_id:m}of l)c.drinks.some(b=>b.version.drink_id===d)||c.drinks.push({version:this.book.version(m),match:o[m],bar:s,bars:[s]})}}let i=({item:s})=>this.data.fresh[s.id]?.until??"";return[...t.values()].map(({item:s,drinks:r})=>({item:s,drinks:r.sort((o,a)=>de.indexOf(o.match.state)-de.indexOf(a.match.state)).slice(0,os)})).sort((s,r)=>i(s).localeCompare(i(r)))}versionName(e){let t=this.book.drink(e.drink_id);return t.versions.length>1?`${t.name} (${e.name})`:t.name}want(e){return this.data.wants.find(t=>t.drink_id===e&&!t.done_on)}};var ls=200,ds=1e4,it=class{constructor(){this.homeLanguage="";this.listeners=new Set;this.soon=()=>{clearTimeout(this.timer),this.timer=setTimeout(()=>{this.load()},ls)}}get now(){if(!(!this.data||!this.builtin)){if(!this.home||this.homeLanguage!==v()){let e=new ve(this.builtin,this.data.ingredients,this.data.ingredient_overrides),t=new $e(this.builtin,this.data,e);this.home={data:this.data,catalog:e,book:t,ready:new ze(this.data,e,t)},this.homeLanguage=v()}return this.home}}attach(e,t){return this.hass=e,this.listeners.add(t),this.listeners.size===1&&this.start(),()=>{this.listeners.delete(t),this.listeners.size||this.end()}}start(){this.hass.connection?.addEventListener("ready",this.soon),this.subscribe(),this.load()}subscribe(){if(this.stop)return;let e=this.hass.connection?.subscribeMessage(this.soon,{type:"swizzle/subscribe"});this.stop=e,e?.catch(()=>this.stop=void 0)}end(){this.hass?.connection?.removeEventListener("ready",this.soon),this.stop?.then(e=>e()).catch(()=>{}),this.stop=void 0,clearTimeout(this.timer)}async load(){try{this.builtin??=await _e.builtin(this.hass),this.data=await _e.data(this.hass),this.home=void 0,this.error=void 0,this.subscribe()}catch(e){this.error=e,clearTimeout(this.timer),this.listeners.size&&(this.timer=setTimeout(()=>{this.load()},ds))}for(let e of this.listeners)e()}},Ce=new it;function hs(n){let e=n?.code;return e==="unknown_command"||e==="not_loaded"?h("card.notLoaded"):An(n)}var Te=class extends H{constructor(){super(...arguments);this._tick=0;this._drawn=""}static{this.properties={hass:{attribute:!1},_config:{state:!0},_tick:{state:!0}}}setConfig(t){if(!t)throw new Error("No configuration");this._config=t}scheduleUpdate(){let t=kn(this.hass);return t?t.then(()=>super.scheduleUpdate()):super.scheduleUpdate()}shouldUpdate(t){return!(t.size===1&&t.has("hass")&&this._detach&&this._drawn===v())}updated(){this._drawn=v(),this.follow()}connectedCallback(){super.connectedCallback(),this.hasUpdated&&this.follow()}disconnectedCallback(){super.disconnectedCallback(),this._detach?.(),this._detach=void 0}follow(){this.hass&&this.isConnected&&(this._detach??=Ce.attach(this.hass,()=>this._tick++))}get home(){return Ce.now}get problem(){return Ce.error?hs(Ce.error):""}},A=class extends Te{getGridOptions(){return{columns:6,min_columns:4,rows:"auto"}}getCardSize(){return 4}at(e,t){return t!==_&&e.data.bars.length>1?e.data.bars.find(i=>i.id===t)?.name??"":""}render(){let{home:e,_config:t}=this;if(!t)return f;let i=e&&Yn(e.data,t.bar);if(!e||!i||this.problem)return this.frame(t.title,"",g`<p class="muted">${this.problem||h("common.loading")}</p>`);if(!("choice"in i)){let{title:o,path:a}=this.heading(e,_);return this.frame(t.title||o,a,g`<p class="muted">${"away"in i?h("card.barAway",{bar:i.away}):h("card.barGone")}</p>`)}let{title:s,path:r}=this.heading(e,i.choice);return this.frame(t.title||s,r,this.body(e,i.choice))}frame(e,t,i){return g`<ha-card>
      ${e?g`<h2>${t?g`<a href=${t} @click=${s=>T(s,t)}>${e}</a>`:e}</h2>`:f}
      ${i}
    </ha-card>`}more(e,t){return e?g`<a class="more" href=${t} @click=${i=>T(i,t)}>${h("card.more",{count:e})}</a>`:f}static{this.styles=S`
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
  `}},Me=S`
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
`,L=class extends Te{change(e,t){let i={...this._config,[e]:t};(t===void 0||t==="")&&delete i[e],this._config=i,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:i},bubbles:!0,composed:!0}))}check(e,t,i=!0){return g`<label class="check">
      <input type="checkbox" .checked=${this._config[e]??i}
        @change=${s=>{let r=s.target.checked;this.change(e,r===i?void 0:r)}} />
      <span>${h(t)}</span>
    </label>`}select(e,t,i){let s=this._config[e]??"",r=i.some(([o])=>o===s)?i:[...i,[s,h("card.gone")]];return g`<label>${h(t)}
      <select @change=${o=>this.change(e,o.target.value)}>
        ${r.map(([o,a])=>g`<option value=${o} ?selected=${o===s}>${a}</option>`)}
      </select>
    </label>`}rows(e){return g`<label>${h("card.rows")}
      <input type="number" inputmode="numeric" min="1" max="200" .value=${String(this._config[e]??"")} @change=${t=>{let i=Math.floor(Number(t.target.value));this.change(e,i>0?i:void 0)}} />
      <span class="hint">${h("card.rowsHint")}</span>
    </label>`}render(){let{home:e,_config:t}=this;if(!t)return f;if(!e||this.problem)return g`<p class="hint">${this.problem||h("common.loading")}</p>`;let i=e.data.bars.map(s=>[s.id,s.away?`${s.name} (${h("settings.away").toLocaleLowerCase(v())})`:s.name]);return g`
      ${this.fields(e)}
      ${i.length>1||t.bar?this.select("bar","card.bar",[["",h("tonight.all")],...i]):f}
      <label>${h("card.title")}
        <input type="text" maxlength="80" .value=${t.title??""} @input=${s=>this.change("title",s.target.value)} />
        <span class="hint">${h("card.titleHint")}</span>
      </label>
    `}static{this.styles=S`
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
  `}};function O(n,e,t){let i=window.customCards??=[];i.some(s=>s.type===n)||i.push({type:n,get name(){return h(e)},get description(){return h(t)},preview:!0,documentationURL:"https://github.com/viktr68/ha-swizzle#dashboard-cards"})}function $(n,e){customElements.get(n)||customElements.define(n,e)}var V={half:75,height:245},ui={rocks:{bowl:[[40,85],[36,0]],level:52},double_rocks:{bowl:[[46,98],[41,0]],level:62},highball:{bowl:[[34,142],[31,0]],level:116},collins:{bowl:[[30,165],[29,0]],level:138},coupe:{bowl:[[49,142],[47,124],[34,106],[15,98],[3,94]],round:!0,foot:36,level:128},nick_nora:{bowl:[[31,150],[34,128],[31,106],[17,90],[3,84]],round:!0,foot:33,level:132},cocktail:{bowl:[[56,165],[3,106]],foot:38,level:152},shot:{bowl:[[24,62],[18,0]],level:48},julep_cup:{bowl:[[42,105],[33,0]],level:92,bands:[99,6]},copper_mug:{bowl:[[41,98],[44,60],[42,12],[36,0]],round:!0,handle:[82,22,28],level:84},hurricane:{bowl:[[38,205],[32,172],[27,140],[35,96],[30,52],[9,30],[5,20]],round:!0,foot:34,level:176},tiki_mug:{bowl:[[36,160],[38,120],[35,80],[38,40],[35,0]],round:!0,level:145,bands:[122,82,40]},punch_cup:{bowl:[[42,68],[42,40],[32,12],[22,0]],round:!0,handle:[56,20,22],level:52},heatproof:{bowl:[[38,150],[38,100],[32,62],[14,42],[6,34]],round:!0,foot:33,handle:[126,66,26],level:128},coffee_mug:{bowl:[[41,96],[40,0]],handle:[80,20,28],level:80},snifter:{bowl:[[29,135],[41,104],[50,70],[38,40],[14,26],[4,22]],round:!0,foot:34,level:66},whisky_nosing:{bowl:[[22,118],[24,92],[33,56],[28,32],[12,20],[9,14]],round:!0,foot:24,level:50},pint:{bowl:[[44,150],[31,0]],level:134},pilsner:{bowl:[[36,215],[31,150],[24,80],[14,26],[10,14]],round:!0,foot:32,level:188},lager:{bowl:[[35,170],[31,60],[29,0]],round:!0,level:150},mug:{bowl:[[44,145],[46,0]],handle:[120,30,28],level:122,bands:[16]},wheat_beer:{bowl:[[38,238],[41,200],[35,130],[27,62],[29,20],[33,0]],round:!0,level:206},tulip:{bowl:[[41,175],[35,152],[44,110],[36,74],[13,56],[4,50]],round:!0,foot:36,level:142},goblet:{bowl:[[50,175],[54,140],[46,100],[22,76],[6,68]],round:!0,foot:39,level:156},stange:{bowl:[[25,172],[24,0]],level:152},ipa:{bowl:[[31,192],[41,150],[36,108],[24,78],[26,60],[23,44],[25,26],[28,0]],round:!0,level:158,bands:[60,26]},all_purpose:{bowl:[[33,212],[42,168],[39,132],[20,106],[3,98]],round:!0,foot:36,level:146},large_red:{bowl:[[35,238],[47,180],[45,140],[24,110],[3,100]],round:!0,foot:40,level:150},wide_red:{bowl:[[36,228],[50,186],[57,152],[38,114],[3,98]],round:!0,foot:41,level:142},small_white:{bowl:[[29,200],[36,160],[32,126],[16,106],[3,98]],round:!0,foot:33,level:142},wide_white:{bowl:[[41,202],[49,164],[45,130],[24,106],[3,98]],round:!0,foot:38,level:142},flute:{bowl:[[25,232],[28,180],[23,128],[10,100],[3,92]],round:!0,foot:32,level:208},sparkling_tulip:{bowl:[[24,238],[35,190],[30,140],[12,106],[3,96]],round:!0,foot:34,level:194},dessert_wine:{bowl:[[25,165],[32,134],[28,106],[13,90],[3,84]],round:!0,foot:30,level:122},port:{bowl:[[22,155],[30,122],[27,98],[13,82],[3,76]],round:!0,foot:29,level:112},sherry:{bowl:[[18,162],[26,118],[23,94],[11,78],[3,72]],round:!0,foot:27,level:114}},ue=n=>Math.round(n*10)/10,di=10;function us({bowl:n,round:e}){if(!e)return[...n];let t=n.slice(1).map(([o,a],l)=>Math.hypot(o-n[l][0],a-n[l][1])),i=t.map((o,a)=>[0,1].map(l=>(n[a+1][l]-n[a][l])/o)),s=n.map((o,a)=>{let[l,u]=[i[a-1],i[a]];return!l||!u?l??u:[0,1].map(c=>(l[c]*t[a]+u[c]*t[a-1])/(t[a-1]+t[a]))}),r=[n[0]];return t.forEach((o,a)=>{for(let l=1;l<=di;l++){let u=l/di,c=d=>(2*u**3-3*u**2+1)*n[a][d]+(u**3-2*u**2+u)*o*s[a][d]+(3*u**2-2*u**3)*n[a+1][d]+(u**3-u**2)*o*s[a+1][d];r.push([Math.max(0,c(0)),c(1)])}}),r}function st(n,e){let t=n.findIndex(([,a])=>a<=e);if(t<=0)return n;let[[i,s],[r,o]]=[n[t-1],n[t]];return[[i+(r-i)*(s-e)/(s-o||1),e],...n.slice(t)]}var hi=n=>[...n,...n.slice().reverse().map(([e,t])=>[-e,t])].map(([e,t],i)=>`${i?"L":"M"}${ue(e)} ${ue(V.height-t)}`).join("");function ci(n){let e=us(n),t=o=>ue(V.height-o),[i]=e[0],s=e[e.length-1],r=`${hi(e)}M${-i} ${t(e[0][1])}H${i}`;if(n.foot&&(r+=`M0 ${t(s[1])}V${t(5)}M${-n.foot} ${t(1)}Q0 ${t(8)} ${n.foot} ${t(1)}Z`),n.handle){let[o,a,l]=n.handle,u=c=>ue(st(e,c)[0][0]);r+=`M${u(o)} ${t(o)}C${u(o)+l*1.3} ${t(o)} ${u(a)+l*1.3} ${t(a)} ${u(a)} ${t(a)}`}for(let o of n.bands??[]){let a=ue(st(e,o)[0][0]);r+=`M${-a} ${t(o)}H${a}`}return{drink:`${hi(st(e,n.level))}Z`,glass:r}}function Pe(n,e){let t=ui[n??""];if(!t)return f;let{drink:i,glass:s}=ci(t);return g`<svg class="glass" aria-hidden="true" height=${e} width=${e*V.half*2/V.height} viewBox=${`${-V.half} -3 ${V.half*2} ${V.height+6}`}>
    ${Un`<path d=${i} fill="var(--primary-color)" fill-opacity="0.35" />
    <path d=${s} fill="none" stroke="currentColor" stroke-width=${e<80?4:2.5} stroke-linejoin="round" stroke-linecap="round" />`}
  </svg>`}var cs="/api/swizzle/photos",ps=24*3600,gs=12*3600*1e3,rt=new Map;function ms(n,e,t){let i=`${cs}/${e}${t?"/thumb":""}`,s=rt.get(i);if(s&&Date.now()-s.at<gs)return s.url;let r=n.callWS({type:"auth/sign_path",path:i,expires:ps}).then(o=>o.path);return r.catch(()=>rt.delete(i)),rt.set(i,{at:Date.now(),url:r}),r}var ot=class extends H{constructor(){super(...arguments);this.photoId="";this.small=!0;this._src="";this._of=""}static{this.properties={hass:{attribute:!1},photoId:{attribute:!1},small:{attribute:!1},_src:{state:!0}}}willUpdate(){let t=`${this.photoId}/${this.small}`;t!==this._of&&(this._of=t,this._src="",ms(this.hass,this.photoId,this.small).then(i=>{t===this._of&&(this._src=i)},()=>{}))}render(){return this._src?g`<img src=${this._src} alt="" />`:f}static{this.styles=S`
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
  `}};$("swizzle-photo",ot);function ce(n,e,t,i){return g`<span class="pic">${e?g`<swizzle-photo .hass=${n} .photoId=${e}></swizzle-photo>`:Pe(t,i)}</span>`}var at=class extends A{static{this.getConfigElement=()=>document.createElement("swizzle-tonight-card-editor")}static{this.getStubConfig=()=>({})}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:4,rows:"auto"}}heading(e,t){let i=this.at(e,t);return{title:i?`${h("nav.tonight")} \xB7 ${i}`:h("nav.tonight"),path:x("tonight")}}body(e,t){let{book:i,ready:s}=e,r=i.drinks.filter(c=>!c.hidden&&!c.off_menu&&["ready","swap"].includes(s.drink(c,t).match.state)),{shown:o,more:a}=j(r,this._config.rows),l=this._config.view==="tiles",u=U(this._config.show_served)?s.served(t).map(({group:c,items:d})=>({group:c,items:d.filter(m=>!m.fetch&&!m.off)})).filter(c=>c.items.length):[];return g`
      ${o.length?g`<div class=${l?"tiles":"rows"}>${o.map(c=>this.drink(e,c,t,l))}</div>`:g`<p class="muted">${h("card.nothingReady")}</p>`}
      ${this.more(a,x("tonight"))}
      ${u.map(({group:c,items:d})=>g`<h3>${h(`served.${c}`)}</h3>
        <p>${d.map((m,b)=>g`${b?", ":""}${m.name}`)}</p>`)}
    `}drink({book:e,catalog:t,ready:i},s,r,o){let{version:a,bars:l,match:u}=i.drink(s,r),c=x("drinks","drink",s.id),d=r===_&&i.used.length>1?E(l.map(b=>b.name)):"",m=a.lines.map(b=>t.inline(b.ingredient_id)).join(", ");return g`<a class=${o?"tile":"row"} href=${c} @click=${b=>T(b,c)}>
      ${ce(this.hass,e.cover(s,a),a.glass,o?84:48)}
      <span class="what">
        <span>${s.name}</span>
        <span class="muted">${m.charAt(0).toLocaleUpperCase(v())+m.slice(1)}</span>
        ${u.swaps.length?g`<span class="muted">${h("swap.with",{list:i.swaps(u.swaps)})}</span>`:f}
        ${d?g`<span class="muted">${d}</span>`:f}
      </span>
    </a>`}static{this.styles=[A.styles,Me]}},lt=class extends L{fields(){return g`
      ${this.select("view","card.view",[["",h("card.viewList")],["tiles",h("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_served","card.showServed")}
    `}};$("swizzle-tonight-card",at);$("swizzle-tonight-card-editor",lt);O("swizzle-tonight-card","card.tonightName","card.tonightAbout");var fs={past:"card.nothingPast",out:"card.nothingOut",low:"card.nothingLow"},dt=class extends A{static{this.getConfigElement=()=>document.createElement("swizzle-bar-card-editor")}static{this.getStubConfig=()=>({})}heading(e,t){return{title:this.at(e,t)||h("nav.bar"),path:x("bar")}}body(e,t){let i=Jn.filter(r=>U(this._config[`show_${r}`])),s=i.map(r=>({status:r,items:Xn(e.data,t,r)})).filter(r=>r.items.length);return s.length?g`${s.map(({status:r,items:o})=>this.section(e,t,r,o))}`:g`<p class="muted">${h(i.length===1?fs[i[0]]:i.length===2&&!i.includes("past")?"card.nothingWrong":"card.nothingAtAll")}</p>`}section({data:e,catalog:t},i,s,r){let o=i===_&&P(e).length>1,a=r.map(c=>({item:c,name:C(c,t)})).sort((c,d)=>c.name.localeCompare(d.name,v())),{shown:l,more:u}=j(a,this._config.rows);return g`<h3>${h(s==="past"?"fresh.pastTitle":`bar.${s}`)} · ${r.length}</h3>
      <div class="rows">
        ${l.map(({item:c,name:d})=>{let m=x("bar","item",c.id),b=o?e.bars.find(N=>N.id===c.bar_id)?.name??h("common.shared"):"",z=[c.label?t.name(c.ingredient_id):"",s==="past"?he(c,e.fresh[c.id],t):"",b].filter(Boolean).join(" \xB7 ");return g`<a class="row" href=${m} @click=${N=>T(N,m)}>
            <span class="what"><span>${d}</span>${z?g`<span class="muted">${z}</span>`:f}</span>
          </a>`})}
      </div>
      ${this.more(u,x(s==="out"?"shopping":"bar"))}`}},ht=class extends L{fields(){return g`${this.check("show_past","card.showPast")} ${this.check("show_out","card.showOut")} ${this.check("show_low","card.showLow")} ${this.rows("rows")}`}};$("swizzle-bar-card",dt);$("swizzle-bar-card-editor",ht);O("swizzle-bar-card","card.barName","card.barAbout");function pi(n,{item:e,drinks:t},i,s){let{data:r,catalog:o}=n,a=x("bar","item",e.id),l=C(e,o),u=i===_&&P(r).length>1?r.bars.find(d=>d.id===e.bar_id)?.name??h("common.shared"):"",c=[e.label?o.name(e.ingredient_id):"",he(e,r.fresh[e.id],o),u].filter(Boolean).join(" \xB7 ");return g`<div class="use">
    <span class="what">
      <a class="thing" href=${a} @click=${d=>T(d,a)}><span>${l}</span><span class="muted">${c}</span></a>
      ${t.length?g`<span class="for">${h("fresh.for")} ${t.map((d,m)=>g`${m?", ":""}${ws(n,d)}`)}</span>`:f}
    </span>
    ${s?g`<button class="icon" title=${h("fresh.dismiss")} aria-label=${`${h("fresh.dismiss")}: ${l}`} @click=${()=>s(e)}><ha-icon icon="mdi:close"></ha-icon></button>`:f}
  </div>`}function ws({book:n,ready:e},{version:t,match:i}){let s=x("drinks","drink",t.drink_id),r=[i.fetch.length?h("fresh.fetch"):"",i.swaps.length?e.swaps(i.swaps):""].filter(Boolean).join(", ");return g`<a href=${s} @click=${o=>T(o,s)}>${n.drink(t.drink_id).name}</a>${r?g` <span class="muted">(${r})</span>`:f}`}var gi=S`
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
`;var ut=class extends A{static{this.getConfigElement=()=>document.createElement("swizzle-first-card-editor")}static{this.getStubConfig=()=>({})}heading(e,t){let i=this.at(e,t);return{title:i?`${h("fresh.title")} \xB7 ${i}`:h("fresh.title"),path:x("tonight")}}body(e,t){let{shown:i,more:s}=j(e.ready.first(t),this._config.rows);return i.length?g`<div class="rows">${i.map(r=>pi(e,r,t))}</div>
      ${this.more(s,x("tonight"))}`:g`<p class="muted">${h("fresh.none")}</p>`}static{this.styles=[A.styles,gi,S`
      .rows {
        row-gap: 4px;
      }
      .use {
        align-items: flex-start;
      }
    `]}},ct=class extends L{fields(){return this.rows("rows")}};$("swizzle-first-card",ut);$("swizzle-first-card-editor",ct);O("swizzle-first-card","card.firstName","card.firstAbout");var bs={ready:"mdi:check-circle",swap:"mdi:swap-horizontal-circle",fetch:"mdi:walk",short:"mdi:cart-outline"};function mi({ready:n},e,t){return g`<span class="state ${e.match.state}"><ha-icon icon=${bs[e.match.state]}></ha-icon><span>${n.text(e,t)}</span></span>`}function fi({ready:n},{match:e}){let t=n.past(e.past);return t?g`<span class="state past"><ha-icon icon="mdi:clock-alert-outline"></ha-icon><span>${t}</span></span>`:f}var wi=S`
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
`,Td=S`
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
`;function pt(n,e,t,i=1,s){return n.map((r,o)=>{let a=s?.found[o],l=Se(r,t,i),u=[r.how?h(`how.${r.how}`):"",e.bottle(r),r.note,r.optional?h("recipe.optional"):""].filter(Boolean);return g`<li>
      <span class="amount">${Z(l)}</span>
      <span class="what">${Ae(r,e.catalog,l.amount)}${u.length?g` <span class="about">${u.join(" \xB7 ")}</span>`:f}
        ${a&&a.how!=="there"?g`<span class="atbar ${a.how}">${s.ready.line(a,r.ingredient_id)}</span>`:f}
        ${a?.past?g`<span class="atbar">${s.ready.past(a.past)}</span>`:f}</span>
    </li>`})}function bi(n,e,t){let i=e.standIn(n.glass);return g`<div class="glassblock">
    ${Pe(n.glass,t)}
    <span>${e.glassName(n.glass,n.glass_text)}</span>
    ${i?g`<span class="about">${h("recipe.standIn",{glass:e.glassName(i)})}</span>`:f}
  </div>`}var Bd=S`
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
`,yi=S`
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
`;var gt=class extends A{static{this.getConfigElement=()=>document.createElement("swizzle-drink-card-editor")}static{this.getStubConfig=()=>({drink:"negroni"})}getCardSize(){return 5}getGridOptions(){return{columns:12,min_columns:6,rows:"auto"}}drink(e){return this._config.drink?e.book.drink(this._config.drink):void 0}heading(e){let t=this.drink(e);return{title:t?.name??h("card.drinkName"),path:t?x("drinks","drink",t.id):x("drinks")}}body(e,t){let{book:i,data:s,ready:r}=e,o=this.drink(e);if(!o)return g`<p class="muted">${h(this._config.drink?"card.drinkGone":"card.drinkPick")}</p>`;let a=o.versions.find(b=>b.id===this._config.version)??o.house,l=r.version(a.id,t),u=s.settings.units,c=x("drinks","make",a.id),d=oi(a,i),m=i.photo(a);return g`
      ${m?g`<swizzle-photo .hass=${this.hass} .photoId=${m} .small=${!1}></swizzle-photo>`:f}
      <div class="top">
        <div class="about-it">
          ${o.versions.length>1?g`<div class="muted">${a.name}</div>`:f}
          ${d?g`<div class="muted">${d}</div>`:f}
          ${mi(e,l,t)}
          ${fi(e,l)}
        </div>
        ${bi(a,i,84)}
      </div>
      ${U(this._config.show_ingredients)?g`<ul class="lines">${pt(a.lines,i,u)}</ul>
            ${a.garnish.length?g`<h3>${h("recipe.garnish")}</h3><ul class="lines">${pt(a.garnish,i,u)}</ul>`:f}`:f}
      ${this._config.show_steps?g`<h3>${h("recipe.steps")}</h3><ol class="steps">${li(a,i,u).map(b=>g`<li>${b}</li>`)}</ol>`:f}
      <a class="make" href=${c} @click=${b=>T(b,c)}>${h("drinks.make")}</a>
    `}static{this.styles=[yi,wi,A.styles,S`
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
    `]}},mt=class extends L{fields({book:e}){let t=e.drinks.filter(s=>!s.hidden||s.id===this._config.drink).sort(F),i=e.drink(this._config.drink??"")?.versions??[];return g`
      ${this.select("drink","card.drink",[["",h("card.drinkNone")],...t.map(s=>[s.id,s.name])])}
      ${i.length>1?this.select("version","card.version",[["",h("card.versionHouse")],...i.map(s=>[s.id,s.name])]):f}
      ${this.check("show_ingredients","card.showIngredients")}
      ${this.check("show_steps","card.showSteps",!1)}
    `}change(e,t){if(e==="drink"&&this._config.version){let{version:i,...s}=this._config;this._config=s}super.change(e,t)}};$("swizzle-drink-card",gt);$("swizzle-drink-card-editor",mt);O("swizzle-drink-card","card.drinkName","card.drinkAbout");var _i="water",ys=["drink","beer","wine","soft","other"],vi=n=>n==="drink"?h("nav.drinks"):h(`served.${n}`),_s={beer_cider:"beer",wine:"wine",fortified_wine:"wine",juice:"soft",mixer:"soft"},vs=n=>_s[n??""]??"other",ks=n=>n.version_id??n.item_id??n.ingredient_id??"";var xs=n=>n.status!=="out"||n.spares>0,Ee=n=>n?.trim().toLocaleLowerCase()??null,Ss=(n,e)=>n.ingredient_id===e.ingredient_id&&n.vintage===e.vintage&&Ee(n.label)===Ee(e.label)&&Ee(n.producer)===Ee(e.producer);function $s({data:n,catalog:e,book:t,ready:i},s,r){let o=ks(s),a=t.version(s.version_id);if(a){let d=t.drink(a.drink_id),m=i.version(a.id,r),b=a===d.house?d.name:i.versionName(a);return{entry:s,key:o,group:"drink",name:b,glass:a.glass,photo:t.cover(d,a),can:m.match.state!=="short",off:d.off_menu,drink:d,version:a,found:m}}let l=n.items.find(d=>d.id===s.item_id);if(l){let d=new Set(i.used.map(M=>M.id)),m=n.items.filter(M=>xs(M)&&(M.bar_id===null||d.has(M.bar_id))&&Ss(M,l)),z=m.some(M=>M.bar_id===null||r===_||M.bar_id===r)?void 0:i.used.find(M=>m.some(Le=>Le.bar_id===M.id)),N=vs(e.get(l.ingredient_id)?.kind);return{entry:s,key:o,group:N,name:C(l,e),glass:l.glass??e.glass(l.ingredient_id),photo:l.photo_ids[0],can:m.length>0,off:l.off_menu,item:l,fetch:z}}if(s.ingredient_id!==_i)return;let c=(r===_?i.used.map(d=>d.id):[r]).some(d=>i.matches.bars[d].served.some(m=>m.item_id===null));return{entry:s,key:o,group:"soft",name:h("served.tapWater"),glass:e.glass(_i)??"highball",can:c,off:!1}}function As(n,e,t,i=!1){let s=e.entries.flatMap(r=>$s(n,r,t)??[]).filter(r=>!i||!r.off);return ys.map(r=>({group:r,things:s.filter(o=>o.group===r)})).filter(({things:r})=>r.length)}var ki=(n,e,t)=>As(n,e,t,!0).map(({group:i,things:s})=>({group:i,things:s.filter(r=>r.can||!e.only_makeable)})).filter(({things:i})=>i.length),xi=(n,e)=>n.version?n.version.lines.map(t=>e.inline(t.ingredient_id)).join(", "):[n.item?.label?e.name(n.item.ingredient_id):"",n.item?.producer].filter(Boolean).join(" \xB7 ");var ph=24*3600*1e3;var ft=class extends A{static{this.getConfigElement=()=>document.createElement("swizzle-menu-card-editor")}static{this.getStubConfig=()=>({})}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:4,rows:"auto"}}menu({data:e}){return e.menus.find(t=>t.id===this._config.menu)}heading(e,t){let i=this.menu(e),s=this.at(e,t);return i?{title:s?`${i.name} \xB7 ${s}`:i.name,path:x("menus","menu",i.id)}:{title:h("card.menuName"),path:x("menus")}}body(e,t){let i=this.menu(e);if(!i)return g`<p class="muted">${h(this._config.menu?"card.menuGone":"card.menuPick")}</p>`;let s=ki(e,i,t);if(!s.length)return g`<p class="muted">${h(i.entries.length?"card.menuEmpty":"menus.empty")}</p>`;let{shown:r,more:o}=j(s.flatMap(({things:l})=>l),this._config.rows),a=this._config.view==="tiles";return g`
      ${s.map(({group:l,things:u})=>{let c=u.filter(d=>r.includes(d));return c.length?g`${s.length>1?g`<h3>${vi(l)}</h3>`:f}
          <div class=${a?"tiles":"rows"}>${c.map(d=>this.thing(e,d,t,a))}</div>`:f})}
      ${this.more(o,x("menus","menu",i.id))}
    `}thing({catalog:e,ready:t},i,s,r){let o=U(this._config.show_ingredients)?xi(i,e):"",a=s===_&&t.used.length>1,l=!i.can||!a?"":i.found?E(i.found.bars.map(m=>m.name)):t.used.find(m=>m.id===i.item?.bar_id)?.name??"",u=i.drink?x("drinks","drink",i.drink.id):i.item?x("bar","item",i.item.id):"",c=`${r?"tile":"row"}${i.can?"":" out"}`,d=g`${ce(this.hass,i.photo,i.glass,r?84:48)}
      <span class="what">
        <span>${i.name}</span>
        ${o?g`<span class="muted">${o.charAt(0).toLocaleUpperCase(v())+o.slice(1)}</span>`:f}
        ${i.can?f:g`<span class="muted now">${h("guest.unavailable")}</span>`}
        ${l?g`<span class="muted">${l}</span>`:f}
      </span>`;return u?g`<a class=${c} href=${u} @click=${m=>T(m,u)}>${d}</a>`:g`<div class=${c}>${d}</div>`}static{this.styles=[A.styles,Me,S`
      .out {
        color: var(--secondary-text-color);
      }
      .out .pic {
        opacity: 0.5;
      }
      .now {
        font-style: italic;
      }
    `]}},wt=class extends L{fields({data:e}){return g`
      ${this.select("menu","card.menu",[["",h("card.menuNone")],...e.menus.map(t=>[t.id,t.name])])}
      ${this.select("view","card.view",[["",h("card.viewList")],["tiles",h("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_ingredients","card.showIngredients")}
    `}};$("swizzle-menu-card",ft);$("swizzle-menu-card-editor",wt);O("swizzle-menu-card","card.menuName","card.menuAbout");var Si=document.documentElement,$i=()=>{He(Si.lang)};new MutationObserver($i).observe(Si,{attributeFilter:["lang"]});$i();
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
