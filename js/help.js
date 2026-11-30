/* ==========================================================================
   js/help.js – Help page (common questions + Q&A helper)
   --------------------------------------------------------------------------
   The common questions list and the Q&A helper that answers questions typed in
   the customer's own words.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Help page ----------
   The Q&A helper answers questions typed in the customer's own words.
   How it works:
     1. Clean the question: lowercase, remove punctuation, drop plural "s".
     2. Swap synonyms for one main word ("cost" and "how much" -> "price").
     3. Pass the question to a list of "answer finders", in order. Each one
        checks for one kind of question and returns an answer, or null if
        the question isn't its kind:
          - Irish menu words ("what's a rasher?")
          - one event ("when is Lunch with Santa?")
          - sold-out and low-stock lists
          - price searches ("what's under $15?", "cheapest dessert")
          - menu section lists ("what desserts do you have?")
          - one menu item: price, stock, options, "how much for 3?"
          - help topics (budget, tax, hours, ...), scored by keywords
     4. If no finder knows the answer, say so and suggest questions.
   Answers use live data (stock, cart, budget, time) and can include
   buttons like "Add to Cart" so the customer can act right away. */

// Words that mean the same thing are changed to one main word
const SYNONYMS = {
    cost: "price", much: "price", dollar: "price", pricey: "price",
    sold: "available", stock: "available", left: "available", availability: "available",
    serve: "available", served: "available",
    child: "kid", children: "kid", childrens: "kid", toddler: "kid",
    spend: "budget", afford: "budget", money: "budget", spending: "budget",
    owe: "total", bill: "total", basket: "cart",
    open: "hour", opening: "hour", close: "hour", closing: "hour", kitchen: "hour",
    pick: "pickup", collect: "pickup", ready: "pickup",
    remove: "change", delete: "change", edit: "change", update: "change", quantity: "change",
    allergen: "allergy", gluten: "allergy", dairy: "allergy", nut: "allergy", peanut: "allergy",
    address: "location", where: "location", directions: "location", phone: "location", call: "location",
    pay: "payment", card: "payment", cash: "payment",
    receipt: "summary", report: "summary", print: "summary", confirmation: "summary",
    asterisk: "star", undercooked: "star", raw: "star",
    maximum: "limit", max: "limit",
    veggie: "vegetarian", meatless: "vegetarian", vegan: "vegetarian",
    recommend: "popular", recommendation: "popular", best: "popular", favorite: "popular",
    favourite: "popular", good: "popular",
    choice: "option", side: "option", extra: "option", addon: "option", topping: "option",
    sauce: "option", come: "option", add: "option",
    mix: "both", combine: "both", switch: "both",
    cannot: "cant", unavailable: "cant", disabled: "cant"
};

// Common words that don't help find the answer
const STOP_WORDS = ["the", "a", "an", "is", "are", "i", "me", "my", "do", "does", "you", "your",
    "of", "to", "for", "it", "in", "on", "and", "or", "what", "whats", "please",
    "with", "get", "have", "has", "there", "this", "that", "at", "be", "any", "some", "can"];

// True if a cleaned word is a stop word. Stop words are cleaned the same way
// as question words, so "does" (cleaned to "doe") is still caught.
function isStopWord(word) {
    return STOP_WORDS.some(stopWord => normalizeWord(stopWord) === word);
}

// Words that appear in many item names, so they don't identify one item
const GENERIC_NAME_WORDS = ["irish", "classic", "traditional", "the"];

// Words that point to a menu section
const SECTION_WORDS = {
    appetizer: "appetizers", starter: "appetizers", app: "appetizers", shareable: "appetizers",
    soup: "soups-salads", salad: "soups-salads",
    handheld: "handhelds",
    classic: "classics",
    main: "mains", entree: "mains",
    dessert: "sweet-shop", sweet: "sweet-shop",
    kid: "kids"
};

// Number words a customer might type instead of digits
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };

// Irish menu words, explained in our own words.
// Source: "The Craictionary" glossary on Delany's printed menu.
const GLOSSARY = [
    { terms: ["rasher"], text: "Rashers are Irish bacon." },
    { terms: ["banger"], text: "Bangers are Irish sausages." },
    { terms: ["butty"], text: "A butty is an Irish sandwich. Delany's Brennan's Chip Butty is a fries sandwich on Irish sliced bread with Irish butter.", itemId: "chip-butty" },
    { terms: ["spice bag", "spicebag"], text: "A spice bag is an Irish takeaway favorite: crispy chicken, chips (fries), peppers, and onions tossed in a spice blend.", itemId: "spice-bag" },
    { terms: ["crisp"], text: "In Ireland, crisps are what Americans call potato chips." },
    { terms: ["chip"], text: "In Ireland, chips are fries. (Potato chips are called crisps.)" },
    { terms: ["tayto"], text: "Tayto is a well-known Irish brand of crisps (potato chips). It's one of the side choices for the lunch handhelds." },
    { terms: ["boxty"], text: "A boxty is an Irish potato cake. Delany's serves a Smoked Salmon Boxty with sour cream, chives, and caviar.", itemId: "salmon-boxty" },
    { terms: ["squash"], text: "Irish squash is a fruit drink made from syrup mixed with water. Every kids meal comes with a free glass, blackcurrant or orange." }
];

// The last menu items the helper talked about, so follow-up questions
// like "what options does it have?" know what "it" means
let lastHelpItems = [];

