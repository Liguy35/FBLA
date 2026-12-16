/* ==========================================================================
   menu-data.js – Delany's Public House menu data
   --------------------------------------------------------------------------
   Source: Delany's Public House printed Lunch, Dinner, and Kids menus
           (see Credits in README.md).

   This file only STORES data. All ordering logic lives in the js/ folder.

   How each menu item is stored:
     id          – unique text id used by the program (never shown to users)
     name        – name shown to the customer
     description – short description from the printed menu
     section     – id of the menu section it is listed under (see MENU_SECTIONS)
     price       – price for each meal period the item is served at.
                   Example: { lunch: 10, dinner: 12 }
                   If a meal period is missing, the item is NOT served then.
     stock       – how many can still be ordered today.
                   SAMPLE NUMBERS for the demo – not real inventory.
                   0 means sold out.
     choices     – (optional) list of choice groups. The customer picks ONE
                   option from each group. "required: true" means they must
                   pick before adding to the cart. "extra" is the added cost.
     addOns      – (optional) extras the customer may add (any number).
     advisory    – (optional) true if the item carries the menu's
                   raw/undercooked food warning (marked * on the menu).
     schedule    – (optional) extra time limits beyond lunch/dinner.
     kidsOnly    – (optional) true for kids meals (ages 12 & under only).
   ========================================================================== */


/* ---------- Shared option lists (reused by several items) ---------- */

// Protein add-ons offered on the salads and the rigatoni
const PROTEIN_ADD_ONS = [
    { name: "Chicken", price: 8 },
    { name: "Salmon", price: 10 },
    { name: "Grilled Shrimp", price: 10 }
];

// Every lunch handheld is "served with choice of hand-cut fries, Irish Tayto, or side salad"
const HANDHELD_SIDE_CHOICE = {
    label: "Side",
    required: true,
    options: [
        { name: "Hand-cut fries", extra: 0 },
        { name: "Irish Tayto", extra: 0 },
        { name: "Side salad", extra: 0 }
    ]
};

// Every kids meal comes with a complimentary glass of Irish squash
const KIDS_DRINK_CHOICE = {
    label: "Complimentary Irish squash",
    required: true,
    options: [
        { name: "Blackcurrant", extra: 0 },
        { name: "Orange", extra: 0 }
    ]
};


/* ---------- Menu sections, in the order they are displayed ----------
   Each item's "section" field matches one of these ids.
   Some sections have a different name at lunch and dinner (like the
   classics), and some only appear at one meal (no name = not shown).
   "note" is an optional line shown under the section heading. */

const MENU_SECTIONS = [
    { id: "appetizers",   lunch: "Shareable Appetizers",  dinner: "Shareable Appetizers" },
    { id: "soups-salads", lunch: "Soups and Salads",      dinner: "Soups and Salads" },
    { id: "handhelds",    lunch: "Main Street Handhelds",
      note: "Served with choice of hand-cut fries, Irish Tayto, or side salad" },
    { id: "classics",     lunch: "LWR Classics",          dinner: "Main Street Classics" },
    { id: "mains",                                        dinner: "LWR Mains" },
    { id: "sunday-roast",                                 dinner: "The Sunday Roast",
      note: "Available Sundays from 4:00 PM until sold out" },
    { id: "sweet-shop",   lunch: "The Sweet Shop",        dinner: "The Sweet Shop",
      note: "All desserts $10" },
    { id: "kids",         lunch: "Kids Menu",             dinner: "Kids Menu",
      note: "All kids meals $12 · For ages 12 & under · Served with a complimentary glass of Irish squash" }
];

// Kids meals are for ages 12 and under (from the Kids menu)
const KIDS_MAX_AGE = 12;


/* ---------- All menu items ---------- */

