var p={all_purpose:"b62f0bb5",cocktail:"de32c268",coffee_mug:"6b9842df",collins:"138b0057",copper_mug:"083c1fa7",coupe:"65986f2d",dessert_wine:"638f4bbc",double_rocks:"cc4b04e7",flute:"cd54510e",goblet:"660551fb",heatproof:"68806c45",highball:"fa5bf417",hurricane:"9c0eb27e",ipa:"bfdf4104",julep_cup:"31d2547d",lager:"20c007f8",large_red:"10ba60f2",mug:"418d4bf9",nick_nora:"b54589ef",pilsner:"86f2b857",pint:"f1889217",port:"842022c0",punch_cup:"161e3300",rocks:"6b0f9a7b",sherry:"f2943bd7",shot:"7ea334b1",small_white:"03dac184",snifter:"c24107b7",sparkling_tulip:"1727428e",stange:"eae3717d",tiki_mug:"d5211479",tulip:"c167f323",wheat_beer:"26fc5150",whisky_nosing:"5d1c3a8d",wide_red:"1aec4a0c",wide_white:"3c96a880"};var g={"panel-de":"2c20f5485236","panel-en-GB":"70811b0351a7","panel-es":"e0eb5a40f957","panel-fr":"dccfcac85a38","panel-it":"4d8158f0397f","panel-nl":"0f650ff8dcb6","panel-sv":"78d7f8eec271"};await Promise.race([customElements.whenDefined("home-assistant"),new Promise(n=>setTimeout(n,1e4))]);var xt={not_loaded:"Swizzle is not loaded",read_only:"An admin has made you read-only, so you can't change this",not_found:"That no longer exists. Someone may have removed it",name_missing:"Give it a name first",kind_missing:"Choose what kind of ingredient it is",last_bar:"At least one bar has to stay in use",bar_has_items:"Move, share or delete what is in this bar first",ingredient_in_use:"Something still uses this ingredient",under_itself:"An ingredient can't be placed under itself",no_spares:"There are no spares left",same_bar:"It is already there",bad_quantity:"There aren't that many to move",amount_missing:"Say how much of each ingredient",lines_missing:"A recipe needs at least one ingredient",glass_missing:"Choose a glass, or describe it in a few words",riff_of_itself:"A drink can't be a riff on itself",last_version:"This is the drink's only version. Delete the drink instead",want_missing:"Pick a drink, or write what you want to try",not_yours:"You can only change what you logged yourself",in_the_future:"That is in the future. Check the date and time",not_measured:"Only what is poured can be measured: spirits, liqueurs, wine, beer, syrups, juice and mixers",counted:"This is counted in whole ones. Clear the count first to keep track of how much is left in one",size_missing:"Say how big the bottle is first",more_than_full:"That is more than the bottle holds",empty_unknown:"Swizzle doesn't know what the empty bottle weighs yet. Weigh one when it is new, or when it is empty",weight_too_low:"That is less than the empty bottle weighs. Is it the right bottle, and is the scale set to zero?",weight_too_high:"That is more than the bottle weighs when it is full. Is it the right bottle and size?",looks_empty:"That is what the empty bottle weighs. Is it out?",weight_not_full:"A full bottle of this size weighs more than that",weight_too_heavy:"No bottle of this size is that heavy. Check the weight and the size",weights_disagree:"The full and the empty weight don't fit together for a bottle of this size. Check them both",no_scale:"Pick a scale in Settings first",scale_silent:"The scale isn't answering. Check it in Home Assistant",scale_nothing:"The scale shows nothing. Put the bottle on it and try again",photo_unreadable:"That isn't a photo Swizzle can read. Use a JPEG, PNG or WebP",photo_too_big:"That photo is too big",photos_enough:"There is no room for more photos here",no_list:"Pick a shopping list in Settings first",list_gone:"The shopping list picked in Settings no longer exists in Home Assistant. Pick another one",list_silent:"The shopping list isn't answering. Check it in Home Assistant",list_locked:"Nothing can be added to the list picked in Settings. Pick another one",list_failed:"Home Assistant couldn't add to the shopping list. Try again",drink_unknown:"There is no drink called {name}",version_unknown:"Say which version of {drink}: {list}",item_unknown:"There is nothing called {name}",bar_unknown:"There is no bar called {name}",bar_away:"{bar} is put away",which_drink:"{name} could be {list}. Say which",which_bar:"Say which bar: {list}",which_item:"{name} could be {list}. Say which",several_alike:"There are several called {name} there. Use the id of the right one",admins_only:"Only an admin can do this",swap_itself:"An ingredient can't stand in for itself",import_not_ours:"This isn't a file from Swizzle",import_damaged:"This file is damaged or was changed by hand, so nothing was imported",import_newer:"This file comes from a newer version of Swizzle. Update Swizzle here first",import_too_big:"This file is too big",import_unknown_ingredient:"This file uses an ingredient that this version of Swizzle doesn't have: {name}. Update Swizzle and try again",import_loop:"With this file, {name} would be placed under itself. Nothing was imported",import_gone:"It was too long ago that this file was chosen. Choose it again",evening_on:"An evening is already on at this bar. End that one first",evening_overlaps:"Another evening was on at this bar then",evening_backwards:"An evening can't end before it starts",guest_hours:"A guest page lasts 3, 6, 12 or 24 hours",guest_remote_off:"A guest page can use the remote address only once an admin has allowed it in Settings",guest_no_remote:"Home Assistant has no remote address",guest_not_running:"No guest page is running",guest_no_screen:"No screen is showing that code. Codes last 10 minutes; type the one on the screen now",guest_options:"Choose which bar the guest page is for",guest_no_other:"Vitola has no guest page on right now. Start that one first",order_gone:"That order isn't waiting any more. Someone may have dealt with it, or the guest took it back",blind_numbers:"Pick 2 to 4 versions of one drink, or 2 to 8 things that are served as they are",blind_over:"This blind test has been revealed, so its scores can't change",blind_not_yours:"Only the one who set up the blind test can do that",blind_knows:"You set up this blind test, so you know what the numbers are",blind_enough:"No more scores fit in this blind test"},St={whiskey:"Whiskey",bourbon:"Bourbon",rye_whiskey:"Rye whiskey",tennessee_whiskey:"Tennessee whiskey",irish_whiskey:"Irish whiskey",canadian_whisky:"Canadian whisky",japanese_whisky:"Japanese whisky",scotch:"Scotch",blended_scotch:"Blended Scotch",single_malt_scotch:"Single malt Scotch",islay_scotch:"Smoky Islay Scotch",gin:"Gin",london_dry_gin:"London dry gin",plymouth_gin:"Plymouth gin",old_tom_gin:"Old Tom gin",navy_strength_gin:"Navy strength gin",genever:"Genever",vodka:"Vodka",citrus_vodka:"Citrus vodka",vanilla_vodka:"Vanilla vodka",rum:"Rum",white_rum:"White rum",aged_rum:"Aged rum",dark_rum:"Dark rum",jamaican_rum:"Jamaican rum",overproof_rum:"Overproof rum",spiced_rum:"Spiced rum",rhum_agricole:"Rhum agricole",cachaca:"Cacha\xE7a",agave_spirit:"Agave spirit",tequila:"Tequila",blanco_tequila:"Blanco tequila",reposado_tequila:"Reposado tequila",anejo_tequila:"A\xF1ejo tequila",mezcal:"Mezcal",brandy:"Brandy",cognac:"Cognac",armagnac:"Armagnac",pisco:"Pisco",grappa:"Grappa",apple_brandy:"Apple brandy",calvados:"Calvados",fruit_brandy:"Fruit brandy (eau de vie)",kirsch:"Kirsch",aquavit:"Aquavit",absinthe:"Absinthe",pastis:"Pastis",shochu:"Shochu",orange_liqueur:"Orange liqueur",triple_sec:"Triple sec",dry_curacao:"Dry cura\xE7ao",blue_curacao:"Blue cura\xE7ao",cognac_orange_liqueur:"Cognac orange liqueur",bitter_aperitif:"Bitter aperitif",campari:"Campari",aperol:"Aperol",amaro:"Amaro",fernet:"Fernet",cynar:"Cynar",herbal_liqueur:"Herbal liqueur",green_chartreuse:"Green Chartreuse",yellow_chartreuse:"Yellow Chartreuse",benedictine:"B\xE9n\xE9dictine",galliano:"Galliano",drambuie:"Drambuie",licor_43:"Licor 43",jagermeister:"J\xE4germeister",fruit_liqueur:"Fruit liqueur",cherry_liqueur:"Cherry liqueur",maraschino_liqueur:"Maraschino liqueur",creme_de_cassis:"Cr\xE8me de cassis",creme_de_mure:"Cr\xE8me de m\xFBre",raspberry_liqueur:"Raspberry liqueur",peach_liqueur:"Peach liqueur",apricot_liqueur:"Apricot liqueur",melon_liqueur:"Melon liqueur",banana_liqueur:"Banana liqueur",passion_fruit_liqueur:"Passion fruit liqueur",sloe_gin:"Sloe gin",limoncello:"Limoncello",apple_liqueur:"Sour apple liqueur",pimms:"Pimm's No. 1",elderflower_liqueur:"Elderflower liqueur",creme_de_violette:"Cr\xE8me de violette",creme_de_cacao:"Cr\xE8me de cacao",creme_de_menthe:"Cr\xE8me de menthe",coffee_liqueur:"Coffee liqueur",amaretto:"Amaretto",hazelnut_liqueur:"Hazelnut liqueur",ginger_liqueur:"Ginger liqueur",coconut_liqueur:"Coconut liqueur",allspice_dram:"Allspice dram",falernum:"Falernum",swedish_punsch:"Swedish punsch",sambuca:"Sambuca",cream_liqueur:"Cream liqueur",irish_cream:"Irish cream",advocaat:"Advocaat",vermouth:"Vermouth",sweet_vermouth:"Sweet vermouth",dry_vermouth:"Dry vermouth",bianco_vermouth:"Bianco vermouth",aromatized_wine:"Aperitif wine",lillet_blanc:"Lillet Blanc",cocchi_americano:"Cocchi Americano",sherry:"Sherry",fino_sherry:"Fino sherry",amontillado_sherry:"Amontillado sherry",oloroso_sherry:"Oloroso sherry",px_sherry:"Pedro Xim\xE9nez sherry",port:"Port",ruby_port:"Ruby port",tawny_port:"Tawny port",white_port:"White port",madeira:"Madeira",marsala:"Marsala",red_wine:"Red wine",cabernet_sauvignon:"Cabernet Sauvignon",merlot:"Merlot",syrah:"Syrah / Shiraz",rioja:"Rioja",malbec:"Malbec",sangiovese:"Sangiovese (Chianti)",nebbiolo:"Nebbiolo (Barolo)",pinot_noir:"Pinot Noir",gamay:"Gamay (Beaujolais)",white_wine:"White wine",riesling:"Riesling",sauvignon_blanc:"Sauvignon Blanc",chardonnay:"Chardonnay",pinot_grigio:"Pinot Grigio",rose_wine:"Ros\xE9",sparkling_wine:"Sparkling wine",champagne:"Champagne",cremant:"Cr\xE9mant",cava:"Cava",prosecco:"Prosecco",dessert_wine:"Dessert wine",sake:"Sake",mulled_wine:"Mulled wine",alcohol_free_wine:"Alcohol-free wine",alcohol_free_sparkling_wine:"Alcohol-free sparkling wine",beer:"Beer",lager:"Lager",pilsner:"Pilsner",dark_lager:"Dark lager",marzen:"M\xE4rzen",ale:"Ale",pale_ale:"Pale ale",ipa:"IPA",bitter_ale:"Bitter",brown_ale:"Brown ale",kolsch:"K\xF6lsch",altbier:"Altbier",wheat_beer:"Wheat beer",saison:"Saison",belgian_strong_ale:"Belgian strong ale",dubbel:"Dubbel",tripel:"Tripel",quadrupel:"Quadrupel",barley_wine:"Barley wine",sour_beer:"Sour beer",porter:"Porter",stout:"Stout",imperial_stout:"Imperial stout",alcohol_free_beer:"Alcohol-free beer",cider:"Cider",pear_cider:"Pear cider",aromatic_bitters:"Aromatic bitters",orange_bitters:"Orange bitters",peychauds_bitters:"Peychaud's bitters",chocolate_bitters:"Chocolate bitters",celery_bitters:"Celery bitters",grapefruit_bitters:"Grapefruit bitters",simple_syrup:"Simple syrup",rich_simple_syrup:"Rich simple syrup",demerara_syrup:"Demerara syrup",honey_syrup:"Honey syrup",agave_syrup:"Agave syrup",maple_syrup:"Maple syrup",grenadine:"Grenadine",orgeat:"Orgeat",ginger_syrup:"Ginger syrup",cinnamon_syrup:"Cinnamon syrup",vanilla_syrup:"Vanilla syrup",raspberry_syrup:"Raspberry syrup",passion_fruit_syrup:"Passion fruit syrup",elderflower_cordial:"Elderflower cordial",lime_cordial:"Lime cordial",lemon_juice:"Lemon juice",lime_juice:"Lime juice",orange_juice:"Orange juice",grapefruit_juice:"Grapefruit juice",pineapple_juice:"Pineapple juice",cranberry_juice:"Cranberry juice",tomato_juice:"Tomato juice",apple_juice:"Apple juice",pomegranate_juice:"Pomegranate juice",blackcurrant_juice:"Blackcurrant juice",peach_puree:"Peach pur\xE9e",strawberry_puree:"Strawberry pur\xE9e",passion_fruit_puree:"Passion fruit pur\xE9e",soda_water:"Soda water",tonic_water:"Tonic water",ginger_beer:"Ginger beer",ginger_ale:"Ginger ale",cola:"Cola",lemon_lime_soda:"Lemon-lime soda",grapefruit_soda:"Grapefruit soda",root_beer:"Root beer",energy_drink:"Energy drink",still_water:"Bottled still water",sparkling_water:"Sparkling water",coconut_water:"Coconut water",sour_mix:"Sour mix",coffee:"Coffee",espresso:"Espresso",milk_coffee:"Coffee with milk",tea:"Tea",black_tea:"Black tea",smoked_tea:"Smoked tea",green_tea:"Green tea",mate:"Mate",hot_chocolate:"Hot chocolate",lemon:"Lemons",lime:"Limes",orange:"Oranges",grapefruit:"Grapefruit",mint:"Mint",basil:"Basil",rosemary:"Rosemary",thyme:"Thyme",cucumber:"Cucumber",ginger:"Fresh ginger",celery:"Celery",chili:"Chili",pineapple:"Pineapple",strawberry:"Strawberries",raspberry:"Raspberries",blackberry:"Blackberries",blueberry:"Blueberries",apple:"Apples",peach:"Peaches",banana:"Bananas",passion_fruit:"Passion fruit",watermelon:"Watermelon",egg:"Eggs",egg_white:"Egg white",cream:"Cream",milk:"Milk",butter:"Butter",egg_yolk:"Egg yolk",sugar:"Sugar",sugar_cube:"Sugar cubes",demerara_sugar:"Demerara sugar",salt:"Salt",honey:"Honey",vanilla_sugar:"Vanilla sugar",vanilla_extract:"Vanilla extract",orange_flower_water:"Orange flower water",olive:"Olives",olive_brine:"Olive brine",pickle_brine:"Pickle brine",cocktail_cherry:"Cocktail cherries",cocktail_onion:"Cocktail onions",candied_ginger:"Candied ginger",coconut_cream:"Cream of coconut",coconut_milk:"Coconut milk",hot_sauce:"Hot sauce",worcestershire_sauce:"Worcestershire sauce",black_pepper:"Black pepper",celery_salt:"Celery salt",nutmeg:"Nutmeg",cinnamon_stick:"Cinnamon sticks",clove:"Cloves",star_anise:"Star anise",cardamom:"Cardamom pods",bitter_orange_peel:"Dried bitter orange peel",dried_ginger:"Dried ginger",raisin:"Raisins",almond:"Blanched almonds",cocoa_powder:"Cocoa powder",coffee_beans:"Coffee beans",aquafaba:"Aquafaba",water:"Water",hot_water:"Hot water",ice:"Ice",lemon_sorbet:"Lemon sorbet"},$t={one:{lemon:"Lemon",lime:"Lime",orange:"Orange",strawberry:"Strawberry",raspberry:"Raspberry",blackberry:"Blackberry",blueberry:"Blueberry",apple:"Apple",peach:"Peach",banana:"Banana",egg:"Egg",sugar_cube:"Sugar cube",olive:"Olive",cocktail_cherry:"Cocktail cherry",cocktail_onion:"Cocktail onion",cinnamon_stick:"Cinnamon stick",clove:"Clove",coffee_beans:"Coffee bean",celery:"Celery stalk",candied_ginger:"Piece of candied ginger",cardamom:"Cardamom pod",bitter_orange_peel:"Piece of dried bitter orange peel",dried_ginger:"Piece of dried ginger"},capital:["tennessee_whiskey","irish_whiskey","canadian_whisky","japanese_whisky","scotch","london_dry_gin","plymouth_gin","old_tom_gin","campari","aperol","cynar","benedictine","galliano","drambuie","licor_43","jagermeister","pimms","swedish_punsch","irish_cream","lillet_blanc","cocchi_americano","px_sherry","cabernet_sauvignon","merlot","syrah","rioja","malbec","sangiovese","nebbiolo","pinot_noir","gamay","riesling","sauvignon_blanc","chardonnay","pinot_grigio","champagne","jamaican_rum","ipa","marzen","kolsch","belgian_strong_ale","peychauds_bitters","worcestershire_sauce"],drinks:{americano:"Americano",daiquiri:"Daiquiri",dry_martini:"Dry Martini",manhattan:"Manhattan",negroni:"Negroni",boulevardier:"Boulevardier",old_fashioned:"Old Fashioned",sazerac:"Sazerac",whiskey_sour:"Whiskey Sour",sidecar:"Sidecar",margarita:"Margarita",cosmopolitan:"Cosmopolitan",clover_club:"Clover Club",last_word:"Last Word",pisco_sour:"Pisco Sour",penicillin:"Penicillin",bramble:"Bramble",caipirinha:"Caipirinha",mai_tai:"Mai Tai",queens_park_swizzle:"Queen's Park Swizzle",pina_colada:"Pi\xF1a Colada",gin_and_tonic:"Gin and Tonic",tom_collins:"Tom Collins",gin_fizz:"Gin Fizz",mojito:"Mojito",moscow_mule:"Moscow Mule",dark_n_stormy:"Dark 'n' Stormy",cuba_libre:"Cuba Libre",paloma:"Paloma",bloody_mary:"Bloody Mary",mint_julep:"Mint Julep",aperol_spritz:"Aperol Spritz",french_75:"French 75",bellini:"Bellini",espresso_martini:"Espresso Martini",white_russian:"White Russian",irish_coffee:"Irish Coffee",shirley_temple:"Shirley Temple",virgin_mojito:"Virgin Mojito",virgin_mary:"Virgin Mary",alexander:"Alexander",aviation:"Aviation",bees_knees:"Bee's Knees",between_the_sheets:"Between the Sheets",black_russian:"Black Russian",brandy_crusta:"Brandy Crusta",champagne_cocktail:"Champagne Cocktail",chartreuse_swizzle:"Chartreuse Swizzle",corpse_reviver_2:"Corpse Reviver No. 2",fernandito:"Fernandito",french_connection:"French Connection",french_martini:"French Martini",garibaldi:"Garibaldi",gin_basil_smash:"Gin Basil Smash",grasshopper:"Grasshopper",hanky_panky:"Hanky Panky",hemingway_special:"Hemingway Special",horses_neck:"Horse's Neck",jungle_bird:"Jungle Bird",kir:"Kir",lemon_drop:"Lemon Drop",long_island_iced_tea:"Long Island Iced Tea",martinez:"Martinez",mary_pickford:"Mary Pickford",mimosa:"Mimosa",monkey_gland:"Monkey Gland",naked_and_famous:"Naked and Famous",new_york_sour:"New York Sour",old_cuban:"Old Cuban",paper_plane:"Paper Plane",passion_fruit_martini:"Passion Fruit Martini",porto_flip:"Porto Flip",ramos_fizz:"Ramos Gin Fizz",russian_spring_punch:"Russian Spring Punch",rusty_nail:"Rusty Nail",sea_breeze:"Sea Breeze",sex_on_the_beach:"Sex on the Beach",singapore_sling:"Singapore Sling",south_side:"South Side",stinger:"Stinger",suffering_bastard:"Suffering Bastard",tequila_sunrise:"Tequila Sunrise",tipperary:"Tipperary",tommys_margarita:"Tommy's Margarita",vesper:"Vesper",vieux_carre:"Vieux Carr\xE9",white_lady:"White Lady",zombie:"Zombie",amaretto_sour:"Amaretto Sour",b_52:"B-52",dirty_martini:"Dirty Martini",eggnog:"Eggnog",frozen_margarita:"Frozen Margarita",gimlet:"Gimlet",gold_rush:"Gold Rush",hot_toddy:"Hot Toddy",hugo_spritz:"Hugo Spritz",kamikaze:"Kamikaze",kir_royale:"Kir Royale",michelada:"Michelada",negroni_sbagliato:"Negroni Sbagliato",oaxaca_old_fashioned:"Oaxaca Old Fashioned",pimms_cup:"Pimm's Cup",planters_punch:"Planter's Punch",rob_roy:"Rob Roy",sangria:"Sangria",sherry_cobbler:"Sherry Cobbler",strawberry_daiquiri:"Strawberry Daiquiri",whisky_highball:"Whisky Highball",lemon_drop_shot:"Lemon Drop Shot",tequila_salt_lime:"Tequila with Salt and Lime",tequila_slammer:"Tequila Slammer",jagerbomb:"J\xE4gerbomb",baby_guinness:"Baby Guinness",green_tea_shot:"Green Tea Shot",pickleback:"Pickleback",washington_apple:"Washington Apple",mind_eraser:"Mind Eraser",chocolate_cake_shot:"Chocolate Cake Shot",boilermaker:"Boilermaker",hot_shot:"Hot Shot",kopstootje:"Kopstootje",rossini:"Rossini",limoncello_spritz:"Limoncello Spritz",campari_spritz:"Campari Spritz",bicicletta:"Bicicletta",tinto_de_verano:"Tinto de Verano",rebujito:"Rebujito",white_port_and_tonic:"White Port and Tonic",vermouth_and_soda:"Vermouth and Soda",poinsettia:"Poinsettia",sgroppino:"Sgroppino",black_velvet:"Black Velvet",lillet_spritz:"Lillet Spritz",rum_punch:"Rum Punch",mulled_wine:"Mulled Wine",glogg:"Gl\xF6gg",cinderella:"Cinderella",espresso_tonic:"Espresso Tonic",fresh_lime_soda:"Fresh Lime Soda",hot_ginger_and_lemon:"Hot Ginger and Lemon",iced_tea_lemonade:"Iced Tea Lemonade",lemonade:"Lemonade",roy_rogers:"Roy Rogers",virgin_hugo:"Virgin Hugo",virgin_pina_colada:"Virgin Pi\xF1a Colada",virgin_strawberry_daiquiri:"Virgin Strawberry Daiquiri",virgin_bellini:"Virgin Bellini",fruit_punch:"Fruit Punch",virgin_glogg:"Alcohol-free Gl\xF6gg"},versions:{classic:"Classic",fifty_fifty:"Fifty-fifty",perfect:"Perfect (sweet and dry)",rye:"With rye",fresh_lime:"With fresh lime",bucks_fizz:"Buck's Fizz"},sources:{iba:"After the IBA's official recipe",common:"The way it is commonly made"},glasses:{rocks:"Rocks glass",double_rocks:"Double rocks glass",highball:"Highball glass",collins:"Collins glass",coupe:"Coupe",nick_nora:"Nick & Nora glass",cocktail:"Martini glass",shot:"Shot glass",julep_cup:"Julep cup",copper_mug:"Copper mug",hurricane:"Hurricane glass",tiki_mug:"Tiki mug",punch_cup:"Punch cup",heatproof:"Heatproof glass",coffee_mug:"Coffee mug",snifter:"Snifter",whisky_nosing:"Whisky nosing glass",pint:"Pint glass",pilsner:"Pilsner glass",lager:"Straight lager glass",mug:"Beer mug",wheat_beer:"Wheat beer glass",tulip:"Beer tulip",goblet:"Beer goblet",stange:"Small cylinder (stange)",ipa:"IPA glass",all_purpose:"All-purpose wine glass",large_red:"Large red wine glass (Bordeaux)",wide_red:"Wide red wine glass (Burgundy)",small_white:"Small white wine glass",wide_white:"Wide white wine glass",flute:"Flute",sparkling_tulip:"Sparkling wine tulip",dessert_wine:"Dessert wine glass",port:"Port glass",sherry:"Sherry glass (copita)"}};var At={title:"Who may only look",hint:"Those you tick see everything and can log and rate their own drinks, and change nothing else.",nobody:"There is nobody in this Home Assistant but admins.",admins:"Admins can always change everything: {names}",looking:"You can look at everything and log your own drinks. An admin decides who can change the rest."};var zt={title:"Add to the bar",to:"Add to",search:"Search, e.g. gin or limes",addOne:"Add {name}",there:"In the bar",thereOut:"Out",added:"{name} added",details:"Details",staple:"assumed to be at home",noMatch:"Nothing by that name.",own:"Add \u201C{name}\u201D as your own",ownName:"Name",ownUnder:"What is it?",ownPick:"Choose\u2026",ownOther:"{kind}: something else",flavoured:"Flavored",flavouredHint:"Like a pepper vodka. A recipe that asks for {name} then isn't met by it, only one that asks for this.",ownHint:"Choose what it is closest to. A recipe asking for gin is then met by your own gin too."};var Tt={title:"How much is left",hint:"If you want to keep track, say how big the bottle is. Drinks you log then lower what is left.",sizeTitle:"Size",sizeHintCounted:"How big each one is, so that drinks you log take the right number.",size:"Size of the bottle, {unit}",sizeEach:"Size of each, {unit}",unknown:"Not set yet",of:"About {left} of {size}",byEye:"By eye",typed:"Or type it, {unit}",stop:"Stop keeping track",now:"As it is now",nowLeft:"{name}: {amount} left",new:"New, unopened",empty:"Empty",weigh:"Weigh it",which:"What you are weighing",emptyKnown:"The empty bottle weighs {weight}.",emptyWorkedOut:"The empty bottle weighs about {weight}, worked out from a full one.",emptyUnknown:"Weigh the bottle once when it is new, or when it is empty. After that, its weight says how much is left.",grams:"{n} g",ounces:"{n} oz",shownGrams:"What the scale shows, g",shownOunces:"What the scale shows, oz (weight)",read:"Read the scale",looksEmpty:"That is what the empty bottle weighs. Is it out?",markOut:"Mark as out",alike:"Weigh it the same way each time: with or without the cap or pourer.",density:"How heavy it is",densityHint:"Used to turn weight into ml. It holds for all {name}.",perMl:"Grams per ml",densityUsual:"Back to the usual"};var Ct={which:"Which bar",all:"Everything",add:"Add",groupBy:"Group by",byKind:"By kind",byPlace:"By place",noPlace:"No place set",placeGone:"This place no longer exists.",placeEmpty:"Nothing stands here.",have:"Have",low:"Low",out:"Out",statusOf:"How much there is of {name}",spares:{one:"{count} spare",other:"{count} spares"},count:{one:"{count} left",other:"{count} left"},opened:"opened {date}",bestBefore:"best before {date}",sparesLeft:{one:"There is a spare.",other:"There are {count} spares."},openSpare:"Open one",statusSet:"{name}: {status}",emptyTitle:"This bar is empty",emptyText:"Add what you have: bottles, mixers, limes. Tap once for each.",emptyAdd:"Add the first things",awayTitle:"Put away",awayNote:"This bar is put away. What is in it counts nowhere until it is back.",bringBack:"Bring it back",broughtBack:"{name} is back. Check what is still good.",items:{one:"{count} thing",other:"{count} things"},left:"{amount} left"};var Mt={title:"Blind taste tests",one:"Blind taste test",none:"Taste versions of a drink, or a few beers or wines, without knowing which is which.",start:"Set up a blind taste test",startText:"Pour them out of sight and mark the glasses #1, #2 and so on. Only you see what the numbers are until you reveal them, so you don't score.",name:"What to call it",nameHint:"Everyone sees this, so don't give anything away.",barHint:"The guest page at this bar shows the test.",what:"What to taste",versions:"Versions of a drink",items:"Beer, wine and the like",drink:"Drink",pick:"Pick a drink",noVersions:"No drink has more than one version yet. Tweak a recipe first.",noItems:"There have to be at least two things in your bar that are served as they are.",order:"Tap them in the order of the numbers.",shuffle:"Mix the numbers",from:"Choose {least} to {most}.",go:"Start",started:"The blind taste test has started",gone:"This blind taste test is no longer here.",by:"Set up by {name}",yours:"Only you can see this",scored:{one:"{count} has scored",other:"{count} have scored"},waiting:"On now",scoreIt:"Score it",scoreText:"Score each number. You can change your mind until the reveal.",scoreOf:"Your score for {number}",guests:"Guests' scores",guestsText:"Write down what a guest without an account thinks. On their own phones they can do it themselves, when the guest page is on with blind tasting.",guest:"Guest {n}",guestName:"Name, if you like",addGuest:"Write down a score",reveal:"Reveal",revealSure:"Reveal what the numbers are? No score can be changed after that.",revealed:"Revealed {date}",best:"Liked best",notScored:"No score",who:"Who gave what",setHouse:"Set as house version",isHouse:"House version",delete:"Delete the test",deleted:"The blind taste test is deleted"};var Pt={notLoaded:"Swizzle isn't running. Check it under Devices & services.",barAway:"{bar} is put away. What is in it counts nowhere until it is back.",barGone:"The bar this card was for is gone. Pick another one in the card's settings.",gone:"No longer there",more:{one:"and {count} more",other:"and {count} more"},nothingReady:"Nothing can be made right now.",nothingAtAll:"Nothing is out, running low or past its best.",nothingPast:"Nothing is past its best.",nothingWrong:"Nothing is out or running low.",nothingOut:"Nothing has run out.",nothingLow:"Nothing is running low.",tonightName:"Swizzle: Tonight",tonightAbout:"What can be made now, as a list or as a menu for guests",barName:"Swizzle: Bar status",barAbout:"What is out, running low or past its best",firstName:"Swizzle: Use these first",firstAbout:"What is close to past its best, and what to make with it",drinkName:"Swizzle: A drink",drinkAbout:"One recipe, such as the drink of the week",bar:"Bar",title:"Title",titleHint:"Leave empty for the usual one.",rows:"Show at most",rowsHint:"Leave empty to show all.",view:"Show the drinks as",viewList:"A list",viewTiles:"Tiles",showServed:"Show what is served as it is",showPast:"Show what is past its best",showOut:"Show what is out",showLow:"Show what is running low",menuName:"Swizzle: A menu",menuAbout:"One of your menus, with what can be made now",menu:"Menu",menuNone:"Pick a menu",menuPick:"Pick a menu in the card's settings.",menuGone:"This menu is no longer here. Pick another one in the card's settings.",menuEmpty:"Nothing on this menu can be made right now.",drink:"Drink",drinkNone:"Pick a drink",drinkPick:"Pick a drink in the card's settings.",drinkGone:"This drink is no longer here. Pick another one in the card's settings.",version:"Version",versionHouse:"The house version",showIngredients:"Show the ingredients",showSteps:"Show how to make it"};var Et={loading:"Loading\u2026",back:"Back",save:"Save",cancel:"Cancel",undo:"Undo",delete:"Delete",deleteSure:"Delete for good?",keep:"Keep it",none:"None",shared:"Shared by all bars"};var Lt={about:"{what}: {change}",nowOptional:"now optional",notOptional:"no longer optional",noNote:"note removed",anyBottle:"any bottle",from:"Changed from {name}",none:"No difference in the recipe.",compare:"Compare with",nothing:"Nothing"};var Nt={search:"Search a drink, an ingredient or a brand",family:"Kind of drink",allFamilies:"All kinds",occasion:"Occasion",allOccasions:"Any occasion",spirit:"Made on",allSpirits:"Any spirit",add:"New drink",noMatch:"No drink matches.",found:{one:"{count} drink",other:"{count} drinks"},versions:{one:"{count} version",other:"{count} versions"},versionOf:"Version of {name}",with:"With {name}",hidden:{one:"{count} hidden drink",other:"{count} hidden drinks"},gone:"This drink is no longer here.",which:"Versions",house:"house version",setHouse:"Set as house version",houseSet:"{name} is now the house version",alsoCalled:"Also called {names}",riffOf:"A riff on",riffs:"Riffs on it",by:"By {name}",make:"Make",tweak:"New version",editVersion:"Edit version",editDrink:"Edit name and kind",deleteVersion:"Delete this version",deleteDrink:"Delete the drink and its versions",versionDeleted:"{name} deleted",hide:"Hide this drink",show:"Show again",isHidden:"{name} is hidden",hiddenNote:"This drink is hidden from the list.",favourite:"Favorite",favourites:"Favorites",unmade:"Not made yet"};var Rt={newDrink:"New drink",editDrink:"Edit {name}",newVersion:"New version of {name}",basedOn:"Starts from {name}. Change what you like; the original stays as it is.",name:"Name",aliases:"Other names, with commas between",families:"Kind of drink",occasions:"Served as",riffOf:"A riff on",versionName:"Name of this version",versionHint:"e.g. Less sweet",firstVersion:"House",addLine:"Add an ingredient",addGarnish:"Add a garnish",amount:"Amount",unit:"Unit",badAmount:"Write a number, like 22.5 or 3/4",swap:"Swap {name}",more:"More about {name}",remove:"Remove {name}",up:"Move up",how:"What to do with it",optional:"Can be left out",note:"Comment, e.g. chilled",bottle:"Which bottle",anyBottle:"Any",pick:"Which ingredient?",glassText:"Which glass, in your own words",source:"Where it comes from",sourceHint:"A book, a bar, a person",changes:"What you have changed",save:"Save the version",saveDrink:"Save the drink",saved:"{name} saved",readOnly:"Only someone who can edit the bar can change recipes.",howMade:"How {name} was made",howMadeHint:"Change what was different this time. The recipe stays as it is."};var Ht={title:"Evenings",none:"Start an evening when guests come: what you make while it is on is kept together, with photos and ratings.",start:"Start an evening",startHint:"What you make at this bar joins it, until you end it.",past:"Add one that has been",add:"Add",edit:"Edit the evening",gone:"This evening is no longer here.",since:"On since {time}",on:"On now",end:"End the evening",endSure:"End it now?",ended:"{name} is over",started:"The evening has started",name:"What to call it",nameHint:"Leave empty, and it is its date",bar:"Bar",menu:"Menu",noMenu:"No menu",from:"Started",to:"Ended",toHint:"Leave empty while it is on.",notes:"Notes",made:"What was made",madeNone:"Nothing yet. What you make shows here by itself.",count:{one:"{count} logged",other:"{count} logged"},rated:"What everybody thought",photos:"Photos",delete:"Delete the evening",deleteHint:"What was made stays in the log.",deleted:"{name} deleted",partOf:"Part of",guestPage:"Guest page"};var Ot={sour:"Sour",stirred_strong:"Stirred and strong",highball:"Highball",fizz:"Fizz",spritz:"Spritz",tiki:"Tiki",flip:"Flip",punch:"Punch",frozen:"Frozen",creamy:"Creamy and coffee",hot:"Hot",shot:"Shot",non_alcoholic:"Alcohol-free"};var Bt={title:"Backup and files",backupHint:"A copy of everything in Swizzle: bars, bottles, recipes and the log, with the names and ratings of those in the household. Keep it to yourselves.",withPhotos:"With the photos",backup:"Save a backup",import:"Import a file",importHint:"A backup, or a recipe somebody has shared. You see what is in it before anything is written.",importRecipe:"A recipe somebody has shared. You see what is in it before anything is written. A backup can only be put back by an admin.",pick:"Pick a file",reading:"Reading it\u2026",look:"What is in the file",isBackup:"A backup",isRecipe:"A recipe",again:"Something changed here meanwhile. This is what the file would do now.",doImport:"Import",importing:"Importing\u2026",done:"Imported.",nothing:"Everything in it is here already.",onlyDiffers:"There is nothing new in it.",empty:"Your Swizzle is empty, so everything in the file is put back.",new:"This is added",here:{one:"{count} thing is here already, just the same.",other:"{count} things are here already, just the same."},differs:"This is here, but says something else",theirs:"Take the file's",theirsHint:"Unticked, it stays as it is here.",bars:{one:"{count} bar",other:"{count} bars"},items:{one:"{count} thing in the bars",other:"{count} things in the bars"},ingredients:{one:"{count} ingredient of your own",other:"{count} ingredients of your own"},changes:{one:"{count} change to what is built in",other:"{count} changes to what is built in"},drinks:{one:"{count} drink",other:"{count} drinks"},versions:{one:"{count} version",other:"{count} versions"},pours:{one:"{count} entry in the log",other:"{count} entries in the log"},wants:{one:"{count} on the Want to make list",other:"{count} on the Want to make list"},menus:{one:"{count} menu",other:"{count} menus"},evenings:{one:"{count} evening",other:"{count} evenings"},blind_tests:{one:"{count} blind taste test",other:"{count} blind taste tests"},places:"Places: {names}",favourites:{one:"{count} favorite",other:"{count} favorites"},photos:{one:"{count} photo",other:"{count} photos"},missing:{one:"{count} photo isn't in the file and is left out.",other:"{count} photos aren't in the file and are left out."},readOnly:"May only look from now on: {names}",settings:"Settings",set_units:"what recipes are measured in",set_weights:"what is weighed in",set_scale:"the scale",set_shopping_list:"the shopping list",set_shopping_low:"what is offered for the shopping list",set_glass_ml:"how much is in a glass",people:"People who aren't here",peopleHint:"Say who they are here, and their drinks, ratings and favorites follow along.",who:"{name} is",nobody:"Nobody here",newDrink:"{name} is added, with {versions}.",newVersions:"{name} is here already and gets {versions}.",sameName:"You already have another drink called {name}. Both are kept.",newIngredients:"New ingredients: {names}",source:"From: {source}",rating:{one:"Rated {stars} by whoever shared it, once",other:"Rated {stars} on average where it comes from, {count} times"},share:"Share as a file",shareHint:"{version}, as a file another Swizzle can import. Nobody's name is in it, and no photos. Notes and the like only when you tick them.",shareAll:"All versions",shareNotes:"The notes",shareSource:"Where it is from",shareRating:"The rating, without whose it is",shareSave:"Save the file"};var It={title:"Use these first",none:"Nothing needs using up right now.",for:"For",fetch:"fetch something",dismiss:"Not now",dismissed:"{name}: left out until the next buying or opening",isDismissed:"It is left out of Use these first.",undismiss:"Show it there again",pastTitle:"Past its best",past:"Past its best: {reason}",close:"Use it soon: {reason}",one:"{name}, {reason}",opened:"opened {ago}",made:"opened or made {ago}",bought:"bought {ago}",bestBefore:"best before {date}",openedToday:"Opened today",madeToday:"Opened or made today",boughtToday:"Bought today",openedNew:"Opened a new one",keeps:"How long it keeps",keepsFor:"{name}, kept cold and closed",usual:"As Swizzle has it: {days}",itKeeps:"it keeps",ownDays:"A number of days",howMany:"How many days",days:{one:"{count} day",other:"{count} days"},hint:"A hint about taste, not food-safety advice. What the label says goes first."};var Dt={mixed:"Mixed drinks and spirits",beer:"Beer",wine:"Wine"};var Wt={loading:"Loading the menu\u2026",ended:"The guest page has ended",endedText:"Ask your host for a new code.",tvTitle:"Show the menu on this screen",tvText:"Type this code in {app} on your phone: Guest page, under Show it on a TV.",unavailable:"Just ran out",stale:"No contact right now, so this may be out of date.",nothing:"Nothing on the menu right now.",help:"Help me choose",scan:"Scan the code to see this on your phone",close:"Close",skip:"Skip any question you like.",surprise:"Surprise me",another:"Another surprise",near:"Nothing fits every answer. These come closest."};var Ft={title:"Guest page",intro:"Tonight's drinks on a TV and on your guests' own phones. They scan the code and see the menu, with help to choose: no app, account or login. They never see amounts, notes, ratings, the log or people.",menu:"What is on it",makeable:"Whatever can be made",drop:"Leave out what can't be made, instead of marking it",bar:"At which bar",eachBar:"Each bar can have a guest page of its own, with its own code.",isOn:"on",onAt:"On now: {bars}",leaveOut:"Leave out",water:"Water",hours:"Ends by itself after",hoursN:"{hours} hours",offMenuHint:"To keep something off it, open the drink or the bottle and tick \u201CNot on the guest menu\u201D.",address:"Where the link works",atHome:"Only at home",anywhere:"From anywhere",wifi:"Guests must be on a Wi-Fi that reaches Home Assistant. Many guest networks are set up not to, so try the link on yours first.",anywhereText:"The page can be reached from the internet, without a login, by anyone who has the link, until it ends.",start:"Start the guest page",startAgain:"Start again with a new code",confirmAgain:"Start again? The link your guests have now stops working.",running:"The guest page is on",endsAt:"Ends {time}",scan:"Guests scan the code, or open the link.",copyLink:"Copy link",copied:"Copied",copyFailed:"Couldn't copy; select the link and copy it by hand.",openLarge:"Open the large view",end:"End the guest page",confirmEnd:"End the guest page? The link stops working at once.",tvTitle:"Show it on a TV",tvText:"Open this address in the TV's web browser. It shows a code; type it here.",tvCode:"Code on the TV",letIn:"Show the menu",letInDone:"Done. The TV shows the menu in a few seconds.",settingsHint:"Tonight's menu for guests, on a TV and on their own phones, without a login. You start it when guests come.",open:"Open the guest page",more:"What guests can do",orders:"Ask for a drink",ordersHint:"What they ask for comes up in Tonight, with their first name if they give one. Nothing is logged until you say it's made. The names aren't kept.",blind:"Score a blind taste test",blindHint:"The test you set up shows by itself, and the reveal goes up on the large view.",vitola:"Go to Vitola's guest page",vitolaHint:"A link to tonight's cigars, for as long as that page is on.",remoteCheck:"Allow the guest page on the remote address",remoteText:"Off, the link only works at home. On, whoever starts a guest page can choose to let its link work from the internet: anyone who has the link then sees the menu without a login, until the page ends. Only an admin can change this.",proxyText:"If you reach Home Assistant through your own proxy or tunnel, make sure it passes on the visitor's address. Otherwise everyone looks as if they were at home, and the link works from the internet even when this is off.",noRemote:"Home Assistant has no remote address set, so there is nothing to use yet."};var Gt={beer:"Beer",wine:"Wine",soft:"Alcohol-free",other:"As it is",strength:"{percent}%",about:"about {percent}%",noAlcohol:"Alcohol-free",alcohol:"With or without alcohol?",with:"With",without:"Without",strong:"How strong?",light:"Light",medium:"In between",full:"Strong",what:"What do you feel like?",kind_sour:"Something sour",kind_fizzy:"Something fizzy",kind_strong:"Stirred and strong",kind_fruity:"Fruity and tropical",kind_creamy:"Something creamy",kind_hot:"Something hot",kind_welcome:"A welcome drink",kind_beer:"A beer",kind_wine:"A glass of wine",kind_soft:"A soft drink",kind_other:"Something neat",like:"I'd like this one",name:"Your first name, if you like",ask:"Ask for it",cancel:"Cancel",asked:"Your host has been told.",yours:"You asked for",something:"Something from the menu",waiting:"Waiting",ready:"Ready",declined:"Not this time",takeBack:"Never mind",order_wait:"Three are waiting already. Ask again when one of them is done.",order_enough:"That is as much as one phone can ask for tonight.",order_full:"There is a lot waiting right now. Try again in a while.",order_out:"That one has just run out.",failed:"That didn't get through. Try again.",scanOrder:"Scan the code to see this on your phone and ask for what you'd like",vitola:"Tonight's cigars",blind:"Blind taste test",blindText:"What do you think of each? You can change your mind until the reveal.",blindScan:"Scan the code and score them on your phone.",stars:"{n} stars",notScored:"No score",unscore:"Take away the score for",saved:"Saved",scored:{one:"{count} has scored",other:"{count} have scored"},scores:{one:"{count} score",other:"{count} scores"},yourScore:"you: {n}",best:"Liked best",blind_over:"The reveal has been, so scores can't be changed any more.",blind_enough:"No more phones can join. Ask your host to write down your scores."};var Ut={none:"Goes in with the rest",muddle:"Muddled",float:"Floated on top",rim:"On the rim of the glass",drop:"Dropped in, in a shot glass",beside:"Served beside the drink"};var Vt={none:"No ice in the glass",cubes:"Ice cubes",one_large:"One large ice cube",crushed:"Crushed ice"};var jt={gone:"This is no longer in the bar.",label:"Name on the label",labelHint:"e.g. Absolut",producer:"Producer",vintage:"Vintage",ingredient:"What it is",status:"How much there is",spares:"Unopened spares",count:"How many",countHint:"Leave empty if you don't count them",place:"Place",bought:"Bought or made",opened:"Opened",bestBefore:"Best before",abv:"Strength, %",serve:"Served as it is",serveHint:"Like a beer, a glass of wine or a cola. It can still go into a drink.",notes:"Notes",saved:"Saved",move:"Move",moveTo:"Move to",moveHow:"How much of it",moveAll:"All of it",moveSpares:{one:"{count} spare",other:"{count} spares"},moveCount:{one:"{count} of them",other:"{count} of them"},moved:"{name} moved to {bar}",nowShared:"{name} is shared by all bars",deleteHint:"If it has only run out, mark it as out instead.",deleted:"{name} deleted",glass:"Glass",glassAuto:"As usual for it: {glass}",glassEvery:"For all {name}, not only this one"};var qt={spirit:"Spirits",liqueur:"Liqueurs",fortified_wine:"Fortified wine",wine:"Wine",beer_cider:"Beer and cider",bitters:"Bitters",syrup:"Syrups",juice:"Juices",mixer:"Mixers",fresh:"Fruit and herbs",dairy_egg:"Dairy and eggs",pantry:"Pantry",other:"Other"};var Kt={title:"Labels",hint:"Stick a label on a bottle, a shelf or a bar. Scan it with a phone, and its page in Swizzle opens.",safe:"Scanning only opens a page. A label holds an address and nothing secret, and whoever scans it has to be signed in to Home Assistant.",open:"Make labels",make:"Make a label",opens:"The code opens",app:"The Home Assistant app",web:"A web address",appHint:"For phones with the Home Assistant app. It works at home and away, also if your address changes.",webHint:"Opens in the phone's browser. If the address changes, make the labels again.",address:"Address",here:"The one open now",home:"At home",away:"From outside",size:"Size",small:"Small",medium:"Medium",large:"Large",what:"What to label",all:"All",none:"None",chosen:{one:"{count} chosen",other:"{count} chosen"},nothing:"Choose something above, and its label shows here.",count:{one:"{count} label",other:"{count} labels"},cut:"Print at full size (100%), and cut along the lines.",tooMany:"There are too many labels for one image. Choose fewer, or print them.",link:"Link",copy:"Copy the link",copied:"The link is copied",copyFailed:"The link couldn't be copied. Select it and copy it yourself.",tags:"NFC tags",tagsHint:"Say what each of Home Assistant's tags is on. A phone that scans one gets a notification that opens the page.",tagsHow:"Tags are added in the Home Assistant app, under Settings \u2192 Tags.",tagsWrite:"An app that writes NFC tags can also put a label's link on a tag. Then the page opens without a notification.",tagsNone:"Home Assistant has no tags yet.",tagsOff:"Tags aren't turned on in this Home Assistant.",tagsAgain:"Look again",tagOn:"What it is on",tagNothing:"Nothing",tagNotify:"Send the notification",tagSaved:"{name} is saved"};var Yt={title:"More like this",filter:"Something like\u2026",any:"Like any drink",like:"Like {name}",base:"Also on {name}",with:"Also with {names}",tastes:"Tastes: {tastes}",onHand:"What you have at home."};var Jt={emptyTitle:"Nothing in the log yet",emptyText:"Tap Made it when you have made a drink, and it shows here.",what:"What",everything:"Everything",allDrinks:"All drinks",allServed:"Everything served as it is",who:"Made by",anyone:"Anyone",rating:"Rating",anyRating:"Any rating",stars:"{n} stars",andUp:"{n} stars and up",unrated:"Not rated by you",found:"{count} in the log",noMatch:"Nothing in the log matches.",more:"Show more",today:"Today",yesterday:"Yesterday",someone:"someone",drinks:{one:"{count} drink",other:"{count} drinks"},glasses:{one:"{count} glass",other:"{count} glasses"},bottles:{one:"{count} bottle or can",other:"{count} bottles or cans"},forWhom:"for {name}",changed:"made differently",madeIt:"Made it",log:"Log",logGlass:"Log a glass",logBottle:"Log a bottle or can",logGlassOf:"Log a glass of {name}",logBottleOf:"Log a bottle or can of {name}",logged:"{name} is in the log",deleted:"{name} is out of the log",gone:"This is no longer in the log.",yourRating:"Your rating",notRated:"not rated",unrate:"Remove your rating",for:"Who it was for",forHint:"e.g. a guest",when:"When",howManyDrinks:"How many drinks",howMany:"How many",serving:"Served as",glass:"A glass",bottle:"A bottle or can",version:"Which version",where:"At which bar",asRecipe:"Made as the recipe says",differently:"Made differently",differentlyHint:"Changed something this time? Write it down, and it can become a version of its own.",addChanges:"I made it differently",editChanges:"Edit what was different",noChanges:"It was as the recipe says",keep:"Save as a new version",took:"Taken from the bar",whole:{one:"{count} whole",other:"{count} whole"},deleteHint:"Deleting this puts back what it took from the bar.",past:"In the log",times:{one:"Logged {count} time",other:"Logged {count} times"},ratings:{one:"{count} rating",other:"{count} ratings"},showAll:"Show all"};var Xt={squeeze:"squeeze {from}",equal_parts:"make it: equal parts {from}",two_to_one:"make it: two parts {a} to one part {b}",blend:"blend {from} until smooth",separate:"take the white from {from}",spoon:"a teaspoon of {from} does the same",other:"make it from {from}"};var Qt={title:"Make",times:"How many times the recipe",total:{one:"Makes {count} drink",other:"Makes {count} drinks"},optional:"{name} (optional)",warm:"Warm the glass with hot water, then empty it.",chill:"Chill the glass.",rim:"Moisten the rim of the glass and dip it in {list}.",rinse:"Rinse the glass with {list} and pour out what is left.",muddleGlass:"Muddle {list} gently in the glass.",muddleMixing:"Muddle {list} in the mixing glass.",muddleShaker:"Muddle {list} in the shaker.",add:"Add {list}.",pour:"Pour {list} into the glass.",fill_cubes:"Fill the glass with ice.",fill_one_large:"Put one large ice cube in the glass.",fill_crushed:"Fill the glass with crushed ice.",swizzle:"Fill the glass with ice and swizzle until it frosts on the outside.",swizzleCrushed:"Fill the glass with crushed ice and swizzle until it frosts on the outside.",top:"Top up with {list}.",stirGently:"Stir gently.",shake:"Shake {list} with ice until the shaker is cold.",dryShake:"Shake {list} hard without ice.",shakeAgain:"Add ice and shake again until the shaker is cold.",stir:"Stir {list} with ice until cold.",throw:"Pour {list} with ice back and forth between two shakers until cold.",blend:"Blend {list} with ice until smooth.",pourOut:"Pour into the glass.",strain_none:"Strain into the glass.",strain_cubes:"Fill the glass with fresh ice and strain into it.",strain_one_large:"Strain into the glass over one large ice cube.",strain_crushed:"Fill the glass with crushed ice and strain into it.",float:"Float {list} on top: pour it slowly over the back of a spoon.",drop:"Pour {list} into a shot glass and drop it into the drink, glass and all.",beside:"Serve {list} beside it.",heat:"Heat {list} gently in a pot until it steams. Do not let it boil.",steep:"Take the pot off the heat and let it stand for a while, then strain.",bowl:"Mix {list} in a bowl or a jug.",bowlTop:"Add {list} just before serving.",serveMany:"Serve in the glasses.",serveManyIce:"Serve in glasses filled with ice.",garnish:"Garnish with {list}."};var Zt={title:"Menus",none:"A menu is a list of drinks, beers and wines for guests: on their phones, on a TV, on a dashboard or on paper.",add:"New menu",count:{one:"{count} thing on it",other:"{count} things on it"},makeable:"{n} of {all} can be made now",gone:"This menu is no longer here.",empty:"There is nothing on this menu yet.",edit:"Edit",offNow:"Not on the guest menu, so guests don't see it",out:"Out",fetch:"Fetch it from {bar}",there:"Ready",name:"What the menu is called",nameHint:"e.g. Summer evening",bar:"For which bar",anyBar:"Any bar",barHint:"Its page, a guest page, an evening and a new card start with this bar. You can pick another each time.",what:"What is on it",search:"Add a drink, a beer or a wine",noMatch:"Nothing matches.",addOne:"Add {name}",remove:"Take away {name}",up:"Move {name} up",down:"Move {name} down",version:"Version of {name}",onlyMakeable:"Show guests only what can be made now",onlyMakeableHint:"Unticked, what can't be made is still on the menu, marked as out.",notes:"Notes for yourselves",notesHint:"Guests never see them.",delete:"Delete the menu",deleted:"{name} deleted",saved:"Saved",forGuests:"For guests",forGuestsHint:"What it takes if everybody has one of each. Change a number to have more of one and less of another. Nothing is saved.",guests:"How many guests",howMany:"How many {name}",atBar:"At which bar",takes:"What it takes",nothing:"Nothing to make.",have_there:"You have it",have_elsewhere:"At another bar",have_little:"Too little",have_buy:"To buy",optional:"can be left out",buyAll:"Add what's missing to the shopping list",offMenu:"Not on the guest menu",offMenuHint:"Left out of everything guests look at: the guest page, the cards and a printed menu.",isOff:"{name} is off the guest menu",isOnAgain:"{name} is on the guest menu again"};var en={shake:"Shaken",stir:"Stirred",build:"Built in the glass",blend:"Blended",muddle:"Muddled in the glass",swizzle:"Swizzled",throw:"Thrown",heat:"Heated in a pot"};var tn={label:"Swizzle sections",tonight:"Tonight",drinks:"Drinks",bar:"Bar",shopping:"Shopping",log:"Log",menus:"Menus",settings:"Settings"};var nn={welcome:"Welcome drinks"};var sn={title:"Guests would like",forWhom:"For {name}",at:"Asked {time}",made:"Made it",served:"Served it",done:"Done",decline:"Not this one",gone:"Something that is no longer here",count:{one:"{count} order from guests",other:"{count} orders from guests"}};var rn={add:"Add a photo",addToDrink:"Add a photo of the drink",addToVersion:"Add a photo of this version",ofVersion:"This photo is of {name}. This version has none of its own.",ofDrink:"This photo is of the drink. This version has none of its own.",delete:"Delete the photo",adding:"Adding\u2026",open:"Open photo {n} of {all}",photo:"Photo",close:"Close"};var on={title:"Print the menu",style:"Style",classic:"Classic",plain:"Plain",heading:"Heading",ingredients:"Ingredients",glass:"Glass",strength:"Strength",drawing:"Drawing of the glass",print:"Print",share:"Share as an image",save:"Save as an image",making:"Making the image\u2026",failed:"The image couldn't be made.",madeHere:"It is made on this device. Nothing is uploaded.",hold:"If it isn't saved, press and hold the image.",inApp:"The Home Assistant app can't print. Save it as an image, or open Swizzle in a web browser.",card:"Recipe card",cardHint:"The recipe as an image, to send to a friend.",look:"Colors",light:"Light",dark:"Dark",picture:"Picture",photo:"Photo",drawn:"Drawing of the glass",also:"Also show",tickVersion:"What the version is called"};var an={ready:"Ready",readyAt:"Ready at {bars}",fetch:"Fetch {list}",fetchAt:"At {bar}: fetch {list}",from:"{names} from {bar}",fetchFrom:"fetch from {bar}",short:{one:"Missing: {list}",other:"Missing {count}: {list}"},missing:"not at home",missingBuy:"not at home: buy {name}",haveIt:"Have it",instead:"with {name} instead",strength:"Strong or light",anyStrength:"Strong and light",strong:"Strong, {percent}% and up",light:"Light, under {percent}%",notEnough:"not enough: {left} left"};var ln={method:"Method",glass:"Glass",ice:"Ice",garnish:"Garnish",ingredients:"Ingredients",steps:"How to make it",notes:"Notes",serves:"Serves",strength:"about {percent}%, estimated",noAlcohol:"without alcohol",optional:"optional",standIn:"or: {glass}",other:"Something else",measure:"Measure in"};var dn={beer:"Beer and cider",wine:"Wine",soft:"Soft drinks and water",other:"Other",tapWater:"A glass of water"};var hn={bars:"Bars",barsHint:"A cabinet, a bar cart, a bar on the patio. Each has its own bottles.",barName:"Name",barIcon:"Icon",addBar:"Add a bar",editBar:"Edit {name}",putAway:"Put away",away:"Put away",bringBack:"Bring back",deleteBar:"Delete {name}",pageEnds:"The guest page at {name} is on, and ends too.",places:"Places",placesHint:"Where things stand in a bar. The list is the same for all bars.",placeName:"Place",addPlace:"Add a place",removePlace:"Remove {name}",own:"Your own ingredients",ownHint:"Those you have added yourself. One that is used can't be deleted.",flavoured:"flavored",ownNone:"None yet. You can add one when you add something to a bar.",units:"Measure in",unitsHint:"Recipes are shown in this. What you write is kept as you wrote it.",amounts:"How much is left",amountsHint:"For those who keep track of how much is left in the bottles.",weights:"Weigh in",weight_g:"grams",weight_oz:"ounces (weight)",scale:"Scale",scaleHint:"It is read only when you tap Read the scale.",scaleNone:"Home Assistant has no sensor for weight. You can type what your scale shows.",glasses:"A glass of something served as it is, {unit}",glass_wine:"Wine",glass_fortified:"Fortified wine",glass_spirit:"Spirits and liqueurs",glass_beer:"Beer and cider",glass_soft:"Soft drinks, juice and water",shopping:"Shopping list",shoppingHint:"Swizzle keeps no list of its own. Pick a to-do list in Home Assistant, and what runs out can be added to it.",list:"To-do list",listNone:"Home Assistant has no to-do list that things can be added to. The Local to-do integration gives you one.",listGone:"This list no longer exists in Home Assistant. Pick another one.",listSilent:"This list isn't answering. Check it in Home Assistant.",listLow:"Offer it for what is running low too"};var un={out:"Out",outNone:"Nothing has run out.",has:"{bar} has {name}",sharedHas:"There is {name} for all bars",bought:"Bought",boughtOne:"{name} is back",next:"Buy next",nextHint:"What a single purchase would let you make, the most first.",nextNone:"No single purchase would open up another drink.",opens:{one:"Opens up {count} recipe",other:"Opens up {count} recipes"},away:"There is some at {bar}, which is put away",all:"Show all {count}",add:"Add to the shopping list",listed:"{name} is on the shopping list",listedMany:"On the shopping list: {names}",listedAlready:"{name} was already on the shopping list"};var cn={title:"Stats",period:"Period",months:"12 months",thisYear:"This year",all:"All time",since:"From {date}",made:{one:"Made {count} time",other:"Made {count} times"},different:{one:"{count} drink",other:"{count} different drinks"},counted:"Each time a drink was made counts as one, however many people it was for.",empty:"No drinks were made in this time.",families:"By kind of drink",familiesHint:"A drink can be of more than one kind.",familyNone:"Others",spirits:"By base spirit",spiritNone:"Without a spirit",most:"Made the most",best:"Best rated",bestHint:"What everyone at home thought, on average.",served:"Best rated of what is served as it is",new:"New drinks tried",won:"Which version won",wonHint:"Drinks where more than one version was rated, the best version first.",even:"They are as good as each other.",blind:"Blind taste tests",blindHint:"Their scores stay with each test, and aren't in any figure here.",from:{one:"from {count} log entry",other:"from {count} log entries"},times:{one:"{count} time",other:"{count} times"},taste:"Your taste",tasteHint:"From your own ratings in this time: the drinks you gave more than your average of {stars}, next to the others.",tasteWait:"When you have rated {needed} drinks in this time, you can see here what you like. So far: {count}.",tasteSame:"You gave all {count} the same rating, so there is nothing to compare yet.",high:"Rated high by you",rest:"The others",more:"More: {tastes}",less:"Less: {tastes}",alike:"They taste much the same."};var pn={title:"Ready with a swap",one:"{use} for {for}",with:"With a swap: {list}",withAt:"At {bar}, with a swap: {list}",line:"swapped for {name}",settings:"Swaps",hint:"What may stand in for what in a recipe. Swizzle never swaps by itself, and always says when it does. With several for the same thing, the first one that is there is used.",asks:"When a recipe asks for",use:"this will do",atHome:"In your bars",allow:"Allow the swap",allowed:"{use} will do for {for}",removed:"{use} no longer stands in for {for}",offer:"Will something else do?",offerHint:"It is remembered and holds for every recipe. You can take it back in Settings."};var gn={sour:"sour",sweet:"sweet",bitter:"bitter",herbal:"herbal",fruity:"fruity",spicy:"spicy",smoky:"smoky",creamy:"creamy"};var mn={which:"Which bar",barGone:"The bar on that label no longer exists.",barAway:"{name} is put away.",all:"All bars",ready:"Ready now",readyNone:"Nothing can be made here right now.",fetch:"Ready if you fetch something",short:"Missing one ingredient",filter:"Filter",surprise:"Surprise me",how:"How about this one?",another:"Another one",emptyTitle:"Your bar is empty",emptyText:"Add what you have at home, and the drinks you can make show here.",emptyAdd:"Fill the bar",noMatch:"Nothing that can be made matches the filter."};var fn={ml:"{n} ml",cl:"{n} cl",oz:"{n} oz",dash:{one:"{n} dash",other:"{n} dashes"},drop:{one:"{n} drop",other:"{n} drops"},barspoon:{one:"{n} barspoon",other:"{n} barspoons"},tsp:"{n} tsp",tbsp:"{n} tbsp",piece:"{n}",slice:{one:"{n} slice",other:"{n} slices"},wedge:{one:"{n} wedge",other:"{n} wedges"},twist:{one:"{n} twist",other:"{n} twists"},leaf:{one:"{n} leaf",other:"{n} leaves"},sprig:{one:"{n} sprig",other:"{n} sprigs"},pinch:{one:"{n} pinch",other:"{n} pinches"},top_up:"top up",rinse:"rinse"};var bn={ml:"ml",cl:"cl",oz:"oz",dash:"dashes",drop:"drops",barspoon:"barspoons",tsp:"tsp",tbsp:"tbsp",piece:"pieces",slice:"slices",wedge:"wedges",twist:"twists of peel",leaf:"leaves",sprig:"sprigs",pinch:"pinches",top_up:"top up",rinse:"rinse the glass"};var wn={slice:{one:"{n} {name} slice",other:"{n} {name} slices"},wedge:{one:"{n} {name} wedge",other:"{n} {name} wedges"},twist:{one:"{n} {name} twist",other:"{n} {name} twists"},leaf:{one:"{n} {name} leaf",other:"{n} {name} leaves"},sprig:{one:"{n} {name} sprig",other:"{n} {name} sprigs"},measure:"{amount} {name}"};var yn={title:"Want to make",hint:"Drinks to try, and beers and wines too. A drink here is marked in Tonight when it can be made.",none:"Nothing on the list yet.",listed:"On the Want to make list",what:"A drink, a beer, a wine\u2026",note:"Note",add:"Add",done:"Done",doneOn:"Done {date}",again:"Want again",remove:"Take {name} off the list",removed:"{name} is off the list",ticked:"{name} is done",added:"{name} is on the list",by:"Added by {name}",doneList:{one:"{count} done",other:"{count} done"}};var _n={title:"Your year {year}",which:"Which year",notYet:"The look back at {year} opens in December.",none:"There is nothing in the log from {year}.",tried:{one:"{count} new drink tried",other:"{count} new drinks tried"},most:"Made most often",favourites:"Your favorites made that year",changed:"The version that changed most",changedFrom:"Changed from {name}",evenings:{one:"{count} evening",other:"{count} evenings"},photos:{one:"{count} photo",other:"{count} photos"}};var kn={access:At,add:zt,amount:Tt,bar:Ct,blind:Mt,card:Pt,common:Et,diff:Lt,drinks:Nt,edit:Rt,evening:Ht,family:Ot,files:Bt,fresh:It,glassGroup:Dt,guest:Wt,guestHost:Ft,guestMenu:Gt,how:Ut,ice:Vt,item:jt,kind:qt,labels:Kt,like:Yt,log:Jt,made:Xt,make:Qt,menus:Zt,method:en,nav:tn,occasion:nn,orders:sn,photos:rn,print:on,ready:an,recipe:ln,served:dn,settings:hn,shopping:un,stats:cn,swap:pn,taste:gn,tonight:mn,unit:fn,unitName:bn,unitOf:wn,want:yn,year:_n};var vn=["sv","es","de","fr","nl","it","en-GB"];var S={language:"en",texts:{}};function pe(n,e){S.texts[n]=e}var xn=n=>vn.find(e=>e.toLowerCase()===n);function zi(n){let e=(n||"en").toLowerCase().replace("_","-");return xn(e)??xn(e.split("-")[0])??"en"}var Re;function $n(n){Re=n}function An(n){return n?He(n.locale?.language||n.language):void 0}function He(n){let e=zi(n);if(Re)return Re.use(e);S.language=e}function Sn(n,e){let t=e.indexOf(".");return S.texts[n]?.areas[e.slice(0,t)]?.[e.slice(t+1)]}var Ti=/^[aeiouàâäéèêëîïôöùûüœæ]/i;function zn(n,e,t=S.language){return e?n.replace(/(\b(?:d|qu)e )?\{(\w+)\}/gi,(i,s,r)=>{let o=e[r];return o==null?i:(s&&t==="fr"&&Ti.test(String(o))?`${s.slice(0,-2)}'`:s??"")+String(o)}):n}function u(n,e){let t=S.language,i=Sn(t,n);return i===void 0&&(i=Sn(t="en",n)),i===void 0?n:(typeof i!="string"&&(i=i[new Intl.PluralRules(t).select(Number(e?.count??0))]??i.other),zn(i,e,t))}function ge(n,e=S.language){return S.texts[e]?.ingredients?.[n]??S.texts.en?.ingredients?.[n]??n}function Tn(n){return(S.texts[S.language]?.names??S.texts.en?.names)?.one[n]??ge(n)}var Cn=n=>(S.texts[S.language]?.names??S.texts.en?.names)?.capital.includes(n)??!1;function q(n,e,t=S.language){return S.texts[t]?.names?.[n][e]??S.texts.en?.names?.[n][e]??e}var x=()=>S.language;function Mn(n){if(n&&typeof n=="object"){let e=n;if(e.translation_domain==="swizzle"&&e.translation_key){let t=S.texts[S.language]?.exceptions[e.translation_key]??S.texts.en?.exceptions[e.translation_key];if(t)return zn(t,e.translation_placeholders??void 0)}if("message"in e)return String(e.message)}return String(n)}var Ci=4e3,Mi=15e3,Pi=6e5,me=class{constructor(e,t=Ci,i=Mi,s=Ei){this.loaded=new Set;this.busy=new Set;this.attempts=new Map;this.waits=new Map;this.wanted="en";this.fetch=e,this.patience=t,this.retry=i,this.changed=s}use(e){if(this.wanted=e,e==="en"||this.loaded.has(e)){this.apply(e);return}let t=this.waits.get(e);if(t)return t;if(this.attempts.has(e)){this.apply(e),this.busy.has(e)||this.start(e);return}let i,s=Promise.race([this.start(e),new Promise(r=>i=setTimeout(r,this.patience))]).then(()=>{clearTimeout(i),this.waits.delete(e),this.wanted===e&&this.apply(e)});return this.waits.set(e,s),s}async start(e){let t=(this.attempts.get(e)??0)+1;this.attempts.set(e,t),this.busy.add(e);try{pe(e,await this.fetch(e,t))}catch(i){console.warn(`Swizzle: couldn't load the "${e}" texts, showing English`,i),setTimeout(()=>{this.wanted===e?this.start(e):this.busy.delete(e)},Math.min(this.retry*2**(t-1),Pi));return}this.busy.delete(e),this.loaded.add(e),!this.waits.has(e)&&this.wanted===e&&(this.apply(e),this.changed())}apply(e){S.language=S.texts[e]?e:"en"}};function Ei(){let n=e=>{for(let t of e.querySelectorAll("*"))t.localName.startsWith("swizzle-")&&t.requestUpdate?.(),t.shadowRoot&&n(t.shadowRoot)};n(document)}var Pn=async(n,e)=>{let t=`panel-${n}`,i=e>1?`&try=${e}`:"";return(await import(new URL(`./languages/${t}.js?v=${g[t]}${i}`,import.meta.url).href)).default};pe("en",{areas:kn,exceptions:xt,ingredients:St,names:$t});$n(new me(Pn));var fe=globalThis,be=fe.ShadowRoot&&(fe.ShadyCSS===void 0||fe.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Oe=Symbol(),En=new WeakMap,ie=class{constructor(e,t,i){if(this._$cssResult$=!0,i!==Oe)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(be&&e===void 0){let i=t!==void 0&&t.length===1;i&&(e=En.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&En.set(t,e))}return e}toString(){return this.cssText}},Ln=n=>new ie(typeof n=="string"?n:n+"",void 0,Oe),$=(n,...e)=>{let t=n.length===1?n[0]:e.reduce((i,s,r)=>i+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(s)+n[r+1],n[0]);return new ie(t,n,Oe)},Nn=(n,e)=>{if(be)n.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let i=document.createElement("style"),s=fe.litNonce;s!==void 0&&i.setAttribute("nonce",s),i.textContent=t.cssText,n.appendChild(i)}},Be=be?n=>n:n=>n instanceof CSSStyleSheet?(e=>{let t="";for(let i of e.cssRules)t+=i.cssText;return Ln(t)})(n):n;var{is:Li,defineProperty:Ni,getOwnPropertyDescriptor:Ri,getOwnPropertyNames:Hi,getOwnPropertySymbols:Oi,getPrototypeOf:Bi}=Object,we=globalThis,Rn=we.trustedTypes,Ii=Rn?Rn.emptyScript:"",Di=we.reactiveElementPolyfillSupport,se=(n,e)=>n,Ie={toAttribute(n,e){switch(e){case Boolean:n=n?Ii:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,e){let t=n;switch(e){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},On=(n,e)=>!Li(n,e),Hn={attribute:!0,type:String,converter:Ie,reflect:!1,useDefault:!1,hasChanged:On};Symbol.metadata??=Symbol("metadata"),we.litPropertyMetadata??=new WeakMap;var F=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Hn){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let i=Symbol(),s=this.getPropertyDescriptor(e,i,t);s!==void 0&&Ni(this.prototype,e,s)}}static getPropertyDescriptor(e,t,i){let{get:s,set:r}=Ri(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:s,set(o){let l=s?.call(this);r?.call(this,o),this.requestUpdate(e,l,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Hn}static _$Ei(){if(this.hasOwnProperty(se("elementProperties")))return;let e=Bi(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(se("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(se("properties"))){let t=this.properties,i=[...Hi(t),...Oi(t)];for(let s of i)this.createProperty(s,t[s])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[i,s]of t)this.elementProperties.set(i,s)}this._$Eh=new Map;for(let[t,i]of this.elementProperties){let s=this._$Eu(t,i);s!==void 0&&this._$Eh.set(s,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let i=new Set(e.flat(1/0).reverse());for(let s of i)t.unshift(Be(s))}else e!==void 0&&t.push(Be(e));return t}static _$Eu(e,t){let i=t.attribute;return i===!1?void 0:typeof i=="string"?i:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let i of t.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Nn(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,i){this._$AK(e,i)}_$ET(e,t){let i=this.constructor.elementProperties.get(e),s=this.constructor._$Eu(e,i);if(s!==void 0&&i.reflect===!0){let r=(i.converter?.toAttribute!==void 0?i.converter:Ie).toAttribute(t,i.type);this._$Em=e,r==null?this.removeAttribute(s):this.setAttribute(s,r),this._$Em=null}}_$AK(e,t){let i=this.constructor,s=i._$Eh.get(e);if(s!==void 0&&this._$Em!==s){let r=i.getPropertyOptions(s),o=typeof r.converter=="function"?{fromAttribute:r.converter}:r.converter?.fromAttribute!==void 0?r.converter:Ie;this._$Em=s;let l=o.fromAttribute(t,r.type);this[s]=l??this._$Ej?.get(s)??l,this._$Em=null}}requestUpdate(e,t,i,s=!1,r){if(e!==void 0){let o=this.constructor;if(s===!1&&(r=this[e]),i??=o.getPropertyOptions(e),!((i.hasChanged??On)(r,t)||i.useDefault&&i.reflect&&r===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,i))))return;this.C(e,t,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:i,reflect:s,wrapped:r},o){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),r!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||i||(t=void 0),this._$AL.set(e,t)),s===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[s,r]of this._$Ep)this[s]=r;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[s,r]of i){let{wrapped:o}=r,l=this[s];o!==!0||this._$AL.has(s)||l===void 0||this.C(s,void 0,r,l)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(t)):this._$EM()}catch(i){throw e=!1,this._$EM(),i}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};F.elementStyles=[],F.shadowRootOptions={mode:"open"},F[se("elementProperties")]=new Map,F[se("finalized")]=new Map,Di?.({ReactiveElement:F}),(we.reactiveElementVersions??=[]).push("2.1.2");var je=globalThis,Bn=n=>n,ye=je.trustedTypes,In=ye?ye.createPolicy("lit-html",{createHTML:n=>n}):void 0,Vn="$lit$",U=`lit$${Math.random().toFixed(9).slice(2)}$`,jn="?"+U,Wi=`<${jn}>`,J=document,oe=()=>J.createComment(""),ae=n=>n===null||typeof n!="object"&&typeof n!="function",qe=Array.isArray,Fi=n=>qe(n)||typeof n?.[Symbol.iterator]=="function",De=`[ 	
\f\r]`,re=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Dn=/-->/g,Wn=/>/g,K=RegExp(`>|${De}(?:([^\\s"'>=/]+)(${De}*=${De}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Fn=/'/g,Gn=/"/g,qn=/^(?:script|style|textarea|title)$/i,Ke=n=>(e,...t)=>({_$litType$:n,strings:e,values:t}),m=Ke(1),Vl=Ke(2),jl=Ke(3),X=Symbol.for("lit-noChange"),w=Symbol.for("lit-nothing"),Un=new WeakMap,Y=J.createTreeWalker(J,129);function Kn(n,e){if(!qe(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return In!==void 0?In.createHTML(e):e}var Gi=(n,e)=>{let t=n.length-1,i=[],s,r=e===2?"<svg>":e===3?"<math>":"",o=re;for(let l=0;l<t;l++){let a=n[l],c,h,d=-1,b=0;for(;b<a.length&&(o.lastIndex=b,h=o.exec(a),h!==null);)b=o.lastIndex,o===re?h[1]==="!--"?o=Dn:h[1]!==void 0?o=Wn:h[2]!==void 0?(qn.test(h[2])&&(s=RegExp("</"+h[2],"g")),o=K):h[3]!==void 0&&(o=K):o===K?h[0]===">"?(o=s??re,d=-1):h[1]===void 0?d=-2:(d=o.lastIndex-h[2].length,c=h[1],o=h[3]===void 0?K:h[3]==='"'?Gn:Fn):o===Gn||o===Fn?o=K:o===Dn||o===Wn?o=re:(o=K,s=void 0);let y=o===K&&n[l+1].startsWith("/>")?" ":"";r+=o===re?a+Wi:d>=0?(i.push(c),a.slice(0,d)+Vn+a.slice(d)+U+y):a+U+(d===-2?l:y)}return[Kn(n,r+(n[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),i]},le=class n{constructor({strings:e,_$litType$:t},i){let s;this.parts=[];let r=0,o=0,l=e.length-1,a=this.parts,[c,h]=Gi(e,t);if(this.el=n.createElement(c,i),Y.currentNode=this.el.content,t===2||t===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(s=Y.nextNode())!==null&&a.length<l;){if(s.nodeType===1){if(s.hasAttributes())for(let d of s.getAttributeNames())if(d.endsWith(Vn)){let b=h[o++],y=s.getAttribute(d).split(U),A=/([.?@])?(.*)/.exec(b);a.push({type:1,index:r,name:A[2],strings:y,ctor:A[1]==="."?Fe:A[1]==="?"?Ge:A[1]==="@"?Ue:te}),s.removeAttribute(d)}else d.startsWith(U)&&(a.push({type:6,index:r}),s.removeAttribute(d));if(qn.test(s.tagName)){let d=s.textContent.split(U),b=d.length-1;if(b>0){s.textContent=ye?ye.emptyScript:"";for(let y=0;y<b;y++)s.append(d[y],oe()),Y.nextNode(),a.push({type:2,index:++r});s.append(d[b],oe())}}}else if(s.nodeType===8)if(s.data===jn)a.push({type:2,index:r});else{let d=-1;for(;(d=s.data.indexOf(U,d+1))!==-1;)a.push({type:7,index:r}),d+=U.length-1}r++}}static createElement(e,t){let i=J.createElement("template");return i.innerHTML=e,i}};function ee(n,e,t=n,i){if(e===X)return e;let s=i!==void 0?t._$Co?.[i]:t._$Cl,r=ae(e)?void 0:e._$litDirective$;return s?.constructor!==r&&(s?._$AO?.(!1),r===void 0?s=void 0:(s=new r(n),s._$AT(n,t,i)),i!==void 0?(t._$Co??=[])[i]=s:t._$Cl=s),s!==void 0&&(e=ee(n,s._$AS(n,e.values),s,i)),e}var We=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:i}=this._$AD,s=(e?.creationScope??J).importNode(t,!0);Y.currentNode=s;let r=Y.nextNode(),o=0,l=0,a=i[0];for(;a!==void 0;){if(o===a.index){let c;a.type===2?c=new de(r,r.nextSibling,this,e):a.type===1?c=new a.ctor(r,a.name,a.strings,this,e):a.type===6&&(c=new Ve(r,this,e)),this._$AV.push(c),a=i[++l]}o!==a?.index&&(r=Y.nextNode(),o++)}return Y.currentNode=J,s}p(e){let t=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(e,i,t),t+=i.strings.length-2):i._$AI(e[t])),t++}},de=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,i,s){this.type=2,this._$AH=w,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=i,this.options=s,this._$Cv=s?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=ee(this,e,t),ae(e)?e===w||e==null||e===""?(this._$AH!==w&&this._$AR(),this._$AH=w):e!==this._$AH&&e!==X&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Fi(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==w&&ae(this._$AH)?this._$AA.nextSibling.data=e:this.T(J.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:i}=e,s=typeof i=="number"?this._$AC(e):(i.el===void 0&&(i.el=le.createElement(Kn(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===s)this._$AH.p(t);else{let r=new We(s,this),o=r.u(this.options);r.p(t),this.T(o),this._$AH=r}}_$AC(e){let t=Un.get(e.strings);return t===void 0&&Un.set(e.strings,t=new le(e)),t}k(e){qe(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,i,s=0;for(let r of e)s===t.length?t.push(i=new n(this.O(oe()),this.O(oe()),this,this.options)):i=t[s],i._$AI(r),s++;s<t.length&&(this._$AR(i&&i._$AB.nextSibling,s),t.length=s)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let i=Bn(e).nextSibling;Bn(e).remove(),e=i}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},te=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,i,s,r){this.type=1,this._$AH=w,this._$AN=void 0,this.element=e,this.name=t,this._$AM=s,this.options=r,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=w}_$AI(e,t=this,i,s){let r=this.strings,o=!1;if(r===void 0)e=ee(this,e,t,0),o=!ae(e)||e!==this._$AH&&e!==X,o&&(this._$AH=e);else{let l=e,a,c;for(e=r[0],a=0;a<r.length-1;a++)c=ee(this,l[i+a],t,a),c===X&&(c=this._$AH[a]),o||=!ae(c)||c!==this._$AH[a],c===w?e=w:e!==w&&(e+=(c??"")+r[a+1]),this._$AH[a]=c}o&&!s&&this.j(e)}j(e){e===w?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Fe=class extends te{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===w?void 0:e}},Ge=class extends te{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==w)}},Ue=class extends te{constructor(e,t,i,s,r){super(e,t,i,s,r),this.type=5}_$AI(e,t=this){if((e=ee(this,e,t,0)??w)===X)return;let i=this._$AH,s=e===w&&i!==w||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,r=e!==w&&(i===w||s);s&&this.element.removeEventListener(this.name,this,i),r&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ve=class{constructor(e,t,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){ee(this,e)}};var Ui=je.litHtmlPolyfillSupport;Ui?.(le,de),(je.litHtmlVersions??=[]).push("3.3.3");var Yn=(n,e,t)=>{let i=t?.renderBefore??e,s=i._$litPart$;if(s===void 0){let r=t?.renderBefore??null;i._$litPart$=s=new de(e.insertBefore(oe(),r),r,void 0,t??{})}return s._$AI(n),s};var Ye=globalThis,O=class extends F{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Yn(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return X}};O._$litElement$=!0,O.finalized=!0,Ye.litElementHydrateSupport?.({LitElement:O});var Vi=Ye.litElementPolyfillSupport;Vi?.({LitElement:O});(Ye.litElementVersions??=[]).push("4.2.2");var he=["ready","swap","fetch","short"];var f=(n,e)=>(t,...i)=>t.callWS({type:`swizzle/${n}`,...e(...i)}),_e={data:f("data",()=>({})),builtin:f("builtin",()=>({})),stats:f("stats",n=>({period:n})),year:f("year",n=>({year:n})),linkTag:f("tag/link",(n,{kind:e,id:t,notify:i})=>({tag_id:n,kind:e,target_id:t,notify:i})),unlinkTag:f("tag/unlink",n=>({tag_id:n})),saveBar:f("bar/save",(n,e)=>({...n,...e&&{bar_id:e}})),putAway:f("bar/put_away",(n,e)=>({bar_id:n,away:e})),deleteBar:f("bar/delete",n=>({bar_id:n})),addItem:f("item/save",n=>n),saveItem:f("item/save",(n,e)=>({...e,item_id:n})),setStatus:f("item/status",(n,e)=>({item_id:n,status:e})),begin:f("item/begin",n=>({item_id:n})),openSpare:f("item/open_spare",n=>({item_id:n})),moveItem:f("item/move",(n,e,t)=>({item_id:n,bar_id:e,...t&&{quantity:t}})),deleteItem:f("item/delete",n=>({item_id:n})),saveIngredient:f("ingredient/save",(n,e)=>({...n,...e&&{ingredient_id:e}})),deleteIngredient:f("ingredient/delete",n=>({ingredient_id:n})),setGlass:f("ingredient/glass",(n,e)=>({ingredient_id:n,glass:e})),setFresh:f("ingredient/fresh",(n,e)=>({ingredient_id:n,days:e})),setSwaps:f("ingredient/swaps",(n,e)=>({ingredient_id:n,substitutes:e})),addDrink:f("drink/add",(n,e)=>({...n,version:e})),saveDrink:f("drink/save",(n,e)=>({...e,drink_id:n})),deleteDrink:f("drink/delete",n=>({drink_id:n})),hideDrink:f("drink/hide",(n,e)=>({drink_id:n,hidden:e})),setHouse:f("drink/house",n=>({version_id:n})),addVersion:f("version/add",(n,e,t,i)=>({...t,drink_id:n,based_on:e,...i&&{pour_id:i}})),saveVersion:f("version/save",(n,e)=>({...e,version_id:n})),deleteVersion:f("version/delete",n=>({version_id:n})),addWant:f("want/add",n=>n),saveWant:f("want/save",(n,e)=>({...e,want_id:n})),tickWant:f("want/tick",(n,e)=>({want_id:n,done:e})),deleteWant:f("want/delete",n=>({want_id:n})),setAmount:f("item/amount",(n,e)=>({item_id:n,remaining_ml:e})),weigh:f("item/amount",(n,e,t)=>({item_id:n,grams:e,weighed:t})),readScale:f("scale/read",()=>({})),setDensity:f("ingredient/density",(n,e)=>({ingredient_id:n,density:e})),logPour:f("pour/log",n=>n),savePour:f("pour/save",(n,e)=>({...e,pour_id:n})),ratePour:f("pour/rate",(n,e)=>({pour_id:n,rating:e})),deletePour:f("pour/delete",n=>({pour_id:n})),setOffMenu:f("drink/off_menu",(n,e)=>({drink_id:n,off:e})),saveMenu:f("menu/save",(n,e)=>({...n,...e&&{menu_id:e}})),deleteMenu:f("menu/delete",n=>({menu_id:n})),planMenu:f("menu/plan",(n,e)=>({bar_id:n,drinks:e})),saveEvening:f("evening/save",(n,e)=>({...n,...e&&{evening_id:e}})),endEvening:f("evening/end",n=>({evening_id:n})),deleteEvening:f("evening/delete",n=>({evening_id:n})),async orders(n){let e=await n.fetchWithAuth("/api/swizzle/orders");return e.ok?await e.json():[]},orderMade:f("order/made",(n,e)=>({order_id:n,...e&&{serving:e}})),declineOrder:f("order/decline",n=>({order_id:n})),startBlind:f("blind/start",(n,e,t)=>({name:n,bar_id:e,numbers:t})),scoreBlind:f("blind/score",(n,e)=>({test_id:n,scores:e})),writeDown:f("blind/write_down",(n,e,t,i)=>({test_id:n,name:e,scores:t,...i&&{guest_id:i}})),strikeOut:f("blind/strike_out",(n,e)=>({test_id:n,guest_id:e})),revealBlind:f("blind/reveal",n=>({test_id:n})),deleteBlind:f("blind/delete",n=>({test_id:n})),setFavourite:f("drink/favourite",(n,e)=>({drink_id:n,on:e})),setPhotos:f("photos/set",(n,e,t)=>({of:n,id_of:e,photo_ids:t})),addToList:f("shopping/add",n=>n),saveSettings:f("settings/save",n=>n),savePlaces:f("locations/save",n=>({locations:n})),users:f("access/users",()=>({})),saveReadOnly:f("access/save",n=>({read_only_users:n})),applyImport:f("import/apply",(n,e,t)=>({token:n,theirs:e,people:t}))};var Xe=n=>n.normalize("NFD").replace(/[\p{M}'’]/gu,"").toLowerCase(),B=(n,e)=>n.name.localeCompare(e.name,x()),Je=n=>n.split(/[^\p{L}\p{N}]+/u);function ke(n){let e=Xe(n.trim()),t=Je(e).filter(Boolean);return i=>{let s=Xe(i);if(!(!t.length||!t.every(r=>Je(s).some(o=>o.startsWith(r)))))return s===e?0:t.every(r=>Je(s).includes(r))?1:s.startsWith(e)?2:3}}function ne(n,e){let t=e.map(n).filter(i=>i!==void 0);return t.length?Math.min(...t):void 0}var ve=class{constructor(e,t,i=[]){this.builtinDays=new Map;this.all=new Map;this.below=new Map;this.kinds=e.kinds,this.kindGlass=e.lists.kind_glass,this.kindDays=e.lists.kind_fresh_days;for(let s of e.ingredients)this.all.set(s.id,{...s,name:ge(s.id),builtin:!0});for(let s of t)this.all.set(s.id,{...s,name:s.name??"",builtin:!1});for(let{id:s,glass:r,fresh_days:o,substitutes:l}of i){let a=this.all.get(s);a&&(o!=null&&this.builtinDays.set(s,a.fresh_days??null),this.all.set(s,{...a,...r&&{glass:r},...o!=null&&{fresh_days:o},...l&&{substitutes:l}}))}for(let s of this.all.values()){let r=s.parent_id??null;this.below.set(r,[...this.below.get(r)??[],s])}for(let s of this.below.values())s.sort(B)}get(e){return this.all.get(e)}name(e){return this.all.get(e)?.name??""}own(){return[...this.all.values()].filter(e=>!e.builtin).sort(B)}above(e){let t=[];for(let i=this.up(this.all.get(e));i;i=this.up(i))t.unshift(i.name);return t}up(e){return e?.parent_id?this.all.get(e.parent_id):void 0}tree(e){let t=[],i=(s,r)=>{for(let o of s)t.push({one:o,depth:r}),i(this.below.get(o.id)??[],r+1)};return i((this.below.get(null)??[]).filter(s=>s.kind===e),0),t}search(e){let t=ke(e),i=[];for(let s of this.all.values()){let r=ne(t,this.names(s.id));if(r!==void 0){i.push({one:s,rank:r});continue}let o=s.aliases?.find(l=>t(l)!==void 0);o&&i.push({one:s,alias:o,rank:t(o)})}return i.sort((s,r)=>s.rank-r.rank||B(s.one,r.one)).map(({one:s,alias:r})=>({one:s,alias:r}))}names(e){let t=this.all.get(e);return t?[t.name,...t.builtin?[ge(e,"en")]:[]]:[]}one(e){return this.all.get(e)?.builtin?Tn(e):this.name(e)}inline(e,t=this.name(e)){if(!this.all.get(e)?.builtin||Cn(e))return t;let i=t.startsWith("IJ")?2:1;return t.slice(0,i).toLocaleLowerCase(x())+t.slice(i)}line(e){let t=[];for(let i=this.all.get(e);i;i=this.up(i))t.push(i);return t}countsAs(e){let t=this.line(e),i=t.findIndex(s=>s.flavoured);return new Set((i<0?t:t.slice(0,i+1)).map(s=>s.id))}brands(e,t){if(e.trim().length<3)return[];let i=ke(e),s=(a,c)=>a.rank-c.rank||B(a,c),r=t.flatMap(a=>{let c=ne(i,[a.label,a.producer,[a.producer,a.label].filter(Boolean).join(" ")].flatMap(h=>h||[]));return c===void 0?[]:[{name:a.label??a.producer,ingredient_id:a.ingredient_id,rank:c}]}),o=[...this.all.values()].flatMap(a=>(a.aliases??[]).flatMap(c=>{let h=i(c);return h===void 0||r.some(d=>this.line(d.ingredient_id).some(b=>b.id===a.id))?[]:[{name:c,ingredient_id:a.id,rank:h}]})),l=new Set;return[...r.sort(s),...o.sort(s)].filter(({name:a,ingredient_id:c})=>{let h=`${c} ${Xe(a)}`;return!l.has(h)&&l.add(h)}).map(({name:a,ingredient_id:c})=>({name:a,ingredient_id:c}))}root(e){return this.line(e).at(-1)}abv(e){return this.line(e).find(t=>t.abv!=null)?.abv??null}tastes(e){return this.line(e).find(t=>t.tastes)?.tastes}is(e,t){return this.line(e).some(i=>i[t])}keeps(e){return this.nearestDays(this.line(e))}saidKeeps(e){let t=this.all.get(e);return t&&(!t.builtin||this.builtinDays.has(e))?t.fresh_days??void 0:void 0}usuallyKeeps(e){let[t,...i]=this.line(e);if(!t)return null;let s=this.builtinDays.has(e)?this.builtinDays.get(e):t.builtin?t.fresh_days:null;return this.nearestDays([{...t,fresh_days:s},...i])}nearestDays(e){let t=e.find(i=>i.fresh_days!=null)?.fresh_days;return t===void 0?this.kindDays[e[0]?.kind]??null:t||null}swaps(e){return(this.all.get(e)?.substitutes??[]).flatMap(t=>this.all.get(t)??[])}swapped(){return[...this.all.values()].filter(e=>e.substitutes?.length).sort(B)}glass(e){let t=this.line(e);return t.find(i=>i.glass)?.glass??this.kindGlass[t[0]?.kind]??null}};function P(n,e){let t=n.label??e.name(n.ingredient_id);return n.vintage?`${t} ${n.vintage}`:t}var M=n=>n.bars.filter(e=>!e.away),k="all";function ji(n,e){return e===k&&M(n).length>1?k:n.bars.find(t=>t.id===e)?.id??M(n)[0]?.id??""}function Jn(n,e){let t=ji(n,e);return t===k||M(n).some(i=>i.id===t)?t:M(n)[0]?.id??""}var V=n=>n!==!1;function Xn(n,e){let t=M(n);if(!e||e===k)return{choice:t.length===1?t[0].id:k};let i=n.bars.find(s=>s.id===e);return i?i.away?{away:i.name}:{choice:i.id}:{gone:!0}}function j(n,e){let t=Math.floor(Number(e));return!(t>0)||n.length<=t+1?{shown:n,more:0}:{shown:n.slice(0,t),more:n.length-t}}var Qn=["past","out","low"];function Zn(n,e,t){let i=new Set(M(n).map(s=>s.id));return n.items.filter(s=>(t==="past"?n.fresh[s.id]?.state==="past":s.status===t)&&(s.bar_id===null||(e===k?i.has(s.bar_id):s.bar_id===e)))}var qi=["tonight","drinks","bar","shopping","log","menus","settings"],Ki="/swizzle",v=(n,...e)=>[Ki,...n===qi[0]&&!e.length?[]:[n],...e.map(encodeURIComponent)].join("/");function Yi(n,e){e?history.replaceState(history.state,"",n):history.pushState({swizzle:!0},"",n),window.dispatchEvent(new CustomEvent("location-changed",{detail:{replace:e}}))}function Ji(n){Yi(n,!1)}var Xi=n=>n.ctrlKey||n.metaKey||n.shiftKey;function z(n,e,t=Ji){Xi(n)||(n.preventDefault(),t(e))}var ti=n=>new Date(`${n}T12:00:00`).toLocaleDateString(x(),{day:"numeric",month:"short",year:"numeric"}),Qi=24*3600*1e3;function ei(n,e=new Date){let[t,i,s]=n.split("-").map(Number),r=Math.round((Date.UTC(e.getFullYear(),e.getMonth(),e.getDate())-Date.UTC(t,i-1,s))/Qi),o=new Intl.RelativeTimeFormat(x(),{numeric:"auto"});return r<14?o.format(-r,"day"):r<60?o.format(-Math.floor(r/7),"week"):r<730?o.format(-Math.floor(r/30.44),"month"):o.format(-Math.floor(r/365.25),"year")}var Zi=(n,e)=>["syrup","juice"].includes(e.get(n.ingredient_id)?.kind??"");function ue(n,e,t,i){return e.why==="best_before"?u("fresh.bestBefore",{date:ti(e.until)}):e.why==="bought"?u("fresh.bought",{ago:ei(n.bought_on,i)}):e.why==="opened"?u(Zi(n,t)?"fresh.made":"fresh.opened",{ago:ei(n.opened_on,i)}):""}function ni(n,e,t,i){return n.flatMap(s=>{let[r,o]=[e.items.find(a=>a.id===s),e.fresh[s]];if(!r||!o)return[];let l=r.label?P(r,t):t.inline(r.ingredient_id);return[u("fresh.one",{name:l,reason:ue(r,o,t,i)})]}).join("; ")}var Q={ml:1,cl:10,oz:30},ii=n=>n in Q,Qe=n=>n!=="top_up"&&n!=="rinse",xe=n=>Math.round(n*1e4)/1e4;function Se({amount:n,unit:e},t,i=1){if(n===null)return{amount:n,unit:e};let s=xe(n*i);if(!ii(e)||e===t)return{amount:s,unit:e};let r=s*Q[e];if(e!=="oz"&&t!=="oz")return{amount:xe(r/Q[t]),unit:t};let o=t==="oz"?Q.oz/4:2.5;return{amount:xe(Math.max(1,Math.round(xe(r/o)))*o/Q[t]),unit:t}}var es={...Q,dash:1,drop:.05,barspoon:5,tsp:5,tbsp:15,rinse:2,top_up:60},Ze=({amount:n,unit:e})=>(Qe(e)?n??0:1)*(es[e]??0);var et=(n,e)=>e==="ml"?Math.round(n):Math.round(n/Q[e]*10)/10;var ts=[[1/8,"\u215B"],[1/4,"\xBC"],[1/3,"\u2153"],[1/2,"\xBD"],[2/3,"\u2154"],[3/4,"\xBE"]];function tt(n,e){if(e!=="ml"&&e!=="cl"){let t=Math.floor(n),i=ts.find(([s])=>Math.abs(n-t-s)<.004);if(i)return`${t||""}${i[1]}`}return n.toLocaleString(x(),{maximumFractionDigits:2,useGrouping:!1})}var ri="other",$e=class{constructor(e,t,i){this.byId=new Map;this.versions=new Map;this.catalog=i,this.lists=e.lists,this.data=t,this.made=new Set(t.pours.map(a=>a.drink_id)),this.glasses=new Map(e.lists.glasses.map(a=>[a.id,a]));let s=new Map(t.drink_overrides.map(a=>[a.id,a])),r=new Map(t.version_overrides.map(a=>[a.id,a.photo_ids??[]])),o=[...e.versions.map(a=>({...a,name:q("versions",a.name),source:a.source&&q("sources",a.source),photo_ids:r.get(a.id)??[],builtin:!0})),...t.versions.map(a=>({...a,photo_ids:a.photo_ids??[],builtin:!1,by:t.people[a.created_by??""]}))],l=new Map;for(let a of o)this.versions.set(a.id,a),l.set(a.drink_id,[...l.get(a.drink_id)??[],a]);for(let a of[...e.drinks,...t.drinks]){let c=l.get(a.id);if(!c)continue;let h=s.get(a.id),d=h?.house_version_id??a.house_version_id,b=c.find(y=>y.id===d)??c[0];this.byId.set(a.id,{id:a.id,name:a.name??q("drinks",a.id),aliases:a.aliases,families:a.families,occasions:a.occasions??[],riff_of:a.riff_of,builtin:a.name==null,hidden:h?.hidden??!1,off_menu:(a.name==null?h?.off_menu:a.off_menu)??!1,photo_ids:(a.name==null?h?.photo_ids:a.photo_ids)??[],versions:[b,...c.filter(y=>y!==b)],house:b,classic:c[0]})}this.drinks=[...this.byId.values()].sort(B)}drink(e){return e?this.byId.get(e):void 0}version(e){return e?this.versions.get(e):void 0}borrowed(e){let t=this.byId.get(e.drink_id);if(!(!t||e.photo_ids.length))return t.classic.photo_ids.length?{id:t.classic.photo_ids[0],of:t.classic}:t.photo_ids.length?{id:t.photo_ids[0],of:null}:void 0}photo(e){return e.photo_ids[0]??this.borrowed(e)?.id}cover(e,t=e.house){return(t===e.house?e.photo_ids[0]:void 0)??this.photo(t)}riffs(e){return this.drinks.filter(t=>t.riff_of===e&&!t.hidden)}spirits(e){let t=e.versions.flatMap(i=>i.lines.filter(s=>s.unit!=="rinse").map(s=>this.catalog.root(s.ingredient_id)));return[...new Set(t)].filter(i=>i?.kind==="spirit")}fitting({family:e="",occasion:t="",spirit:i="",strong:s="",favourite:r=!1,unmade:o=!1}){let l=h=>(!i||this.spirits(h).some(d=>d.id===i))&&(!s||h.versions.some(d=>ss(d,this)===s));return{drinks:this.drinks.filter(h=>!h.hidden&&(!r||this.data.favourites.includes(h.id))&&(!o||!this.made.has(h.id))&&(!e||h.families.includes(e))&&(!t||h.occasions.includes(t))&&l(h)),versions:h=>[h.house,...h.versions.filter(d=>d!==h.house)].filter(d=>l({versions:[d]}))}}search(e,t={}){let{drinks:i,versions:s}=this.fitting(t);if(!e.trim())return i.map(a=>({drink:a}));let r=ke(e),o=q("versions","classic"),l=a=>{let c=s(a),h=y=>c.flatMap(A=>{let R=y(A);return R===void 0?[]:[{version:A,rank:R}]}),d=ne(r,[a.name,...a.builtin?[q("drinks",a.id,"en")]:[],...a.aliases]);if(d!==void 0)return c.map(y=>({version:y,rank:d}));let b=h(y=>y.name===o&&r(o)!==void 0?void 0:ne(r,[y.name,`${a.name} ${y.name}`]));return b.length?b.sort((y,A)=>y.rank-A.rank):h(y=>ne(r,y.lines.flatMap(A=>this.catalog.names(A.ingredient_id)))===void 0?void 0:10)};return i.map(a=>({drink:a,found:l(a)})).filter(({found:a})=>a.length).sort((a,c)=>a.found[0].rank-c.found[0].rank).flatMap(({drink:a,found:c})=>c.map(({version:h})=>({drink:a,version:h})))}withBrand(e,t={},i=[]){let s=this.catalog.brands(e,this.data.items);if(!s.length)return[];let{drinks:r,versions:o}=this.fitting(t),l=new Set(i.map(({version:c})=>c?.id)),a=r.flatMap(c=>o(c).flatMap(h=>l.has(h.id)?[]:[{drink:c,version:h}]));return s.map(c=>{let h=this.catalog.countsAs(c.ingredient_id);return{brand:c,hits:a.filter(({version:d})=>d.lines.some(b=>h.has(b.ingredient_id)))}}).filter(({hits:c})=>c.length).slice(0,3)}glassName(e,t=null){return e===ri?t??"":e?q("glasses",e):""}standIn(e){return this.glasses.get(e??"")?.stand_in}bottle(e){let t=e.item_id?this.data.items.find(i=>i.id===e.item_id):void 0;return t?P(t,this.catalog):""}},nt=n=>n!==null&&n<=1?1:n??1;function Z({amount:n,unit:e}){return u(`unit.${e}`,{count:nt(n),n:n===null?"":tt(n,e)})}function Ae(n,e,t=n.amount){return(n.unit==="piece"?nt(t)>1:!["slice","wedge","twist","leaf","sprig"].includes(n.unit))?e.name(n.ingredient_id):e.one(n.ingredient_id)}function si(n,e,t,i=1){let s=Se(n,t,i),r=e.inline(n.ingredient_id,Ae(n,e,s.amount));return Qe(n.unit)?["slice","wedge","twist","leaf","sprig"].includes(n.unit)?u(`unitOf.${n.unit}`,{count:nt(s.amount),n:tt(s.amount??1,n.unit),name:r}):n.unit==="piece"?`${Z(s)} ${r}`:u("unitOf.measure",{amount:Z(s),name:r}):r}var L=n=>new Intl.ListFormat(x(),{type:"conjunction"}).format(n);var ns={shake:.25,stir:.2,throw:.2,blend:.4,swizzle:.35,build:.1,muddle:.1,heat:0},is=["spirit","liqueur","fortified_wine","wine","beer_cider"];function oi(n,e){let{catalog:t}=e,[i,s]=[0,0];for(let l of n.lines){let a=t.get(l.ingredient_id)?.kind;if(!a||a==="fresh"||a==="pantry"||l.optional||l.how==="beside")continue;let c=t.abv(l.ingredient_id);if(c===null&&is.includes(a))return;let h=Ze(l);i+=h,s+=h*(c??0)/100}if(!i)return;let r=n.ice!=="none"||["shake","stir","throw","blend"].includes(n.method),o=n.lines.filter(l=>!di(l,t)&&l.how!=="beside").reduce((l,a)=>l+Ze(a),0);return 100*s/(i+(r?o*ns[n.method]:0))}var ai=15;function ss(n,e){let t=oi(n,e);return t===void 0?void 0:t<ai?"light":"strong"}function li(n,e){let t=oi(n,e);return t===void 0?"":t<.5?u("recipe.noAlcohol"):u("recipe.strength",{percent:Math.round(t)})}var rs=["piece","slice","wedge","twist","leaf","sprig"],di=(n,e)=>!n.how&&(n.unit==="top_up"||n.unit!=="rinse"&&e.is(n.ingredient_id,"fizzy"));function hi(n,e,t,i=1){let{catalog:s}=e,{method:r,ice:o,lines:l,garnish:a}=n,c=[],h=_=>L(_.map(W=>{let vt=s.inline(W.ingredient_id,Ae({...W,unit:W.unit==="piece"?"piece":"ml"},s,(W.amount??1)*i));return W.optional?u("make.optional",{name:vt}):vt})),d=(_,W)=>{W?W.length&&c.push(u(_,{list:h(W)})):c.push(u(_))},b=r==="heat",y=!["shake","stir","throw","blend","heat"].includes(r),A=r==="build"&&n.serves>1,R=n.glass==="heatproof"||n.glass==="coffee_mug",E=R||b||e.drink(n.drink_id)?.families.includes("hot"),Le=_=>s.get(_.ingredient_id)?.kind,D=l.filter(_=>_.how==="muddle"&&r!=="blend");r==="muddle"&&!D.length&&(D=l.filter(_=>!_.how&&(Le(_)==="fresh"||s.root(_.ingredient_id)?.id==="sugar")));let bt=l.filter(_=>_.unit==="rinse"),wt=l.filter(_=>_.how==="float"),yt=[...l,...a.map(_=>({..._,optional:!1}))].filter(_=>_.how==="rim"),_t=l.filter(_=>_.how==="drop"),Ne=l.filter(_=>_.how==="beside"),G=b?[]:l.filter(_=>di(_,s)&&!D.includes(_)),H=l.filter(_=>![...D,...bt,...wt,...yt,..._t,...Ne,...G].includes(_));y&&o==="none"&&!H.length&&!D.length&&([H,G]=[G.slice(0,1),G.slice(1)]),R&&!b&&!A?d("make.warm"):o==="none"&&!E&&!A&&d("make.chill"),d("make.rim",yt),d("make.rinse",bt),b||d(y?"make.muddleGlass":r==="stir"?"make.muddleMixing":"make.muddleShaker",D),b?(d("make.heat",H),H.some(_=>rs.includes(_.unit))&&d("make.steep"),d(n.serves>1?"make.serveMany":"make.pourOut")):A?(d("make.bowl",H),d("make.bowlTop",G),d(o==="none"?"make.serveMany":"make.serveManyIce")):y?(d(D.length?"make.add":"make.pour",H),r==="swizzle"?d(o==="crushed"||o==="none"?"make.swizzleCrushed":"make.swizzle"):o!=="none"&&d(`make.fill_${o}`),d("make.top",G),r!=="swizzle"&&H.length+D.length+G.length>1&&H.length+D.length>0&&d("make.stirGently")):(r==="shake"&&H.some(_=>s.is(_.ingredient_id,"foams"))?(d("make.dryShake",H),d("make.shakeAgain")):d(`make.${r}`,H),d(r==="blend"?"make.pourOut":`make.strain_${o}`),d("make.top",G)),d("make.float",wt),d("make.drop",_t),Ne.length&&c.push(u("make.beside",{list:L(Ne.map(_=>si(_,s,t,i)))}));let kt=a.filter(_=>_.how!=="rim").map(_=>si(_,s,t,i));return kt.length&&c.push(u("make.garnish",{list:L(kt)})),c}var os=3,as=["beer","wine","soft","other"],ze=class{constructor(e,t,i){this.data=e,this.catalog=t,this.book=i,this.matches=e.matches,this.used=M(e)}pick(e){return Jn(this.data,e)}bar(e){return this.data.bars.find(t=>t.id===e)}drink(e,t){let i=t===k?this.matches.drinks[e.id].at:[{bar_id:t,version_id:this.matches.bars[t].drinks[e.id]}],{bar_id:s,version_id:r}=i[0];return{version:this.book.version(r),match:this.matches.bars[s].versions[r],bar:this.bar(s),bars:i.map(o=>this.bar(o.bar_id))}}version(e,t){let i=t===k?this.used.map(l=>l.id):[t],s=l=>this.matches.bars[l].versions[e],r=Math.min(...i.map(l=>he.indexOf(s(l).state))),o=i.filter(l=>he.indexOf(s(l).state)===r);return{version:this.book.version(e),match:s(o[0]),bar:this.bar(o[0]),bars:o.map(l=>this.bar(l))}}thing({ingredient_id:e,item_id:t}){let i=this.data.items.find(s=>s.id===t);return i?i.label?P(i,this.catalog):this.catalog.inline(i.ingredient_id):this.catalog.inline(e)}from(e){return[...new Set(e.map(i=>i.bar_id))].map(i=>u("ready.from",{names:L(e.filter(s=>s.bar_id===i).map(s=>this.thing(s))),bar:this.bar(i).name})).join(", ")}names(e){return L(e.map(t=>this.catalog.inline(t)))}swaps(e){return L(e.map(t=>u("swap.one",{use:this.catalog.inline(t.use),for:this.catalog.inline(t.for)})))}past(e){let t=e?.length?ni(e,this.data,this.catalog):"";return t&&u("fresh.past",{reason:t})}text({match:e,bar:t,bars:i},s){let r=s===k&&this.used.length>1;if(e.state==="ready")return r?u("ready.readyAt",{bars:L(i.map(c=>c.name))}):u("ready.ready");let o=e.fetch.length?u(r?"ready.fetchAt":"ready.fetch",{list:this.from(e.fetch),bar:t.name}):"",l=e.buy.length?u("ready.short",{count:e.buy.length,list:this.names(e.buy)}):"",a=e.swaps.length?u(r&&e.state==="swap"?"swap.withAt":"swap.with",{list:this.swaps(e.swaps),bar:t.name}):"";return[l,o,a].filter(Boolean).join(" \xB7 ")}line(e,t){let i=l=>{let{made:a,from:c=[]}=this.catalog.get(l),h=c.map(d=>this.catalog.inline(d));return u(`made.${a??"other"}`,{from:L(h),a:h[0],b:h[1]})};if(e.how==="missing")return e.buy===t?u("ready.missing"):u("ready.missingBuy",{name:this.catalog.inline(e.buy)});if(e.how==="not_enough"){let l=this.data.settings.units;return u("ready.notEnough",{left:Z({amount:et(e.left,l),unit:l})})}if(e.how==="made")return i(e.made);if(e.how==="other_bottle")return u("ready.instead",{name:this.thing({ingredient_id:"",item_id:e.item_id})});if(e.how==="there")return"";let s=[this.from(e.fetch),e.made?i(e.made):""];if(e.how==="fetch")return s.filter(Boolean).join(" \xB7 ");let r=e.fetch.length?void 0:this.data.items.find(l=>l.id===e.item_id),o=this.catalog.inline(e.use);return[u("swap.line",{name:r?.label?`${o} (${P(r,this.catalog)})`:o}),...s].filter(Boolean).join(" \xB7 ")}served(e){let t=new Map;for(let r of e===k?this.used:[this.bar(e)])for(let o of this.matches.bars[r.id].served){if(e===k&&o.state==="fetch")continue;let l=t.get(o.item_id);l?l.bars.push(r):t.set(o.item_id,{one:o,bars:[r]})}let i=[...t.values()].map(({one:r,bars:o})=>{let l=this.data.items.find(d=>d.id===r.item_id),a=r.state==="fetch"?u("ready.fetchFrom",{bar:this.bar(r.bar_id).name}):e===k&&o.length<this.used.length?o[0].name:"",c=l?.label?this.catalog.name(l.ingredient_id):"",h={id:r.item_id,name:l?P(l,this.catalog):u("served.tapWater"),about:[c,l?.producer,a].filter(Boolean).join(" \xB7 "),fetch:r.state==="fetch",off:!!l?.off_menu,glass:l?l.glass??this.catalog.glass(l.ingredient_id):this.catalog.glass("still_water"),photo:l?.photo_ids[0]};return{one:r,offer:h}}),s=r=>r.one.item_id===null?1:r.one.state==="fetch"?2:0;return i.sort((r,o)=>s(r)-s(o)||r.offer.name.localeCompare(o.offer.name,x())),as.map(r=>({group:r,items:i.filter(o=>o.one.group===r).map(o=>o.offer)})).filter(r=>r.items.length)}first(e){let t=new Map;for(let s of e===k?this.used:[this.bar(e)]){let{first:r,versions:o}=this.matches.bars[s.id];for(let{item_id:l,drinks:a}of r){let c=this.data.items.find(d=>d.id===l),h=t.get(l)??{item:c,drinks:[]};t.set(l,h);for(let{drink_id:d,version_id:b}of a)h.drinks.some(y=>y.version.drink_id===d)||h.drinks.push({version:this.book.version(b),match:o[b],bar:s,bars:[s]})}}let i=({item:s})=>this.data.fresh[s.id]?.until??"";return[...t.values()].map(({item:s,drinks:r})=>({item:s,drinks:r.sort((o,l)=>he.indexOf(o.match.state)-he.indexOf(l.match.state)).slice(0,os)})).sort((s,r)=>i(s).localeCompare(i(r)))}versionName(e){let t=this.book.drink(e.drink_id);return t.versions.length>1?`${t.name} (${e.name})`:t.name}want(e){return this.data.wants.find(t=>t.drink_id===e&&!t.done_on)}};var ls=200,ds=1e4,it=class{constructor(){this.homeLanguage="";this.listeners=new Set;this.soon=()=>{clearTimeout(this.timer),this.timer=setTimeout(()=>{this.load()},ls)}}get now(){if(!(!this.data||!this.builtin)){if(!this.home||this.homeLanguage!==x()){let e=new ve(this.builtin,this.data.ingredients,this.data.ingredient_overrides),t=new $e(this.builtin,this.data,e);this.home={data:this.data,catalog:e,book:t,ready:new ze(this.data,e,t)},this.homeLanguage=x()}return this.home}}attach(e,t){return this.hass=e,this.listeners.add(t),this.listeners.size===1&&this.start(),()=>{this.listeners.delete(t),this.listeners.size||this.end()}}start(){this.hass.connection?.addEventListener("ready",this.soon),this.subscribe(),this.load()}subscribe(){if(this.stop)return;let e=this.hass.connection?.subscribeMessage(t=>!t?.orders&&this.soon(),{type:"swizzle/subscribe"});this.stop=e,e?.catch(()=>this.stop=void 0)}end(){this.hass?.connection?.removeEventListener("ready",this.soon),this.stop?.then(e=>e()).catch(()=>{}),this.stop=void 0,clearTimeout(this.timer)}async load(){try{this.builtin??=await _e.builtin(this.hass),this.data=await _e.data(this.hass),this.home=void 0,this.error=void 0,this.subscribe()}catch(e){this.error=e,clearTimeout(this.timer),this.listeners.size&&(this.timer=setTimeout(()=>{this.load()},ds))}for(let e of this.listeners)e()}},Te=new it;function hs(n){let e=n?.code;return e==="unknown_command"||e==="not_loaded"?u("card.notLoaded"):Mn(n)}var Ce=class extends O{constructor(){super(...arguments);this._tick=0;this._drawn=""}static{this.properties={hass:{attribute:!1},_config:{state:!0},_tick:{state:!0}}}setConfig(t){if(!t)throw new Error("No configuration");this._config=t}scheduleUpdate(){let t=An(this.hass);return t?t.then(()=>super.scheduleUpdate()):super.scheduleUpdate()}shouldUpdate(t){return!(t.size===1&&t.has("hass")&&this._detach&&this._drawn===x())}updated(){this._drawn=x(),this.follow()}connectedCallback(){super.connectedCallback(),this.hasUpdated&&this.follow()}disconnectedCallback(){super.disconnectedCallback(),this._detach?.(),this._detach=void 0}follow(){this.hass&&this.isConnected&&(this._detach??=Te.attach(this.hass,()=>this._tick++))}get home(){return Te.now}get problem(){return Te.error?hs(Te.error):""}},C=class extends Ce{getGridOptions(){return{columns:6,min_columns:4,rows:"auto"}}getCardSize(){return 4}at(e,t){return t!==k&&e.data.bars.length>1?e.data.bars.find(i=>i.id===t)?.name??"":""}render(){let{home:e,_config:t}=this;if(!t)return w;let i=e&&Xn(e.data,t.bar);if(!e||!i||this.problem)return this.frame(t.title,"",m`<p class="muted">${this.problem||u("common.loading")}</p>`);if(!("choice"in i)){let{title:o,path:l}=this.heading(e,k);return this.frame(t.title||o,l,m`<p class="muted">${"away"in i?u("card.barAway",{bar:i.away}):u("card.barGone")}</p>`)}let{title:s,path:r}=this.heading(e,i.choice);return this.frame(t.title||s,r,this.body(e,i.choice))}frame(e,t,i){return m`<ha-card>
      ${e?m`<h2>${t?m`<a href=${t} @click=${s=>z(s,t)}>${e}</a>`:e}</h2>`:w}
      ${i}
    </ha-card>`}more(e,t){return e?m`<a class="more" href=${t} @click=${i=>z(i,t)}>${u("card.more",{count:e})}</a>`:w}static{this.styles=$`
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
  `}},Me=$`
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
  .tile swizzle-photo,
  .tile .glass {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }
  .row .pic {
    min-width: 48px;
    text-align: center;
  }
  .row swizzle-photo {
    width: 48px;
    height: 48px;
  }
`,N=class extends Ce{change(e,t){let i={...this._config,[e]:t};(t===void 0||t==="")&&delete i[e],this._config=i,this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:i},bubbles:!0,composed:!0}))}check(e,t,i=!0){return m`<label class="check">
      <input type="checkbox" .checked=${this._config[e]??i}
        @change=${s=>{let r=s.target.checked;this.change(e,r===i?void 0:r)}} />
      <span>${u(t)}</span>
    </label>`}select(e,t,i){let s=this._config[e]??"",r=i.some(([o])=>o===s)?i:[...i,[s,u("card.gone")]];return m`<label>${u(t)}
      <select @change=${o=>this.change(e,o.target.value)}>
        ${r.map(([o,l])=>m`<option value=${o} ?selected=${o===s}>${l}</option>`)}
      </select>
    </label>`}rows(e){return m`<label>${u("card.rows")}
      <input type="number" inputmode="numeric" min="1" max="200" .value=${String(this._config[e]??"")} @change=${t=>{let i=Math.floor(Number(t.target.value));this.change(e,i>0?i:void 0)}} />
      <span class="hint">${u("card.rowsHint")}</span>
    </label>`}render(){let{home:e,_config:t}=this;if(!t)return w;if(!e||this.problem)return m`<p class="hint">${this.problem||u("common.loading")}</p>`;let i=e.data.bars.map(s=>[s.id,s.away?`${s.name} (${u("settings.away").toLocaleLowerCase(x())})`:s.name]);return m`
      ${this.fields(e)}
      ${i.length>1||t.bar?this.select("bar","card.bar",[["",u("tonight.all")],...i]):w}
      <label>${u("card.title")}
        <input type="text" maxlength="80" .value=${t.title??""} @input=${s=>this.change("title",s.target.value)} />
        <span class="hint">${u("card.titleHint")}</span>
      </label>
    `}static{this.styles=$`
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
  `}};function I(n,e,t){let i=window.customCards??=[];i.some(s=>s.type===n)||i.push({type:n,get name(){return u(e)},get description(){return u(t)},preview:!0,documentationURL:"https://github.com/viktr68/ha-swizzle#dashboard-cards"})}function T(n,e){customElements.get(n)||customElements.define(n,e)}var us=56;function Pe(n,e){let t=p[n??""];if(!t)return w;let i=e<=us,s=new URL(`./glasses/${i?"small/":""}${n}.webp?v=${t}`,import.meta.url);return m`<img class="glass" alt="" src=${s.href} width=${e} height=${e} style=${`flex: none; border-radius: ${i?8:12}px`} />`}var cs="/api/swizzle/photos",ps=24*3600,gs=12*3600*1e3,st=new Map;function ms(n,e,t){let i=`${cs}/${e}${t?"/thumb":""}`,s=st.get(i);if(s&&Date.now()-s.at<gs)return s.url;let r=n.callWS({type:"auth/sign_path",path:i,expires:ps}).then(o=>o.path);return r.catch(()=>st.delete(i)),st.set(i,{at:Date.now(),url:r}),r}var rt=class extends O{constructor(){super(...arguments);this.photoId="";this.small=!0;this._src="";this._of=""}static{this.properties={hass:{attribute:!1},photoId:{attribute:!1},small:{attribute:!1},_src:{state:!0}}}willUpdate(){let t=`${this.photoId}/${this.small}`;t!==this._of&&(this._of=t,this._src="",ms(this.hass,this.photoId,this.small).then(i=>{t===this._of&&(this._src=i)},()=>{}))}render(){return this._src?m`<img src=${this._src} alt="" />`:w}static{this.styles=$`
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
  `}};T("swizzle-photo",rt);function ce(n,e,t,i){return m`<span class="pic">${e?m`<swizzle-photo .hass=${n} .photoId=${e}></swizzle-photo>`:Pe(t,i)}</span>`}var ot=class extends C{static{this.getConfigElement=()=>document.createElement("swizzle-tonight-card-editor")}static{this.getStubConfig=()=>({})}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:4,rows:"auto"}}heading(e,t){let i=this.at(e,t);return{title:i?`${u("nav.tonight")} \xB7 ${i}`:u("nav.tonight"),path:v("tonight")}}body(e,t){let{book:i,ready:s}=e,r=i.drinks.filter(h=>!h.hidden&&!h.off_menu&&["ready","swap"].includes(s.drink(h,t).match.state)),{shown:o,more:l}=j(r,this._config.rows),a=this._config.view==="tiles",c=V(this._config.show_served)?s.served(t).map(({group:h,items:d})=>({group:h,items:d.filter(b=>!b.fetch&&!b.off)})).filter(h=>h.items.length):[];return m`
      ${o.length?m`<div class=${a?"tiles":"rows"}>${o.map(h=>this.drink(e,h,t,a))}</div>`:m`<p class="muted">${u("card.nothingReady")}</p>`}
      ${this.more(l,v("tonight"))}
      ${c.map(({group:h,items:d})=>m`<h3>${u(`served.${h}`)}</h3>
        <p>${d.map((b,y)=>m`${y?", ":""}${b.name}`)}</p>`)}
    `}drink({book:e,catalog:t,ready:i},s,r,o){let{version:l,bars:a,match:c}=i.drink(s,r),h=v("drinks","drink",s.id),d=r===k&&i.used.length>1?L(a.map(y=>y.name)):"",b=l.lines.map(y=>t.inline(y.ingredient_id)).join(", ");return m`<a class=${o?"tile":"row"} href=${h} @click=${y=>z(y,h)}>
      ${ce(this.hass,e.cover(s,l),l.glass,o?240:48)}
      <span class="what">
        <span>${s.name}</span>
        <span class="muted">${b.charAt(0).toLocaleUpperCase(x())+b.slice(1)}</span>
        ${c.swaps.length?m`<span class="muted">${u("swap.with",{list:i.swaps(c.swaps)})}</span>`:w}
        ${d?m`<span class="muted">${d}</span>`:w}
      </span>
    </a>`}static{this.styles=[C.styles,Me]}},at=class extends N{fields(){return m`
      ${this.select("view","card.view",[["",u("card.viewList")],["tiles",u("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_served","card.showServed")}
    `}};T("swizzle-tonight-card",ot);T("swizzle-tonight-card-editor",at);I("swizzle-tonight-card","card.tonightName","card.tonightAbout");var fs={past:"card.nothingPast",out:"card.nothingOut",low:"card.nothingLow"},lt=class extends C{static{this.getConfigElement=()=>document.createElement("swizzle-bar-card-editor")}static{this.getStubConfig=()=>({})}heading(e,t){return{title:this.at(e,t)||u("nav.bar"),path:v("bar")}}body(e,t){let i=Qn.filter(r=>V(this._config[`show_${r}`])),s=i.map(r=>({status:r,items:Zn(e.data,t,r)})).filter(r=>r.items.length);return s.length?m`${s.map(({status:r,items:o})=>this.section(e,t,r,o))}`:m`<p class="muted">${u(i.length===1?fs[i[0]]:i.length===2&&!i.includes("past")?"card.nothingWrong":"card.nothingAtAll")}</p>`}section({data:e,catalog:t},i,s,r){let o=i===k&&M(e).length>1,l=r.map(h=>({item:h,name:P(h,t)})).sort((h,d)=>h.name.localeCompare(d.name,x())),{shown:a,more:c}=j(l,this._config.rows);return m`<h3>${u(s==="past"?"fresh.pastTitle":`bar.${s}`)} · ${r.length}</h3>
      <div class="rows">
        ${a.map(({item:h,name:d})=>{let b=v("bar","item",h.id),y=o?e.bars.find(R=>R.id===h.bar_id)?.name??u("common.shared"):"",A=[h.label?t.name(h.ingredient_id):"",s==="past"?ue(h,e.fresh[h.id],t):"",y].filter(Boolean).join(" \xB7 ");return m`<a class="row" href=${b} @click=${R=>z(R,b)}>
            <span class="what"><span>${d}</span>${A?m`<span class="muted">${A}</span>`:w}</span>
          </a>`})}
      </div>
      ${this.more(c,v(s==="out"?"shopping":"bar"))}`}},dt=class extends N{fields(){return m`${this.check("show_past","card.showPast")} ${this.check("show_out","card.showOut")} ${this.check("show_low","card.showLow")} ${this.rows("rows")}`}};T("swizzle-bar-card",lt);T("swizzle-bar-card-editor",dt);I("swizzle-bar-card","card.barName","card.barAbout");function ui(n,{item:e,drinks:t},i,s){let{data:r,catalog:o}=n,l=v("bar","item",e.id),a=P(e,o),c=i===k&&M(r).length>1?r.bars.find(d=>d.id===e.bar_id)?.name??u("common.shared"):"",h=[e.label?o.name(e.ingredient_id):"",ue(e,r.fresh[e.id],o),c].filter(Boolean).join(" \xB7 ");return m`<div class="use">
    <span class="what">
      <a class="thing" href=${l} @click=${d=>z(d,l)}><span>${a}</span><span class="muted">${h}</span></a>
      ${t.length?m`<span class="for">${u("fresh.for")} ${t.map((d,b)=>m`${b?", ":""}${bs(n,d)}`)}</span>`:w}
    </span>
    ${s?m`<button class="icon" title=${u("fresh.dismiss")} aria-label=${`${u("fresh.dismiss")}: ${a}`} @click=${()=>s(e)}><ha-icon icon="mdi:close"></ha-icon></button>`:w}
  </div>`}function bs({book:n,ready:e},{version:t,match:i}){let s=v("drinks","drink",t.drink_id),r=[i.fetch.length?u("fresh.fetch"):"",i.swaps.length?e.swaps(i.swaps):""].filter(Boolean).join(", ");return m`<a href=${s} @click=${o=>z(o,s)}>${n.drink(t.drink_id).name}</a>${r?m` <span class="muted">(${r})</span>`:w}`}var ci=$`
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
`;var ht=class extends C{static{this.getConfigElement=()=>document.createElement("swizzle-first-card-editor")}static{this.getStubConfig=()=>({})}heading(e,t){let i=this.at(e,t);return{title:i?`${u("fresh.title")} \xB7 ${i}`:u("fresh.title"),path:v("tonight")}}body(e,t){let{shown:i,more:s}=j(e.ready.first(t),this._config.rows);return i.length?m`<div class="rows">${i.map(r=>ui(e,r,t))}</div>
      ${this.more(s,v("tonight"))}`:m`<p class="muted">${u("fresh.none")}</p>`}static{this.styles=[C.styles,ci,$`
      .rows {
        row-gap: 4px;
      }
      .use {
        align-items: flex-start;
      }
    `]}},ut=class extends N{fields(){return this.rows("rows")}};T("swizzle-first-card",ht);T("swizzle-first-card-editor",ut);I("swizzle-first-card","card.firstName","card.firstAbout");var ws={ready:"mdi:check-circle",swap:"mdi:swap-horizontal-circle",fetch:"mdi:walk",short:"mdi:cart-outline"};function pi({ready:n},e,t){return m`<span class="state ${e.match.state}"><ha-icon icon=${ws[e.match.state]}></ha-icon><span>${n.text(e,t)}</span></span>`}function gi({ready:n},{match:e}){let t=n.past(e.past);return t?m`<span class="state past"><ha-icon icon="mdi:clock-alert-outline"></ha-icon><span>${t}</span></span>`:w}var mi=$`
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
`,gu=$`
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
    min-width: 56px;
    text-align: center;
    line-height: 0;
    color: var(--secondary-text-color);
  }
  .pic swizzle-photo {
    width: 56px;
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
`;function ys(n,e,t){let i=v("bar","new",n,...t?[t]:[]);return m`<a class="pill" href=${i} aria-label=${`${u("ready.haveIt")}: ${e}`} @click=${s=>z(s,i)}>${u("ready.haveIt")}</a>`}function ct(n,e,t,i=1,s){return n.map((r,o)=>{let l=s?.found[o],a=Se(r,t,i),c=[r.how?u(`how.${r.how}`):"",e.bottle(r),r.note,r.optional?u("recipe.optional"):""].filter(Boolean);return m`<li>
      <span class="amount">${Z(a)}</span>
      <span class="what">${Ae(r,e.catalog,a.amount)}${c.length?m` <span class="about">${c.join(" \xB7 ")}</span>`:w}
        ${l&&l.how!=="there"?m`<span class="atbar ${l.how}">${s.ready.line(l,r.ingredient_id)}</span>`:w}
        ${l?.how==="missing"&&s.have?ys(l.buy,e.catalog.name(l.buy),s.have):w}
        ${l?.past?m`<span class="atbar">${s.ready.past(l.past)}</span>`:w}</span>
    </li>`})}function fi(n,e,t){let i=e.standIn(n.glass);return m`<div class="glassblock">
    ${Pe(n.glass,t)}
    <span>${e.glassName(n.glass,n.glass_text)}</span>
    ${i?m`<span class="about">${u("recipe.standIn",{glass:e.glassName(i)})}</span>`:w}
  </div>`}var Tu=$`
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
  .pill {
    display: inline-block;
    margin: 4px 0;
    padding: 6px 14px;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    text-decoration: none;
    color: var(--primary-color);
    border: 1px solid var(--divider-color);
    border-radius: 18px;
  }
  .check {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: var(--primary-text-color);
  }
  .check input {
    flex: none;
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
`,bi=$`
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
    gap: 4px;
    max-width: 120px;
    text-align: center;
    font-size: 15px;
  }
`;var pt=class extends C{static{this.getConfigElement=()=>document.createElement("swizzle-drink-card-editor")}static{this.getStubConfig=()=>({drink:"negroni"})}getCardSize(){return 5}getGridOptions(){return{columns:12,min_columns:6,rows:"auto"}}drink(e){return this._config.drink?e.book.drink(this._config.drink):void 0}heading(e){let t=this.drink(e);return{title:t?.name??u("card.drinkName"),path:t?v("drinks","drink",t.id):v("drinks")}}body(e,t){let{book:i,data:s,ready:r}=e,o=this.drink(e);if(!o)return m`<p class="muted">${u(this._config.drink?"card.drinkGone":"card.drinkPick")}</p>`;let l=o.versions.find(y=>y.id===this._config.version)??o.house,a=r.version(l.id,t),c=s.settings.units,h=v("drinks","make",l.id),d=li(l,i),b=i.photo(l);return m`
      ${b?m`<swizzle-photo .hass=${this.hass} .photoId=${b} .small=${!1}></swizzle-photo>`:w}
      <div class="top">
        <div class="about-it">
          ${o.versions.length>1?m`<div class="muted">${l.name}</div>`:w}
          ${d?m`<div class="muted">${d}</div>`:w}
          ${pi(e,a,t)}
          ${gi(e,a)}
        </div>
        ${fi(l,i,88)}
      </div>
      ${V(this._config.show_ingredients)?m`<ul class="lines">${ct(l.lines,i,c)}</ul>
            ${l.garnish.length?m`<h3>${u("recipe.garnish")}</h3><ul class="lines">${ct(l.garnish,i,c)}</ul>`:w}`:w}
      ${this._config.show_steps?m`<h3>${u("recipe.steps")}</h3><ol class="steps">${hi(l,i,c).map(y=>m`<li>${y}</li>`)}</ol>`:w}
      <a class="make" href=${h} @click=${y=>z(y,h)}>${u("drinks.make")}</a>
    `}static{this.styles=[bi,mi,C.styles,$`
      swizzle-photo {
        /* Wide enough for a photo taken upright to keep its glass. */
        aspect-ratio: 4 / 3;
        max-height: 340px;
        width: 100%;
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
    `]}},gt=class extends N{fields({book:e}){let t=e.drinks.filter(s=>!s.hidden||s.id===this._config.drink).sort(B),i=e.drink(this._config.drink??"")?.versions??[];return m`
      ${this.select("drink","card.drink",[["",u("card.drinkNone")],...t.map(s=>[s.id,s.name])])}
      ${i.length>1?this.select("version","card.version",[["",u("card.versionHouse")],...i.map(s=>[s.id,s.name])]):w}
      ${this.check("show_ingredients","card.showIngredients")}
      ${this.check("show_steps","card.showSteps",!1)}
    `}change(e,t){if(e==="drink"&&this._config.version){let{version:i,...s}=this._config;this._config=s}super.change(e,t)}};T("swizzle-drink-card",pt);T("swizzle-drink-card-editor",gt);I("swizzle-drink-card","card.drinkName","card.drinkAbout");var wi=(n,e)=>e.find(t=>t.id===n?.bar_id)?.id;var yi="water",_s=["drink","beer","wine","soft","other"],_i=n=>n==="drink"?u("nav.drinks"):u(`served.${n}`),ks={beer_cider:"beer",wine:"wine",fortified_wine:"wine",juice:"soft",mixer:"soft"},vs=n=>ks[n??""]??"other",xs=n=>n.version_id??n.item_id??n.ingredient_id??"";var Ss=n=>n.status!=="out"||n.spares>0,Ee=n=>n?.trim().toLocaleLowerCase()??null,$s=(n,e)=>n.ingredient_id===e.ingredient_id&&n.vintage===e.vintage&&Ee(n.label)===Ee(e.label)&&Ee(n.producer)===Ee(e.producer);function As({data:n,catalog:e,book:t,ready:i},s,r){let o=xs(s),l=t.version(s.version_id);if(l){let d=t.drink(l.drink_id),b=i.version(l.id,r),y=l===d.house?d.name:i.versionName(l);return{entry:s,key:o,group:"drink",name:y,glass:l.glass,photo:t.cover(d,l),can:b.match.state!=="short",off:d.off_menu,drink:d,version:l,found:b}}let a=n.items.find(d=>d.id===s.item_id);if(a){let d=new Set(i.used.map(E=>E.id)),b=n.items.filter(E=>Ss(E)&&(E.bar_id===null||d.has(E.bar_id))&&$s(E,a)),A=b.some(E=>E.bar_id===null||r===k||E.bar_id===r)?void 0:i.used.find(E=>b.some(Le=>Le.bar_id===E.id)),R=vs(e.get(a.ingredient_id)?.kind);return{entry:s,key:o,group:R,name:P(a,e),glass:a.glass??e.glass(a.ingredient_id),photo:a.photo_ids[0],can:b.length>0,off:a.off_menu,item:a,fetch:A}}if(s.ingredient_id!==yi)return;let h=(r===k?i.used.map(d=>d.id):[r]).some(d=>i.matches.bars[d].served.some(b=>b.item_id===null));return{entry:s,key:o,group:"soft",name:u("served.tapWater"),glass:e.glass(yi)??"highball",can:h,off:!1}}function zs(n,e,t,i=!1){let s=e.entries.flatMap(r=>As(n,r,t)??[]).filter(r=>!i||!r.off);return _s.map(r=>({group:r,things:s.filter(o=>o.group===r)})).filter(({things:r})=>r.length)}var ki=(n,e,t)=>zs(n,e,t,!0).map(({group:i,things:s})=>({group:i,things:s.filter(r=>r.can||!e.only_makeable)})).filter(({things:i})=>i.length),vi=(n,e)=>n.version?n.version.lines.map(t=>e.inline(t.ingredient_id)).join(", "):[n.item?.label?e.name(n.item.ingredient_id):"",n.item?.producer].filter(Boolean).join(" \xB7 ");var pc=24*3600*1e3;var mt=class extends C{static{this.getConfigElement=()=>document.createElement("swizzle-menu-card-editor")}static{this.getStubConfig=()=>({})}getCardSize(){return 6}getGridOptions(){return{columns:12,min_columns:4,rows:"auto"}}menu({data:e}){return e.menus.find(t=>t.id===this._config.menu)}heading(e,t){let i=this.menu(e),s=this.at(e,t);return i?{title:s?`${i.name} \xB7 ${s}`:i.name,path:v("menus","menu",i.id)}:{title:u("card.menuName"),path:v("menus")}}body(e,t){let i=this.menu(e);if(!i)return m`<p class="muted">${u(this._config.menu?"card.menuGone":"card.menuPick")}</p>`;let s=ki(e,i,t);if(!s.length)return m`<p class="muted">${u(i.entries.length?"card.menuEmpty":"menus.empty")}</p>`;let{shown:r,more:o}=j(s.flatMap(({things:a})=>a),this._config.rows),l=this._config.view==="tiles";return m`
      ${s.map(({group:a,things:c})=>{let h=c.filter(d=>r.includes(d));return h.length?m`${s.length>1?m`<h3>${_i(a)}</h3>`:w}
          <div class=${l?"tiles":"rows"}>${h.map(d=>this.thing(e,d,t,l))}</div>`:w})}
      ${this.more(o,v("menus","menu",i.id))}
    `}thing({catalog:e,ready:t},i,s,r){let o=V(this._config.show_ingredients)?vi(i,e):"",l=s===k&&t.used.length>1,a=!i.can||!l?"":i.found?L(i.found.bars.map(b=>b.name)):t.used.find(b=>b.id===i.item?.bar_id)?.name??"",c=i.drink?v("drinks","drink",i.drink.id):i.item?v("bar","item",i.item.id):"",h=`${r?"tile":"row"}${i.can?"":" out"}`,d=m`${ce(this.hass,i.photo,i.glass,r?240:48)}
      <span class="what">
        <span>${i.name}</span>
        ${o?m`<span class="muted">${o.charAt(0).toLocaleUpperCase(x())+o.slice(1)}</span>`:w}
        ${i.can?w:m`<span class="muted now">${u("guest.unavailable")}</span>`}
        ${a?m`<span class="muted">${a}</span>`:w}
      </span>`;return c?m`<a class=${h} href=${c} @click=${b=>z(b,c)}>${d}</a>`:m`<div class=${h}>${d}</div>`}static{this.styles=[C.styles,Me,$`
      .out {
        color: var(--secondary-text-color);
      }
      .out .pic {
        opacity: 0.5;
      }
      .now {
        font-style: italic;
      }
    `]}},ft=class extends N{change(e,t){if(e==="menu"){let{data:i}=this.home,s=a=>wi(i.menus.find(c=>c.id===a),M(i)),{bar:r,...o}=this._config,l=r===s(o.menu)?s(t):r;this._config={...o,...l&&{bar:l}}}super.change(e,t)}fields({data:e}){return m`
      ${this.select("menu","card.menu",[["",u("card.menuNone")],...e.menus.map(t=>[t.id,t.name])])}
      ${this.select("view","card.view",[["",u("card.viewList")],["tiles",u("card.viewTiles")]])}
      ${this.rows("rows")}
      ${this.check("show_ingredients","card.showIngredients")}
    `}};T("swizzle-menu-card",mt);T("swizzle-menu-card-editor",ft);I("swizzle-menu-card","card.menuName","card.menuAbout");var xi=document.documentElement,Si=()=>{He(xi.lang)};new MutationObserver(Si).observe(xi,{attributeFilter:["lang"]});Si();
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