// Help topics. Each has keywords to match and an answer function.
// "weak" keywords are very common words, so they count for half a point.
// "faq" topics are also listed under Common Questions.
const HELP_TOPICS = [
    {
        id: "how-to-order", faq: "How do I place an order?",
        keywords: ["start", "place", "buy", "ordering", "step"],
        weak: ["how", "order"],
        answer: () => "Open the Menu, choose Lunch or Dinner, and press Add to Cart on any item. " +
            "Pick your options and quantity, then go to your Cart. Enter your name and a pickup time and press Place Order.",
        actions: () => [{ label: "Open the Menu", page: "menu" }]
    },
    {
        id: "unavailable", faq: "Why can't I order some items?",
        keywords: ["cant", "why", "grey", "gray", "available"],
        answer: () => {
            const soldOut = MENU_ITEMS.filter(item => item.stock <= 0).map(item => item.name);
            let text = "Items show Unavailable when they are sold out, or when they are only served at certain times (the Sunday Roast dinner is served Sundays from 4:00 PM).";
            text += soldOut.length > 0
                ? " Sold out right now: " + [...new Set(soldOut)].join(", ") + "."
                : " Nothing is sold out right now.";
            return text;
        }
    },
    {
        id: "sunday-roast", faq: "When can I get the Sunday Roast?",
        keywords: ["sunday", "roast"],
        answer: () => {
            const roast = findItemById("sunday-roast");
            const reason = getUnavailableReason(roast);
            const status = reason === ""
                ? `It's available right now (${roast.stock} left).`
                : reason === "Sold out" ? "It's sold out for today." : "It isn't being served right now.";
            return `The Sunday Roast dinner (${formatMoney(roast.price.dinner)}) is served Sundays from 4:00 PM until sold out. ${status} ` +
                `There is also a Sunday Roast sandwich on the lunch menu (${formatMoney(findItemById("sunday-roast-sandwich").price.lunch)}) every day.`;
        },
        actions: () => [{ label: "See the Sunday Roast", section: "sunday-roast", meal: "dinner" }]
    },
    {
        id: "hours", faq: "What are the kitchen hours?",
        keywords: ["hour", "late", "early", "day"],
        answer: () => `The kitchen serves from ${formatClock(KITCHEN_OPEN_HOUR * 60)} to ${formatClock(KITCHEN_CLOSE_HOUR * 60)} every day, ` +
            `so online pickups must be in those hours. ${describeEarliestPickup()}`
    },
    {
        id: "pickup", faq: "When will my order be ready?",
        keywords: ["pickup", "when", "long", "wait", "time"],
        answer: () => `Please allow about ${PREP_MINUTES} minutes for the kitchen to prepare your food. ` +
            `In the Cart, the pickup time starts on "ASAP" (as soon as possible), or you can pick a later time today from the list. ${describeEarliestPickup()}`
    },
    {
        id: "budget", faq: "How does the budget work?",
        keywords: ["budget"],
        answer: () => {
            let text = "Type an amount in the budget box on the Menu or Cart page. Items that cost more than you have left are labeled \"Over budget\", " +
                "and you can check \"Only show items that fit\" to hide them. You can't place an order that's over your budget.";
            if (budget !== null) {
                const total = calculateTotals().total;
                text += total > budget
                    ? ` Right now you are ${formatMoney(roundMoney(total - budget))} over your ${formatMoney(budget)} budget.`
                    : ` Right now you have ${formatMoney(roundMoney(budget - total))} left of your ${formatMoney(budget)} budget.`;
            }
            return text;
        },
        actions: () => [{ label: "Go to Cart", page: "cart" }]
    },
    {
        id: "tax", faq: "How much is sales tax?",
        keywords: ["tax", "taxe"],
        answer: () => `Sales tax is ${Math.round(TAX_RATE * 100)}%: the 6% Florida state tax plus Manatee County's 1% surtax. It's added on the Cart page.`
    },
    {
        id: "total", faq: null,
        keywords: ["total", "cart", "subtotal"],
        answer: () => {
            if (cart.length === 0) {
                return "Your cart is empty right now.";
            }
            const totals = calculateTotals();
            const count = cart.reduce((sum, line) => sum + line.quantity, 0);
            return `You have ${count} item${count === 1 ? "" : "s"} in your cart. ` +
                `Subtotal ${formatMoney(totals.subtotal)} + tax ${formatMoney(totals.tax)} = ${formatMoney(totals.total)}.`;
        },
        actions: () => [{ label: "Go to Cart", page: "cart" }]
    },
    {
        id: "kids", faq: "Who can order from the kids menu?",
        keywords: ["kid", "age", "squash", "young", "old"],
        answer: () => `Kids meals are ${formatMoney(12)} for ages ${KIDS_MAX_AGE} and under, and each one comes with a free glass of Irish squash (blackcurrant or orange). ` +
            "You'll be asked to confirm the age when you add one.",
        actions: () => [{ label: "See the Kids Menu", section: "kids", meal: currentMeal }]
    },
    {
        id: "lunch-dinner", faq: "Can I order lunch and dinner items together?",
        keywords: ["lunch", "dinner", "both", "together"],
        answer: () => "No. Each order is lunch or dinner, because some prices are different (like the Seafood Chowder) and each order has one pickup time. " +
            "Place one order, then start another."
    },
    {
        id: "change", faq: "How do I change or remove an item?",
        keywords: ["change", "wrong", "mistake", "fewer", "more"],
        answer: () => "On the Cart page, use the − and + buttons or type a new quantity. Press Remove to take an item out.",
        actions: () => [{ label: "Go to Cart", page: "cart" }]
    },
    {
        id: "cancel", faq: "Can I cancel an order?",
        keywords: ["cancel", "cancelled", "refund", "undo"],
        answer: () => "Yes. Open the Order Summary, choose your order, and press Cancel This Order. You'll be asked to confirm, and the items go back in stock.",
        actions: () => orders.length > 0 ? [{ label: "View Order Summary", page: "summary" }] : []
    },
    {
        id: "saved", faq: "Will I lose my order if I refresh the page?",
        keywords: ["refresh", "reload", "saved", "save", "lose", "lost", "close"],
        answer: () => "No. Your cart, budget, and orders are saved on this computer as you go, so they come back after a refresh. " +
            "Saved data lasts for today; the site starts fresh each new day."
    },
    {
        id: "events", faq: "What events are coming up?",
        keywords: ["event", "music", "live", "band", "happening", "santa", "survey", "trivia",
                   "football", "sport", "game", "mystery", "party", "tonight"],
        answer: () => {
            const dated = getUpcomingEvents().filter(entry => entry.status.status !== "ongoing");
            const today = dated.filter(entry => entry.status.status === "today").map(entry => entry.event.name);
            const next = dated.filter(entry => entry.status.status === "upcoming").slice(0, 3)
                .map(entry => `${entry.event.name} (${describeEventTime(entry.event)})`);
            let text = today.length > 0 ? `Today: ${today.join(" and ")}. ` : "";
            text += next.length > 0 ? `Coming up: ${next.join("; ")}. ` : "";
            return text + "Delany's also has live music, football and other sports, a murder mystery dinner, and private events. The Events & Music page has the details.";
        },
        actions: () => [{ label: "See Events & Music", page: "events" }]
    },
    {
        id: "reservations", faq: "Can I reserve a table?",
        keywords: ["reserve", "reservation", "book", "booking", "table", "seat", "seating"],
        answer: () => {
            const upcoming = reservations.filter(r => r.status === "booked");
            let text = `You can reserve a table online. On the Reservations page, choose your party size (1 to ${MAX_ONLINE_PARTY}) and a date up to ${RESERVE_DAYS_AHEAD} days ahead, ` +
                "then pick an open time between 11:00 AM and 10:00 PM. Your table is held for 90 minutes. For 9 or more people, call (941) 222-1100.";
            if (upcoming.length > 0) {
                text += ` You have ${upcoming.length} reservation${upcoming.length === 1 ? "" : "s"} booked.`;
            }
            return text;
        },
        actions: () => [{ label: "Reserve a Table", page: "reserve" }]
    },
    {
        id: "limit", faq: null,
        keywords: ["limit", "many", "large", "big", "group"],
        answer: () => `You can order up to ${MAX_PER_ITEM} of any one item online, as long as there's enough in stock. ` +
            `For large groups, call Delany's at (941) 222-1100.`
    },
    {
        id: "summary", faq: "Where do I see my order after I place it?",
        keywords: ["summary", "after", "placed", "history", "number"],
        answer: () => {
            let text = "After you place an order, the Order Summary page shows your receipt. You can filter it, sort it, print it, or cancel the order.";
            if (orders.length > 0) {
                const last = orders[orders.length - 1];
                text += last.status === "cancelled"
                    ? ` Your latest order, #${last.number}, was cancelled.`
                    : ` Your latest order is #${last.number} for ${last.name}, ready at ${formatClock(last.pickupMinutes)}.`;
            }
            return text;
        },
        actions: () => orders.length > 0 ? [{ label: "View Order Summary", page: "summary" }] : []
    },
    {
        id: "vegetarian", faq: "Are there vegetarian options?",
        keywords: ["vegetarian", "meat", "plant"],
        answer: () => {
            // Built from the menu data: items with "veggie" in the name or a "Vegetarian" option
            const picks = MENU_ITEMS.filter(item =>
                /veggie/i.test(item.name) ||
                (item.choices || []).some(group => group.options.some(option => /vegetarian/i.test(option.name)))
            );
            const names = picks.map(item => {
                const hasVegOption = (item.choices || []).some(group => group.options.some(option => /vegetarian/i.test(option.name)));
                return hasVegOption ? `${item.name} (choose the vegetarian filling)` : item.name;
            });
            return `The menu marks these as vegetarian: ${names.join(" and ")}. ` +
                "For other dishes, please call Delany's at (941) 222-1100 to ask.";
        }
    },
    {
        id: "popular", faq: null,
        keywords: ["popular", "seller", "selling", "try"],
        answer: () => {
            const lines = getReportLines("all");
            if (lines.length === 0) {
                return "No orders have been placed yet today, so there's no top seller yet. Try asking what's in a menu section, like \"what desserts do you have?\"";
            }
            const top = sortReportLines(lines, "quantity")[0];
            return `Today's top seller is ${top.name} (${top.quantity} ordered so far).`;
        }
    },
    {
        id: "payment", faq: "How do I pay?",
        keywords: ["payment"],
        answer: () => "This ordering system doesn't take payment online, so no card details are ever entered. You pay when you pick up your order."
    },
    {
        id: "allergy", faq: "Does the menu list allergens?",
        keywords: ["allergy", "allergic", "ingredient"],
        answer: () => "The menu doesn't list allergen information. Please call Delany's at (941) 222-1100 before ordering if you have a food allergy."
    },
    {
        id: "star", faq: "What does the * next to some items mean?",
        keywords: ["star", "mean"],
        answer: () => "Items marked * may be cooked to order. Consuming raw or undercooked meats, poultry, seafood, shellfish, or eggs may increase your risk of foodborne illness."
    },
    {
        id: "location", faq: null,
        keywords: ["location", "find", "contact"],
        answer: () => "Delany's Public House is at 8110 Lakewood Main St, Lakewood Ranch, FL 34202. Phone: (941) 222-1100."
    }
];