const MENU_ITEMS = [

    /* ===== Shareable Appetizers (lunch & dinner) ===== */
    {
        id: "shrimp-cocktail",
        name: "Classic Shrimp Cocktail",
        description: "D.P.H. Marie Rose & cocktail sauce",
        section: "appetizers",
        price: { lunch: 19, dinner: 19 },
        stock: 20
    },
    {
        id: "chicken-bites",
        name: "Buttermilk Chicken Bites",
        description: "Boneless spice-rubbed chicken bites tossed in a whiskey sweet & sour glaze",
        section: "appetizers",
        price: { lunch: 15, dinner: 15 },
        stock: 30
    },
    {
        id: "salmon-boxty",
        name: "Smoked Salmon Boxty",
        description: "Crisp potato cake, sour cream, chives & caviar",
        section: "appetizers",
        price: { lunch: 16, dinner: 16 },
        stock: 0   // SAMPLE: sold out, to demonstrate unavailable items
    },
    {
        id: "spring-rolls",
        name: "Irish Spring Rolls",
        description: "Served with whole grain mustard & curry sauce",
        section: "appetizers",
        price: { lunch: 12, dinner: 12 },
        stock: 25,
        choices: [
            {
                label: "Filling",
                required: true,
                options: [
                    { name: "Corned beef & cabbage", extra: 0 },
                    { name: "Chicken spice bag", extra: 0 },
                    { name: "Vegetarian", extra: 0 }
                ]
            }
        ]
    },
    {
        id: "smash-sliders",
        name: "Smash Burger Sliders",
        description: "With American cheese",
        section: "appetizers",
        price: { lunch: 15, dinner: 15 },
        stock: 25
    },
    {
        id: "jambon",
        name: "Jambon",
        description: "Flaky puff pastry, Irish cheddar, roasted ham, creamy bechamel",
        section: "appetizers",
        price: { lunch: 12, dinner: 12 },
        stock: 20
    },
    {
        id: "lahinch-platter",
        name: "Lahinch Links Platter",
        description: "Bangers, black pudding, white pudding, Irish sausage rolls with mustard, Irish cheddar, & Branston pickle relish",
        section: "appetizers",
        price: { lunch: 28, dinner: 28 },
        stock: 4   // SAMPLE: low stock, to demonstrate inventory limits
    },
    {
        id: "chip-butty",
        name: "Brennan's Chip Butty",
        description: "French fry sandwich on Irish sliced pan bread with Irish butter",
        section: "appetizers",
        price: { lunch: 9, dinner: 9 },
        stock: 30,
        addOns: [
            { name: "Sharp Irish Cheddar", price: 2 },
            { name: "Irish Bangers", price: 3 },
            { name: "Irish Rashers", price: 3 }
        ]
    },
    // The fries toppings cost different amounts at lunch and dinner,
    // so the fries are stored as two separate items.
    {
        id: "fries-lunch",
        name: "Hand-Cut French Fries",
        description: "Hand cut and fried",
        section: "appetizers",
        price: { lunch: 10 },
        stock: 50,
        choices: [
            {
                label: "Style",
                required: false,
                options: [
                    { name: "Cheesy", extra: 2 },
                    { name: "Curry", extra: 2 },
                    { name: "Cheesy Curry", extra: 4 }
                ]
            }
        ]
    },
    {
        id: "fries-dinner",
        name: "Hand-Cut French Fries",
        description: "Hand cut and fried",
        section: "appetizers",
        price: { dinner: 10 },
        stock: 50,
        choices: [
            {
                label: "Style",
                required: false,
                options: [
                    { name: "Cheesy", extra: 2 },
                    { name: "Curry", extra: 3 },
                    { name: "Cheesy Curry", extra: 3 }
                ]
            }
        ]
    },

    /* ===== Soups and Salads (lunch & dinner) ===== */
    {
        id: "seafood-chowder",
        name: "Seafood Chowder",
        description: "Clams, shrimp, and white fish served with whole grain bread & Irish butter",
        section: "soups-salads",
        price: { lunch: 10, dinner: 12 },
        stock: 25
    },
    {
        id: "cock-a-leekie",
        name: "Cock-a-Leekie",
        description: "Roasted chicken, celery, onion, leeks and savory chicken broth",
        section: "soups-salads",
        price: { lunch: 10, dinner: 10 },
        stock: 25
    },
    {
        id: "wedge-salad",
        name: "Wedge Salad",
        description: "Smoked bacon, roasted tomatoes, Stilton, Lakewood \"Ranch\" dressing, herb infused balsamic reduction",
        section: "soups-salads",
        price: { lunch: 16, dinner: 16 },
        stock: 20,
        addOns: PROTEIN_ADD_ONS
    },
    {
        id: "caesar-salad",
        name: "Delany's Caesar",
        description: "Garlic & herb croutons, anchovy dressing, parmesan cheese",
        section: "soups-salads",
        price: { lunch: 14, dinner: 14 },
        stock: 20,
        addOns: PROTEIN_ADD_ONS
    },

    /* ===== Main Street Handhelds (lunch only) ===== */
    {
        id: "reuben",
        name: "Corned Beef Reuben",
        description: "Sauerkraut, swiss, Marie Rose sauce, marble rye",
        section: "handhelds",
        price: { lunch: 17 },
        stock: 20,
        choices: [HANDHELD_SIDE_CHOICE]
    },
    {
        id: "sunday-roast-sandwich",
        name: "The Sunday Roast",
        description: "Sliced sirloin, caramelized mushrooms & onions, Guinness gravy",
        section: "handhelds",
        price: { lunch: 18 },
        stock: 15,
        choices: [HANDHELD_SIDE_CHOICE]
    },
    {
        id: "surf-turf-sandwich",
        name: "Surf and Turf Fish Sandwich",
        description: "Beer battered cod filet, smoked bacon, shredded lettuce & tomato, lemon herb aioli",
        section: "handhelds",
        price: { lunch: 16 },
        stock: 15,
        choices: [HANDHELD_SIDE_CHOICE]
    },
    {
        id: "chicken-fillet-roll",
        name: "Chicken Fillet Roll",
        description: "Crispy fried chicken cutlet, Irish butter, shredded lettuce, sliced tomato",
        section: "handhelds",
        price: { lunch: 16 },
        stock: 20,
        choices: [
            {
                label: "Sauce",
                required: true,
                options: [
                    { name: "Southwest sauce", extra: 0 },
                    { name: "Sweet chili", extra: 0 }
                ]
            },
            HANDHELD_SIDE_CHOICE
        ],
        addOns: [
            { name: "Dubliner Irish cheese", price: 2 }
        ]
    },
    {
        id: "gba-burger",
        name: "G.B.A. Burger",
        description: "American cheese, bacon, lettuce, tomato, onion",
        section: "handhelds",
        price: { lunch: 19 },
        stock: 25,
        choices: [HANDHELD_SIDE_CHOICE],
        advisory: true
    },
    {
        id: "delany-burger-lunch",
        name: "The Delany Burger",
        description: "Irish white cheddar, Irish bacon, Branston pickle relish",
        section: "handhelds",
        price: { lunch: 19 },
        stock: 25,
        choices: [HANDHELD_SIDE_CHOICE],
        advisory: true
    },
    {
        id: "veggie-wrap",
        name: "Veggie Wrap",
        description: "House made falafel, shredded lettuce, tomato, pickled red onion, raita yogurt sauce & tahini served on toasted lavash",
        section: "handhelds",
        price: { lunch: 17 },
        stock: 15,
        choices: [HANDHELD_SIDE_CHOICE]
    },

    /* ===== Classics (lunch: "LWR Classics", dinner: "Main Street Classics") ===== */
    {
        id: "fish-chips",
        name: "Fish & Chips",
        description: "Tartar sauce, lemon, hand-cut fries",
        section: "classics",
        price: { lunch: 22, dinner: 22 },
        stock: 30
    },
    {
        id: "chicken-curry",
        name: "Traditional Irish Chicken Curry",
        description: "With peppers & onions, served with basmati rice & fries",
        section: "classics",
        price: { dinner: 22 },
        stock: 20
    },
    {
        id: "shepherds-pie",
        name: "Shepherd's Pie",
        description: "Ground beef, peas, carrots, whipped potato, Guinness gravy",
        section: "classics",
        price: { lunch: 24, dinner: 24 },
        stock: 20
    },
    {
        id: "fishermans-pie",
        name: "Fisherman's Pie",
        description: "Braised leeks, roast potato, sweet peas, savory broth, flaky pie crust",
        section: "classics",
        price: { lunch: 25, dinner: 25 },
        stock: 15
    },
    {
        id: "bangers-mash",
        name: "Bangers & Mash",
        description: "Crispy onions & whiskey onion gravy",
        section: "classics",
        price: { lunch: 24, dinner: 24 },
        stock: 20
    },
    {
        id: "spice-bag",
        name: "Spice Bag",
        description: "Hand cut tallow fries, peppers & onions, signature spice blend, curry sauce sidekick",
        section: "classics",
        price: { lunch: 18, dinner: 18 },   // base price = Crispy Chicken
        stock: 25,
        choices: [
            {
                label: "Protein",
                required: true,
                options: [
                    { name: "Crispy Chicken", extra: 0 },   // $18
                    { name: "Irish Bangers", extra: 2 },    // $20
                    { name: "Crispy Shrimp", extra: 4 }     // $22
                ]
            }
        ]
    },

    /* ===== LWR Mains (dinner only) ===== */
    {
        id: "lamb-shank",
        name: "Braised Lamb Shank",
        description: "Oven roasted potatoes & carrots, buttered green beans, rosemary au jus",
        section: "mains",
        price: { dinner: 38 },
        stock: 5   // SAMPLE: low stock
    },
    {
        id: "pan-seared-salmon",
        name: "Pan Seared Salmon",
        description: "Braised leeks, butter beans, tomatoes, dill crema",
        section: "mains",
        price: { dinner: 30 },
        stock: 12
    },
    {
        id: "white-fish",
        name: "Oven Roasted White Fish",
        description: "Scalloped potatoes, white wine sauce, fresh herbs, buttered crumb topping",
        section: "mains",
        price: { dinner: 26 },
        stock: 12
    },
    {
        id: "rigatoni",
        name: "Rigatoni Arrabbiata",
        description: "Tomatoes, roasted peppers & onions, rigatoni pasta, topped with whipped ricotta & garlic bread",
        section: "mains",
        price: { dinner: 23 },
        stock: 20,
        addOns: PROTEIN_ADD_ONS
    },
    {
        id: "delany-burger-dinner",
        name: "The Delany Burger",
        description: "Irish white cheddar, Irish bacon, Branston pickle relish",
        section: "mains",
        price: { dinner: 19 },
        stock: 25,
        advisory: true
    },
    {
        id: "steak-sandwich",
        name: "Grilled Steak Sandwich",
        description: "Fire roasted peppers, onions, Boursin & arugula on house made focaccia",
        section: "mains",
        price: { dinner: 29 },
        stock: 15,
        advisory: true,
        choices: [
            {
                label: "Add a sauce",
                required: false,
                options: [
                    { name: "Horseradish crema", extra: 2 },
                    { name: "Peppercorn sauce", extra: 2 },
                    { name: "Garlic aioli", extra: 2 }
                ]
            }
        ]
    },
    {
        id: "pork-chop",
        name: "Double Thick Hatfield Premium Reserve Pork Chop",
        description: "Whipped potatoes, grilled asparagus, bourbon mustard cream",
        section: "mains",
        price: { dinner: 32 },
        stock: 6   // SAMPLE: low stock
    },

    /* ===== The Sunday Roast (dinner, Sundays from 4:00 PM until sold out) ===== */
    {
        id: "sunday-roast",
        name: "The Sunday Roast",
        description: "Top sirloin, oven roasted potatoes & carrots, buttered green beans, Yorkshire pudding, Guinness gravy",
        section: "sunday-roast",
        price: { dinner: 38 },   // $38 on Delany's website (Dec 16, 2026); the printed menu showed $35
        stock: 10,
        schedule: { day: "Sunday", startHour: 16 }   // 16 = 4:00 PM
    },

    /* ===== The Sweet Shop – all desserts $10 (lunch & dinner) ===== */
    {
        id: "tarte-tatin",
        name: "Apple Tarte Tatin",
        description: "Puff pastry, sliced apples, cinnamon, vanilla ice cream",
        section: "sweet-shop",
        price: { lunch: 10, dinner: 10 },
        stock: 15
    },
    {
        id: "key-lime-pie",
        name: "Key Lime Pie",
        description: "Graham cracker crust, whipped cream",
        section: "sweet-shop",
        price: { lunch: 10, dinner: 10 },
        stock: 15
    },
    {
        id: "cheesecake",
        name: "NY Style Cheesecake",
        description: "Baileys crème anglaise, whipped cream & shaved chocolate",
        section: "sweet-shop",
        price: { lunch: 10, dinner: 10 },
        stock: 15
    },
    {
        id: "eclairs",
        name: "Chocolate Dipped Eclairs",
        description: "Whipped cream filling, whiskey brown butter, & sea salt caramel sauce",
        section: "sweet-shop",
        price: { lunch: 10, dinner: 10 },
        stock: 15
    },

    /* ===== Kids Menu – all kids meals $12, ages 12 & under ===== */
    {
        id: "kids-tenders",
        name: "\"I'm not hungry\"",
        description: "Country style chicken tenders with hand cut fries",
        section: "kids",
        price: { lunch: 12, dinner: 12 },
        stock: 30,
        choices: [KIDS_DRINK_CHOICE],
        kidsOnly: true
    },
    {
        id: "kids-sliders",
        name: "\"I don't want anything\"",
        description: "Kids smash burger sliders with American cheese and hand cut fries",
        section: "kids",
        price: { lunch: 12, dinner: 12 },
        stock: 30,
        choices: [KIDS_DRINK_CHOICE],
        kidsOnly: true
    },
    {
        id: "kids-mac",
        name: "\"I don't know\"",
        description: "Kids Mac N' Cheese",
        section: "kids",
        price: { lunch: 12, dinner: 12 },
        stock: 30,
        choices: [KIDS_DRINK_CHOICE],
        kidsOnly: true
    },
    {
        id: "kids-grilled-cheese",
        name: "\"Can we go\"",
        description: "Grilled cheese and hand cut fries",
        section: "kids",
        price: { lunch: 12, dinner: 12 },
        stock: 30,
        choices: [KIDS_DRINK_CHOICE],
        kidsOnly: true
    },
    {
        id: "kids-shepherds-pie",
        name: "\"I'm too tired\"",
        description: "Mini shepherd's pie",
        section: "kids",
        price: { lunch: 12, dinner: 12 },
        stock: 20,
        choices: [KIDS_DRINK_CHOICE],
        kidsOnly: true
    },
    {
        id: "kids-bangers-mash",
        name: "\"I'll eat later\"",
        description: "Kids bangers & mash",
        section: "kids",
        price: { lunch: 12, dinner: 12 },
        stock: 20,
        choices: [KIDS_DRINK_CHOICE],
        kidsOnly: true
    },
    {
        id: "soft-serve",
        name: "Soft Serve Ice Cream",
        description: "From our ice cream shop",
        section: "kids",
        price: { lunch: 3.50, dinner: 3.50 },
        stock: 40
    }
];