// Example questions shown under the question box
const EXAMPLE_QUESTIONS = [
    "What desserts do you have?",
    "What's under $15?",
    "How much for 3 fish and chips?",
    "Is the salmon boxty available?",
    "What sides come with the Reuben?",
    "What's a rasher?"
];

// Describes the earliest pickup time today
function describeEarliestPickup() {
    const earliest = getEarliestPickup();
    return earliest > KITCHEN_CLOSE_HOUR * 60
        ? "The kitchen is closed for online orders for the rest of today."
        : `The earliest pickup today is ${formatClock(earliest)}.`;
}

// Cleans one word: lowercase, no punctuation, no plural "s"
function normalizeWord(word) {
    let clean = word.toLowerCase().replace(/[^a-z]/g, "");
    if (clean.length > 3 && clean.endsWith("s") && !clean.endsWith("ss")) {
        clean = clean.slice(0, -1);
    }
    return clean;
}

// Splits a question into clean words, with synonyms swapped in
function getQuestionWords(question) {
    const words = question
        .replace(/[’']/g, "")            // "shepherd's" -> "shepherds"
        .replace(/\$/g, " dollar ")      // "$" means a price question
        .split(/[^A-Za-z]+/)
        .map(normalizeWord)
        .filter(word => word !== "");

    return words.map(word => SYNONYMS[word] || word);
}

// Counts how many letters must change to turn one word into another
// (Levenshtein distance). "shepard" -> "shepherd" is 2.
function countEdits(a, b) {
    const previous = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
        const current = [i];
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;
            current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
        }
        previous.splice(0, previous.length, ...current);
    }
    return previous[b.length];
}

// True if two words match, allowing small typos in longer words
function wordsMatch(typed, target) {
    if (typed === target) {
        return true;
    }
    if (target.length >= 7) {
        return countEdits(typed, target) <= 2;
    }
    if (target.length >= 4) {
        return countEdits(typed, target) <= 1;
    }
    return false;
}

// A short description of a kids meal, e.g. "Country style chicken tenders"
// (the part before "with hand cut fries")
function getKidsMealFood(item) {
    return item.description.split(/ with | and hand/)[0];
}

// The name used in answers. Kids meals have funny names like
// "I don't know", so the food is added: "I don't know" (Kids Mac N' Cheese)
function getItemLabel(item) {
    return item.kidsOnly ? `${item.name} (${getKidsMealFood(item)})` : item.name;
}

// The words that identify an item. Kids meals use their food
// instead of their funny names.
function getItemWords(item) {
    const source = item.kidsOnly ? "kids " + getKidsMealFood(item) : item.name;
    return source
        .replace(/[’']/g, "")
        .split(/[^A-Za-z]+/)
        .map(normalizeWord)
        .filter(word => word.length > 2 && !GENERIC_NAME_WORDS.includes(word) && !isStopWord(word));
}

// Every word used in any item name (used to decide when to allow typos)
function getAllItemWords() {
    const all = new Set();
    for (const item of MENU_ITEMS) {
        getItemWords(item).forEach(word => all.add(word));
    }
    return all;
}

// Finds the menu items mentioned in the question.
// Returns { items: [...], exact: true/false }
//   items: one item, several (if unclear), or none
//   exact: true if at least one word matched with no typo
function findItemsInQuestion(words) {
    const allItemWords = getAllItemWords();

    // Count how many item names use each word. Rare words count for more.
    const wordUse = {};
    for (const item of MENU_ITEMS) {
        for (const word of new Set(getItemWords(item))) {
            wordUse[word] = (wordUse[word] || 0) + 1;
        }
    }

    // A typed word that is already a real menu word must match exactly,
    // so "chip" matches "Chips" but not "Chop"
    const matches = (typed, itemWord) =>
        allItemWords.has(typed) ? typed === itemWord : wordsMatch(typed, itemWord);

    let bestScore = 0;
    let bestItems = [];
    let bestExact = false;
    for (const item of MENU_ITEMS) {
        const itemWords = [...new Set(getItemWords(item))];
        let score = 0;
        let matchedCount = 0;
        let exact = false;
        for (const itemWord of itemWords) {
            if (words.some(word => matches(word, itemWord))) {
                score += 1 / wordUse[itemWord];
                matchedCount++;
                exact = exact || words.includes(itemWord);
            }
        }
        if (score === 0) {
            continue;
        }
        // Tie-breaker when 2+ words matched: items whose whole name was matched win
        // ("shepherds pie" -> Shepherd's Pie, not the kids Mini shepherd's pie).
        // One word like "chicken" stays a tie, so the helper asks which one.
        if (matchedCount >= 2) {
            score += 0.01 * (matchedCount / itemWords.length);
        }

        if (score > bestScore + 0.0001) {
            bestScore = score;
            bestItems = [item];
            bestExact = exact;
        } else if (Math.abs(score - bestScore) <= 0.0001) {
            bestItems.push(item);
            bestExact = bestExact || exact;
        }
    }
    return { items: bestItems, exact: bestExact };
}

// Scores each help topic by how many of its keywords are in the question
function findBestTopic(words) {
    let bestTopic = null;
    let bestScore = 0;
    for (const topic of HELP_TOPICS) {
        let score = 0;
        for (const keyword of topic.keywords) {
            if (words.some(word => wordsMatch(word, keyword))) {
                score += 1;
            }
        }
        for (const keyword of topic.weak || []) {
            if (words.includes(keyword)) {
                score += 0.5;
            }
        }
        if (score > bestScore) {
            bestScore = score;
            bestTopic = topic;
        }
    }
    return { topic: bestTopic, score: bestScore };
}

// Finds a number in the question, like "3" or "three". Numbers right after
// a "$" are prices, not quantities, so they are skipped. Returns null if none.
function findQuantity(question) {
    const digitMatch = question.match(/(^|[^$\d.])(\d{1,3})(?![\d.])/);
    if (digitMatch) {
        return Number(digitMatch[2]);
    }
    for (const word of question.toLowerCase().split(/[^a-z]+/)) {
        if (NUMBER_WORDS[word]) {
            return NUMBER_WORDS[word];
        }
    }
    return null;
}

// Finds a dollar amount in the question, like "$15" or "15 dollars". Returns null if none.
function findDollarAmount(question) {
    const match = question.match(/\$\s*(\d+(?:\.\d{1,2})?)/) ||
                  question.match(/(\d+(?:\.\d{1,2})?)\s*(?:dollars|bucks)/i) ||
                  question.match(/(?:under|below|less than|cheaper than|up to)\s+(\d+(?:\.\d{1,2})?)/i);
    return match ? Number(match[1]) : null;
}

// The menu section mentioned in the question, or null
function findSectionInQuestion(words) {
    for (const word of words) {
        if (SECTION_WORDS[word]) {
            return MENU_SECTIONS.find(section => section.id === SECTION_WORDS[word]);
        }
    }
    return null;
}

// The meal to use for a section: the current one if the section is on it,
// otherwise the meal where the section appears (e.g. LWR Mains -> dinner)
function getMealForSection(section) {
    return section[currentMeal] ? currentMeal : (section.lunch ? "lunch" : "dinner");
}

// Short text for an item in a list, e.g. "Jambon $12.00" or "Smoked Salmon Boxty $16.00 (sold out)"
function describeItemInList(item, meal) {
    const reason = getUnavailableReason(item);
    const note = reason ? ` (${reason.toLowerCase()})` : (item.stock <= LOW_STOCK_LIMIT ? ` (only ${item.stock} left)` : "");
    return `${getItemLabel(item)} ${formatMoney(item.price[meal])}${note}`;
}

// Buttons for an item answer: add it to the cart, or see it on the menu
function getItemActions(item) {
    const meal = isServedAt(item, currentMeal) ? currentMeal : Object.keys(item.price)[0];
    const actions = [];
    if (!getUnavailableReason(item)) {
        actions.push({ label: "Add to Cart", addItem: item.id });
    }
    actions.push({ label: "See on menu", section: item.section, meal: meal });
    return actions;
}

// Builds an answer about one menu item, using live data
function answerAboutItem(item, words, question) {
    const label = getItemLabel(item);
    const wantsPrice = words.includes("price");
    const wantsAvailability = words.includes("available") || words.includes("cant");
    const wantsOptions = words.includes("option");
    const quantity = findQuantity(question);

    // Prices for each meal the item is served at
    const prices = Object.keys(item.price)
        .map(meal => `${formatMoney(item.price[meal])} at ${meal}`)
        .join(" and ");
    const sameEverywhere = new Set(Object.values(item.price)).size === 1;
    const priceText = sameEverywhere
        ? `${label} is ${formatMoney(Object.values(item.price)[0])}.`
        : `${label} is ${prices}.`;

    // Stock and schedule right now
    const reason = getUnavailableReason(item);
    let availabilityText;
    if (reason === "Sold out") {
        availabilityText = `Sorry, ${label} is sold out today.`;
    } else if (reason) {
        availabilityText = `${label} is only served ${reason} (dinner menu).`;
    } else {
        const meals = Object.keys(item.price).map(capitalize).join(" and ");
        const stockText = item.stock <= LOW_STOCK_LIMIT ? `only ${item.stock} left` : "available";
        availabilityText = `Yes, ${label} is ${stockText} (${meals} menu).`;
    }

    // Question 1: "what options / sides come with ...?"
    if (wantsOptions) {
        return describeItemOptions(item, label);
    }

    // Question 2: "how much for 3 ...?" -> price times quantity, with tax
    if (quantity !== null && quantity > 1 && (wantsPrice || words.length <= 3)) {
        return describeQuantityPrice(item, label, quantity, reason);
    }

    // Question 3: price only, availability only, or both plus the description
    let text;
    if (wantsPrice && !wantsAvailability) {
        text = priceText + (hasOptions(item) ? " Some options cost extra." : "");
    } else if (wantsAvailability && !wantsPrice) {
        text = availabilityText;
    } else {
        const description = item.kidsOnly ? "" : " " + item.description + ".";
        text = `${priceText} ${availabilityText}${description}`;
    }
    return text + describeBudgetFit(Object.values(item.price)[0], reason);
}

// Lists an item's choices and add-ons
function describeItemOptions(item, label) {
    if (!hasOptions(item)) {
        return `${label} doesn't have any options to choose. It comes as described: ${item.description}.`;
    }
    const parts = [];
    for (const group of item.choices || []) {
        const options = group.options.map(option =>
            option.extra > 0 ? `${option.name} (+${formatMoney(option.extra)})` : option.name);
        const pickText = group.required ? "pick one" : "optional";
        parts.push(`${group.label} (${pickText}): ${options.join(", ")}`);
    }
    if (item.addOns) {
        const addOns = item.addOns.map(addOn => `${addOn.name} (+${formatMoney(addOn.price)})`);
        parts.push(`Add-ons: ${addOns.join(", ")}`);
    }
    return `${label} options. ${parts.join(". ")}.`;
}

// "How much for 3?": price times quantity, plus tax, checked against stock and budget
function describeQuantityPrice(item, label, quantity, reason) {
    const meal = isServedAt(item, currentMeal) ? currentMeal : Object.keys(item.price)[0];
    const subtotal = roundMoney(item.price[meal] * quantity);
    const withTax = roundMoney(subtotal + roundMoney(subtotal * TAX_RATE));
    let text = `${quantity} × ${label} is ${formatMoney(subtotal)}, or ${formatMoney(withTax)} with tax (${meal} price, before options).`;

    if (reason) {
        text += ` Right now it can't be ordered (${reason.toLowerCase()}).`;
    } else if (quantity > item.stock) {
        text += ` But only ${item.stock} are left today.`;
    } else if (quantity > MAX_PER_ITEM) {
        text += ` Online orders are limited to ${MAX_PER_ITEM} of one item.`;
    }
    return text + describeBudgetFit(withTax, reason, true);
}

// If the customer set a budget, says whether an amount fits what's left.
// includesTax = true when the amount already has tax added.
function describeBudgetFit(amount, reason, includesTax = false) {
    if (budget === null || reason) {
        return "";
    }
    const cost = includesTax ? amount : roundMoney(amount * (1 + TAX_RATE));
    const left = roundMoney(budget - calculateTotals().total);
    return cost <= left
        ? ` That fits your budget (${formatMoney(left)} left).`
        : ` That would put you ${formatMoney(roundMoney(cost - left))} over your budget.`;
}

// Some items have the same name at lunch and dinner. If they are the same
// dish (same description), they are answered as one item with both prices.
// If they are different dishes (like the Sunday Roast sandwich and the
// Sunday Roast dinner), each one gets its own answer.
function answerAboutSameNameItems(items, words, question) {
    const answers = [];
    const handled = [];
    const differentDishes = new Set(items.map(item => item.description)).size > 1;
    for (const item of items) {
        if (handled.includes(item)) {
            continue;
        }
        const sameDish = items.filter(other => other.description === item.description);
        handled.push(...sameDish);

        const combined = { ...item, price: {}, stock: 0 };
        for (const dish of sameDish) {
            Object.assign(combined.price, dish.price);
            combined.stock = Math.max(combined.stock, dish.stock);
        }
        // Different dishes get a full answer each, so the customer can tell them apart
        answers.push(answerAboutItem(combined, differentDishes ? [] : words, question));
    }
    return answers.join(" ");
}


/* ----- Answer finders: each returns { text, actions } or null ----- */

// "What's a rasher?" -> explains Irish menu words
function tryGlossary(words, question) {
    const asksMeaning = /\b(what|mean|meaning|define)\b/i.test(question);
    const wantsItemInfo = words.includes("price") || words.includes("available") || words.includes("option");
    if (!asksMeaning || wantsItemInfo) {
        return null;
    }
    const joined = " " + words.join(" ") + " ";
    const meaningWords = ["mean", "meaning", "define", "word", "irish", "term"];
    for (const entry of GLOSSARY) {
        const term = entry.terms.find(t => joined.includes(" " + t + " "));
        if (!term) {
            continue;
        }
        // Only when the question is just about the word ("what's a rasher?"),
        // not a dish that contains it ("what is fish and chips?")
        const termWords = term.split(" ");
        const otherWords = words.filter(word => !termWords.includes(word) && !meaningWords.includes(word));
        if (otherWords.length === 0) {
            const actions = entry.itemId ? getItemActions(findItemById(entry.itemId)) : [];
            return { text: entry.text, actions: actions };
        }
    }
    return null;
}

// "When is Lunch with Santa?", "is there live music?" -> one event's details
function tryEvent(words) {
    let bestEvent = null;
    let bestScore = 0;
    for (const event of EVENTS) {
        const keywords = (event.keywords || []).map(normalizeWord);
        const score = keywords.filter(keyword => words.includes(keyword)).length;
        if (score > bestScore) {
            bestScore = score;
            bestEvent = event;
        }
    }
    if (!bestEvent) {
        return null;
    }

    const status = getEventStatus(bestEvent);
    if (status.status === "past") {
        return { text: `${bestEvent.name} has already happened. The Events & Music page shows what's coming up next.`,
                 actions: [{ label: "See Events & Music", page: "events" }] };
    }
    // For live music, name the next show from the lineup
    if (bestEvent.id === "live-music") {
        const nextShow = MUSIC_LINEUP
            .filter(show => parseLocalDate(show.date) >= getToday())
            .sort((a, b) => a.date.localeCompare(b.date))[0];
        const showText = nextShow
            ? `The next show is ${nextShow.artist} on ${formatLongDate(nextShow.date)}, ${nextShow.time} – ${nextShow.endTime}.`
            : "No shows are posted right now.";
        return {
            text: `Yes, Delany's has live music several nights a week. ${showText} The full lineup is on the Events & Music page.`,
            actions: [{ label: "See the Lineup", page: "events" }]
        };
    }

    const when = describeEventTime(bestEvent);
    const today = status.status === "today" ? " That's today!" : "";
    const price = bestEvent.price ? ` ${bestEvent.price}.` : "";
    return {
        text: `${bestEvent.name}${when ? ": " + when : ""}.${today}${price} ${bestEvent.description} ` +
              `More details: ${bestEvent.link.replace("https://", "")}`,
        actions: [{ label: "See Events & Music", page: "events" }]
    };
}

// "What's sold out?" / "What's running low?" -> live stock lists
function tryStockList(question, foundItems) {
    if (foundItems.length > 0) {
        return null;   // "is the boxty sold out?" is about one item
    }
    const lower = question.toLowerCase();
    if (/sold out|out of stock|run out|ran out/.test(lower)) {
        const soldOut = [...new Set(MENU_ITEMS.filter(item => item.stock <= 0).map(getItemLabel))];
        return {
            text: soldOut.length > 0
                ? "Sold out right now: " + soldOut.join(", ") + "."
                : "Nothing is sold out right now."
        };
    }
    if (/running low|low stock|almost (gone|out)|few left|selling out/.test(lower)) {
        const low = MENU_ITEMS.filter(item => item.stock > 0 && item.stock <= LOW_STOCK_LIMIT);
        const names = [...new Set(low.map(item => `${getItemLabel(item)} (${item.stock} left)`))];
        return {
            text: names.length > 0
                ? "Running low: " + names.join(", ") + ". Order soon if you want one!"
                : "Nothing is running low right now."
        };
    }
    return null;
}

// "What can I afford?", "what can I get for $20?" -> items that fit, with tax
function tryAffordable(question) {
    const lower = question.toLowerCase();
    const asks = /afford|fits? (in )?(my )?budget|within (my )?budget|what can i (get|buy|order|have) (for|with)/.test(lower);
    if (!asks) {
        return null;
    }

    // Use a dollar amount from the question, or what's left of the budget
    const typedAmount = findDollarAmount(question) ?? (lower.match(/(?:for|with)\s+(\d+(?:\.\d{1,2})?)/) || [])[1];
    const amount = typedAmount !== undefined && typedAmount !== null ? Number(typedAmount) : getBudgetLeft();
    if (amount === null) {
        return {
            text: "Set a budget first, on the Menu or Cart page, or ask with an amount, like \"what can I get for $20?\"",
            actions: [{ label: "Set a Budget", section: null, meal: currentMeal }]
        };
    }

    const items = MENU_ITEMS
        .filter(item => isServedAt(item, currentMeal) && !getUnavailableReason(item) &&
                        addTax(item.price[currentMeal]) <= amount)
        .sort((a, b) => b.price[currentMeal] - a.price[currentMeal]);
    const source = typedAmount !== undefined && typedAmount !== null ? formatMoney(amount) : `your ${formatMoney(amount)} left`;
    if (items.length === 0) {
        return { text: `Nothing on the ${currentMeal} menu fits ${source} once tax is added.` };
    }
    const shown = items.slice(0, 8).map(item => describeItemInList(item, currentMeal));
    const more = items.length > 8 ? ` and ${items.length - 8} more` : "";
    return {
        text: `With ${source} (including 7% tax), you can get any one of these from the ${currentMeal} menu: ${shown.join(", ")}${more}.`,
        actions: [{ label: "Show only what fits", fitsOnly: true }]
    };
}

// "What's under $15?", "cheapest dessert", "most expensive main"
function tryPriceSearch(words, question) {
    const lower = question.toLowerCase();
    const wantsCheapest = /cheapest|lowest price|least expensive|cheap/.test(lower);
    const wantsPriciest = /most expensive|priciest|highest price/.test(lower) && !wantsCheapest;
    // "under $15" is a price search, but "kids under 12" is not, so a money word is needed
    const mentionsMoney = /\$|dollar|buck|price|cost|cheaper|spend/.test(lower);
    const maxPrice = /under|below|less than|cheaper than|up to|or less/.test(lower) && mentionsMoney
        ? findDollarAmount(question) : null;

    if (!wantsCheapest && !wantsPriciest && maxPrice === null) {
        return null;
    }

    // Search one section if the question names one, otherwise the whole current menu
    const section = findSectionInQuestion(words);
    const meal = section ? getMealForSection(section) : currentMeal;
    let items = MENU_ITEMS.filter(item =>
        isServedAt(item, meal) && (!section || item.section === section.id) && !getUnavailableReason(item));
    const where = section ? `${section[meal]} (${meal})` : `the ${meal} menu`;

    if (maxPrice !== null) {
        items = items.filter(item => item.price[meal] <= maxPrice)
                     .sort((a, b) => b.price[meal] - a.price[meal]);
        if (items.length === 0) {
            return { text: `Nothing on ${where} is ${formatMoney(maxPrice)} or less right now.` };
        }
        const shown = items.slice(0, 8).map(item => describeItemInList(item, meal));
        const more = items.length > 8 ? ` and ${items.length - 8} more` : "";
        return {
            text: `On ${where}, ${items.length} item${items.length === 1 ? " is" : "s are"} ${formatMoney(maxPrice)} or less: ${shown.join(", ")}${more}.`,
            actions: [{ label: "Open the Menu", section: section ? section.id : null, meal: meal }]
        };
    }

    items.sort((a, b) => wantsCheapest ? a.price[meal] - b.price[meal] : b.price[meal] - a.price[meal]);
    const top = items.slice(0, 3).map(item => describeItemInList(item, meal));
    const kind = wantsCheapest ? "lowest-priced" : "highest-priced";
    return {
        text: `The ${kind} items on ${where}: ${top.join(", ")}.`,
        actions: getItemActions(items[0]).slice(0, 1).concat([{ label: "See on menu", section: items[0].section, meal: meal }])
    };
}

// "What desserts do you have?" -> lists a menu section
function trySectionList(words, bestTopic) {
    const section = findSectionInQuestion(words);
    if (!section || bestTopic.score > 1) {
        return null;   // e.g. "how old for the kids menu" is a kids-rules question
    }
    // If the question still names an item without the section word, it's about
    // that item ("kids mac and cheese"), not the whole section ("kids menu")
    const otherWords = words.filter(word => !SECTION_WORDS[word]);
    if (findItemsInQuestion(otherWords).items.length > 0) {
        return null;
    }
    const meal = getMealForSection(section);
    const items = MENU_ITEMS.filter(item => item.section === section.id && isServedAt(item, meal));
    let text = `${section[meal]} (${meal} menu): ${items.map(item => describeItemInList(item, meal)).join(", ")}.`;
    if (section.note) {
        text += " " + section.note + ".";
    }
    return { text: text, actions: [{ label: `See ${section[meal]}`, section: section.id, meal: meal }] };
}

// Questions about one menu item: price, stock, options, "how much for 3?"
function tryItemAnswer(words, question, foundItems, bestTopic) {
    let items = foundItems.items;

    // Follow-up questions: "what options does it have?" uses the last item asked about
    const isFollowUp = /\b(it|its|that|they|them|those|this one)\b/i.test(question);
    if (items.length === 0 && isFollowUp && lastHelpItems.length > 0) {
        items = lastHelpItems;
    }
    if (items.length === 0) {
        return null;
    }

    // If the item was only found through a typo, a matching topic wins instead
    const asksAboutItem = words.includes("price") || words.includes("available") || words.includes("option");
    const isItemQuestion = asksAboutItem || bestTopic.score === 0 ||
        (foundItems.exact && bestTopic.score <= 1) || items === lastHelpItems;
    if (!isItemQuestion) {
        return null;
    }

    const names = [...new Set(items.map(getItemLabel))];
    if (names.length === 1) {
        lastHelpItems = items;
        const servedNow = items.find(item => isServedAt(item, currentMeal)) || items[0];
        return { text: answerAboutSameNameItems(items, words, question), actions: getItemActions(servedNow) };
    }

    // Several items match: if a help topic also matches, let the topic answer
    // ("what comes with the kids meals"); otherwise ask which item they mean
    if (names.length <= 5 && !bestTopic.topic) {
        return { text: "Did you mean " + names.join(", ") + "? Please ask again with the full name." };
    }
    return null;
}

// General help topics (budget, tax, hours, ...), scored by keywords
function tryTopic(bestTopic) {
    if (!bestTopic.topic) {
        return null;
    }
    const topic = bestTopic.topic;
    return { text: topic.answer(), actions: topic.actions ? topic.actions() : [] };
}

// The main Q&A function: takes a question, returns { text, actions, suggest }
function answerQuestion(question) {
    const words = getQuestionWords(question).filter(word => !isStopWord(word));
    const foundItems = findItemsInQuestion(words);
    const bestTopic = findBestTopic(words);

    // Try each kind of answer, in order. The first one that fits wins.
    const answer =
        tryGlossary(words, question) ||
        tryEvent(words) ||
        tryStockList(question, foundItems.items) ||
        tryAffordable(question) ||
        tryPriceSearch(words, question) ||
        trySectionList(words, bestTopic) ||
        tryItemAnswer(words, question, foundItems, bestTopic) ||
        tryTopic(bestTopic);

    if (answer) {
        return answer;
    }
    return {
        text: "Sorry, I'm not sure how to answer that. Try asking about prices, what's available, pickup times, your budget, or how to order. You can also call Delany's at (941) 222-1100.",
        suggest: true
    };
}

// Builds the buttons under an answer
function buildActionButtons(actions) {
    if (!actions || actions.length === 0) {
        return "";
    }
    let html = `<div class="answer-actions">`;
    for (const action of actions) {
        if (action.addItem) {
            html += `<button type="button" class="btn btn-primary btn-small" data-help-add="${action.addItem}">${escapeHtml(action.label)}</button>`;
        } else if (action.fitsOnly) {
            html += `<button type="button" class="btn btn-secondary btn-small" data-help-fits-only>${escapeHtml(action.label)}</button>`;
        } else if (action.page) {
            html += `<button type="button" class="btn btn-secondary btn-small" data-page="${action.page}">${escapeHtml(action.label)}</button>`;
        } else {
            html += `<button type="button" class="btn btn-secondary btn-small" data-help-section="${action.section || ""}"
                     data-help-meal="${action.meal}">${escapeHtml(action.label)}</button>`;
        }
    }
    return html + `</div>`;
}

// "Add to Cart" from a help answer: switch to a menu that serves the item, then open its options
function addItemFromHelp(itemId) {
    const item = findItemById(itemId);
    if (!isServedAt(item, currentMeal)) {
        switchMeal(Object.keys(item.price)[0]);
    }
    openItemDialog(itemId);
}

// "See on menu" from a help answer: open the menu at the right section
function showSectionFromHelp(sectionId, meal) {
    showPage("menu");
    switchMeal(meal);
    if (sectionId) {
        jumpToSection(sectionId);
    }
}

// Runs when the customer presses Ask
function askQuestion(question) {
    const input = document.getElementById("help-question");
    const errorElement = document.getElementById("help-error");
    const answerElement = document.getElementById("help-answer");
    const trimmed = question.trim();

    // Check the question before answering
    if (trimmed === "") {
        setError(errorElement, input, "Type a question first.");
        return;
    }
    if (getQuestionWords(trimmed).length === 0) {
        setError(errorElement, input, "Please use words in your question.");
        return;
    }
    setError(errorElement, input, "");

    const result = answerQuestion(trimmed);
    let html = `<div class="answer-bubble">
        <p class="answer-question">You asked: “${escapeHtml(trimmed)}”</p>
        <p>${escapeHtml(result.text)}</p>
        ${buildActionButtons(result.actions)}`;
    if (result.suggest) {
        html += buildExampleChips();
    }
    html += `</div>`;
    answerElement.innerHTML = html;
}

// Clickable example questions
function buildExampleChips() {
    let html = `<div class="suggestions">`;
    for (const example of EXAMPLE_QUESTIONS) {
        html += `<button type="button" class="chip" data-example-question="${escapeHtml(example)}">${escapeHtml(example)}</button>`;
    }
    return html + `</div>`;
}

// Draws the Common Questions list. Answers are rebuilt each time,
// so live answers (like sold-out items) are always up to date.
function renderFaq() {
    let html = "";
    for (const topic of HELP_TOPICS) {
        if (topic.faq) {
            html += `<details class="faq">
                <summary>${escapeHtml(topic.faq)}</summary>
                <p>${escapeHtml(topic.answer())}</p>
            </details>`;
        }
    }
    document.getElementById("faq-list").innerHTML = html;
}
