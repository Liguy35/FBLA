/* ==========================================================================
   script.js – Delany's Digital Ordering System
   --------------------------------------------------------------------------
   All of the program's logic lives here. The menu is stored in
   menu-data.js and the events in events-data.js, which load first.

   Sections of this file:
      1. Settings & program state
      2. Helper functions (small reusable tools)
      3. Input validation
      4. Item availability (sold out, schedule rules, stock left)
      5. Page navigation
      6. Menu page (Lunch / Dinner, sections, item cards)
      7. Item options window (choices, add-ons, quantity)
      8. Cart (add, change quantity, remove)
      9. Totals & budget
     9b. Saving & loading (keeps everything after a page refresh)
     10. Checkout (name, pickup time, place order)
     11. Order summary report (filter, sort, analyze, print)
     12. Help page (common questions + Q&A helper)
     12b. Events & Music page
     12c. Reservations page
     13. Pop-up messages
     14. Event listeners (connect buttons to functions)
     15. Start the program
   ========================================================================== */


/* ---------- 1. Settings & program state ---------- */

// Sales tax: 6% Florida state tax + 1% Manatee County surtax
// (Source: Florida Department of Revenue, Form DR-15DSS, 2026)
const TAX_RATE = 0.07;

// An item with this many or fewer left shows an "Only X left" label
const LOW_STOCK_LIMIT = 5;

// Most of any one item a customer can order online
const MAX_PER_ITEM = 20;

// Highest budget a customer can enter
const MAX_BUDGET = 10000;

// Longest name allowed on an order
const NAME_MAX_LENGTH = 40;

// Kitchen hours, from delanyspublichouse.com: open 11 AM, kitchen serves until 11 PM
const KITCHEN_OPEN_HOUR = 11;
const KITCHEN_CLOSE_HOUR = 23;

// Minutes the kitchen needs to prepare an order (our estimate)
const PREP_MINUTES = 20;

// Pickup times are offered every 15 minutes
const PICKUP_STEP_MINUTES = 15;

// Order numbers start here and count up
const FIRST_ORDER_NUMBER = 1001;

// ----- Reservation settings (our own rules; Delany's real bookings go through Resy) -----

// Tables in the dining room. SAMPLE layout for the demo, not Delany's real floor plan.
const TABLES = [
    { id: "T1", seats: 2 }, { id: "T2", seats: 2 }, { id: "T3", seats: 2 }, { id: "T4", seats: 2 },
    { id: "T5", seats: 4 }, { id: "T6", seats: 4 }, { id: "T7", seats: 4 },
    { id: "T8", seats: 4 }, { id: "T9", seats: 4 }, { id: "T10", seats: 4 },
    { id: "T11", seats: 6 }, { id: "T12", seats: 6 },
    { id: "T13", seats: 8 }
];
const RESERVE_FIRST_SLOT = 11 * 60;     // 11:00 AM, when Delany's opens
const RESERVE_LAST_SLOT = 22 * 60;      // 10:00 PM, an hour before the kitchen closes
const SLOT_MINUTES = 30;                // times are offered every 30 minutes
const TABLE_HOLD_MINUTES = 90;          // each reservation holds its table this long
const MAX_ONLINE_PARTY = 8;             // the biggest table seats 8
const RESERVE_DAYS_AHEAD = 30;          // how far ahead people can book
const RESERVE_LEAD_MINUTES = 30;        // same-day bookings must be at least this far away
const FIRST_RESERVATION_NUMBER = 101;

// Day names, in the same order JavaScript numbers them (Sunday = 0)
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Which page and which menu (lunch or dinner) the customer is looking at
let currentPage = "home";
let currentMeal = "lunch";

// The cart: a list of "lines". Each line is one item with its chosen options.
// Example line:
//   { lineId: 1, itemId: "spice-bag", name: "Spice Bag", meal: "lunch",
//     unitPrice: 20, choices: ["Irish Bangers"], addOns: [], quantity: 2 }
let cart = [];
let nextLineId = 1;

// The customer's budget in dollars, or null if they didn't set one
let budget = null;

// True when "Only show items that fit my budget" is checked on the Menu page
let showOnlyAffordable = false;

// Every order placed today. Each order is an object like:
//   { number: 1001, name: "Ozan", meal: "lunch", pickupMinutes: 750, status: "placed",
//     placedAt: (date and time), lines: [...cart lines], totals: {...}, budget: 75 }
let orders = [];
let nextOrderNumber = FIRST_ORDER_NUMBER;

// Number of the order that was just placed (shows the thank-you message)
let justPlacedOrderNumber = null;

// Number of the order waiting for "Are you sure?" before it is cancelled
let cancelConfirmOrder = null;

// Every reservation. Each one is an object like:
//   { number: 101, name: "Ozan", phone: "", partySize: 4, date: "2026-12-20",
//     minutes: 1110, tableId: "T5", notes: "", status: "booked" }
let reservations = [];
let nextReservationNumber = FIRST_RESERVATION_NUMBER;

// The time the customer picked on the Reservations page (minutes after midnight)
let selectedSlot = null;

// Reservation waiting for "Are you sure?" before it is cancelled
let cancelConfirmReservation = null;

// The reservation that was just made (shows the confirmation message)
let justMadeReservation = null;

// The menu item currently open in the options window
let dialogItem = null;

// Timer used to hide pop-up messages
let toastTimer = null;


/* ---------- 2. Helper functions ---------- */

// Turns a number into a price, e.g. 3.5 -> "$3.50", 10000 -> "$10,000.00"
function formatMoney(amount) {
    return "$" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Rounds to the nearest cent, so 0.1 + 0.2 shows as 0.30, not 0.30000000000000004
function roundMoney(amount) {
    return Math.round(amount * 100) / 100;
}

// Turns a 24-hour number into a clock time, e.g. 16 -> "4:00 PM"
function formatHour(hour) {
    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return hour12 + ":00 " + period;
}

// Turns minutes after midnight into a clock time, e.g. 1110 -> "6:30 PM"
function formatClock(totalMinutes) {
    const hour = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return hour12 + ":" + String(minutes).padStart(2, "0") + " " + period;
}

// Minutes after midnight for a date, e.g. 3:41 PM -> 941
function minutesOfDay(date) {
    return date.getHours() * 60 + date.getMinutes();
}

// Capitalizes the first letter, e.g. "lunch" -> "Lunch"
function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// Makes text safe to put inside HTML, so typed-in text (like a name)
// can never be read as code by the browser
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Finds one menu item by its id
function findItemById(itemId) {
    return MENU_ITEMS.find(item => item.id === itemId);
}

// Finds one cart line by its line id
function findCartLine(lineId) {
    return cart.find(line => line.lineId === lineId);
}

// True if the item is served at this meal (lunch or dinner)
function isServedAt(item, meal) {
    return item.price[meal] !== undefined;
}

// True if the item has any choices or add-ons for the customer to pick
function hasOptions(item) {
    return Boolean(item.choices || item.addOns);
}

// Shows or hides an error message, and outlines the matching input in red
function setError(messageElement, inputElement, message) {
    messageElement.textContent = message;
    messageElement.hidden = message === "";
    if (inputElement) {
        inputElement.classList.toggle("invalid", message !== "");
    }
}


/* ---------- 3. Input validation ----------
   Each function returns an error message, or "" if the input is OK.
   They check two things:
     - format:  is it typed correctly? (e.g. a whole number)
     - meaning: does it make sense?    (e.g. not more than we have)   */

// Checks a quantity typed by the customer
function validateQuantity(text, maxAllowed, limitReason) {
    const trimmed = text.trim();

    if (trimmed === "") {
        return "Please enter a quantity.";
    }
    if (!/^\d+$/.test(trimmed)) {
        return "Quantity must be a whole number, like 1, 2, or 3.";
    }

    const quantity = Number(trimmed);
    if (quantity < 1) {
        return "Quantity must be at least 1.";
    }
    if (quantity > maxAllowed) {
        return limitReason;
    }
    return "";
}

// Tidies up a dollar amount the way people often type it, so it can be checked:
//   "$ 50" -> "50"    "1,000.50" -> "1000.50"    ".50" -> "0.50"    "50." -> "50"
function cleanMoneyText(text) {
    let cleaned = text.trim().replace(/^\$\s*/, "");
    if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(cleaned)) {
        cleaned = cleaned.replace(/,/g, "");      // only commas in the right places
    }
    if (/^\.\d{1,2}$/.test(cleaned)) {
        cleaned = "0" + cleaned;
    }
    if (/^\d+\.$/.test(cleaned)) {
        cleaned = cleaned.slice(0, -1);
    }
    return cleaned;
}

// Checks the budget typed by the customer. A blank budget is allowed.
function validateBudget(text) {
    const trimmed = cleanMoneyText(text);

    if (trimmed === "") {
        return "";
    }
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
        return "Enter the budget as a dollar amount, like 50 or 50.00.";
    }

    const amount = Number(trimmed);
    if (amount <= 0) {
        return "Your budget must be more than $0.";
    }
    if (amount > MAX_BUDGET) {
        return "Please enter a budget under " + formatMoney(MAX_BUDGET) + ".";
    }
    return "";
}


// Checks a customer's name. "purpose" fills in the message, e.g. "order" or "reservation".
function validateName(text, purpose = "order") {
    const trimmed = text.trim();

    if (trimmed === "") {
        return `Please enter a name for the ${purpose}.`;
    }
    // Letters (including accented letters), spaces, apostrophes, periods, hyphens
    if (!/^\p{L}[\p{L} .'-]*$/u.test(trimmed)) {
        return "Names can only use letters, spaces, apostrophes ('), periods, and hyphens (-).";
    }
    if (trimmed.length < 2) {
        return "Please enter at least 2 letters.";
    }
    if (trimmed.length > NAME_MAX_LENGTH) {
        return `Please keep the name to ${NAME_MAX_LENGTH} characters or fewer.`;
    }
    return "";
}

// The earliest pickup time today, in minutes after midnight
// (now + prep time, rounded up to the next 5 minutes, never before opening)
function getEarliestPickup(now = new Date()) {
    const ready = minutesOfDay(now) + PREP_MINUTES;
    const roundedUp = Math.ceil(ready / 5) * 5;
    return Math.max(roundedUp, KITCHEN_OPEN_HOUR * 60);
}

// The earliest pickup allowed for what's in the cart. Usually the same as
// getEarliestPickup, but the Sunday Roast can't be picked up before 4:00 PM.
function getEarliestAllowedPickup(now = new Date()) {
    let earliest = getEarliestPickup(now);
    for (const line of cart) {
        const item = findItemById(line.itemId);
        if (item.schedule) {
            earliest = Math.max(earliest, item.schedule.startHour * 60);
        }
    }
    return earliest;
}

// Turns the pickup choice into minutes after midnight.
// "asap" means the earliest allowed time; otherwise the value is "HH:MM".
function getPickupMinutes(value, now = new Date()) {
    if (value === "asap") {
        return getEarliestAllowedPickup(now);
    }
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
}

// Checks the pickup time ("asap" or "HH:MM"). The drop-down only lists
// allowed times, but the time is checked again in case the clock moved on
// while the customer was deciding. Items in the cart matter too:
// e.g. the Sunday Roast can't be picked up before 4:00 PM.
function validatePickupTime(text, now = new Date()) {
    if (getEarliestPickup(now) > KITCHEN_CLOSE_HOUR * 60) {
        return "The kitchen is closed for online orders for the rest of today.";
    }
    if (text === "") {
        return "Please choose a pickup time.";
    }
    if (text !== "asap" && !/^\d{2}:\d{2}$/.test(text)) {
        return "Please choose a pickup time from the list.";
    }

    const pickup = getPickupMinutes(text, now);
    const opens = KITCHEN_OPEN_HOUR * 60;
    const closes = KITCHEN_CLOSE_HOUR * 60;
    const earliest = getEarliestPickup(now);

    if (earliest > closes) {
        return "The kitchen is closed for online orders for the rest of today.";
    }
    if (pickup < opens || pickup > closes) {
        return `Pickup must be during kitchen hours, ${formatClock(opens)} – ${formatClock(closes)}.`;
    }
    if (pickup < earliest) {
        return `Please allow ${PREP_MINUTES} minutes to prepare your food. The earliest pickup is ${formatClock(earliest)}.`;
    }

    // Items with a start time (like the Sunday Roast) can't be picked up earlier
    for (const line of cart) {
        const item = findItemById(line.itemId);
        if (item.schedule && pickup < item.schedule.startHour * 60) {
            return `${item.name} is served from ${formatHour(item.schedule.startHour)}. ` +
                   `Please choose ${formatHour(item.schedule.startHour)} or later.`;
        }
    }
    return "";
}


/* ---------- 4. Item availability ---------- */

// Explains why an item can't be ordered right now.
// Returns an empty string ("") if the item CAN be ordered.
function getUnavailableReason(item, now = new Date()) {
    // Rule 1: nothing left in stock
    if (item.stock <= 0) {
        return "Sold out";
    }

    // Rule 2: item is only served on a certain day and after a certain time
    if (item.schedule) {
        const today = DAY_NAMES[now.getDay()];
        const isRightDay = today === item.schedule.day;
        const isLateEnough = now.getHours() >= item.schedule.startHour;

        if (!isRightDay || !isLateEnough) {
            return item.schedule.day + "s from " + formatHour(item.schedule.startHour);
        }
    }

    return "";
}

// How many of this item are already in the cart (all option combinations).
// skipLineId lets us leave out one line, e.g. the line being edited.
function getQuantityInCart(itemId, skipLineId = null) {
    let total = 0;
    for (const line of cart) {
        if (line.itemId === itemId && line.lineId !== skipLineId) {
            total += line.quantity;
        }
    }
    return total;
}

// How many more of this item the customer is allowed to order,
// plus a message explaining the limit
function getOrderLimit(item, skipLineId = null) {
    const alreadyInCart = getQuantityInCart(item.id, skipLineId);
    const limitedByStock = item.stock < MAX_PER_ITEM;
    const limit = limitedByStock ? item.stock : MAX_PER_ITEM;
    const remaining = limit - alreadyInCart;

    let message;
    if (limitedByStock) {
        message = `Sorry, only ${item.stock} ${item.name} left today`;
    } else {
        message = `Online orders are limited to ${MAX_PER_ITEM} of one item`;
    }
    if (alreadyInCart > 0) {
        message += ` (${alreadyInCart} already in your cart)`;
    }

    return { remaining: remaining, message: message + "." };
}


/* ---------- 5. Page navigation ---------- */

// Shows one page and hides all the others
function showPage(pageName) {
    const pages = document.querySelectorAll(".page");
    pages.forEach(page => {
        page.classList.toggle("active", page.id === "page-" + pageName);
    });

    // Highlight the matching button in the top navigation bar.
    // Order Summary is part of ordering, so it highlights Cart.
    const navPage = pageName === "summary" ? "cart" : pageName;
    const navLinks = document.querySelectorAll(".nav-link");
    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === navPage);
    });

    currentPage = pageName;
    if (pageName === "cart") {
        updatePickupHint();
    }
    if (pageName === "help") {
        renderFaq();   // refresh live answers
    }
    if (pageName === "events") {
        renderEvents();   // "Today" depends on the date
    }
    if (pageName === "reserve") {
        renderReservePage();   // open times depend on the clock
    }
    window.scrollTo({ top: 0, behavior: "instant" });   // new pages start at the top right away
}


/* ---------- 6. Menu page ---------- */

// Switches between the Lunch and Dinner menus
function switchMeal(meal) {
    currentMeal = meal;

    const toggleButtons = document.querySelectorAll(".toggle-option");
    toggleButtons.forEach(button => {
        const isSelected = button.dataset.meal === meal;
        button.classList.toggle("active", isSelected);
        button.setAttribute("aria-pressed", isSelected);
    });

    renderMenu();
    saveState();
}

// Builds the HTML for one item card
function buildItemCard(item) {
    const price = item.price[currentMeal];
    const unavailableReason = getUnavailableReason(item);

    // How much this item (with tax) would go over the customer's budget
    const overBudget = unavailableReason ? 0 : getAmountOverBudget(item, currentMeal);

    // Pick the label shown in the bottom-left corner of the card
    let badge = "<span></span>";
    if (unavailableReason) {
        badge = `<span class="badge badge-out">${escapeHtml(unavailableReason)}</span>`;
    } else if (overBudget > 0) {
        badge = `<span class="badge badge-budget">Over budget by ${formatMoney(overBudget)}</span>`;
    } else if (item.stock <= LOW_STOCK_LIMIT) {
        badge = `<span class="badge badge-low">Only ${item.stock} left</span>`;
    } else if (hasOptions(item)) {
        badge = `<span class="badge">Has options</span>`;
    }

    // Unavailable items get a disabled button
    const button = unavailableReason
        ? `<button class="btn btn-primary" disabled>Unavailable</button>`
        : `<button class="btn btn-primary" data-add-item="${item.id}">Add to Cart</button>`;

    // Items with the raw/undercooked advisory get a * after the name
    const advisoryMark = item.advisory ? " *" : "";

    return `
        <article class="item-card ${unavailableReason ? "sold-out" : ""} ${overBudget > 0 ? "over-budget" : ""}">
            <div class="item-top">
                <h3 class="item-name">${escapeHtml(item.name)}${advisoryMark}</h3>
                <span class="item-price">${formatMoney(price)}</span>
            </div>
            <p class="item-desc">${escapeHtml(item.description)}</p>
            <div class="item-bottom">
                ${badge}
                ${button}
            </div>
        </article>`;
}

// Draws the section shortcut buttons and every item for the current meal
function renderMenu() {
    let tabsHtml = "";
    let listHtml = "";

    // Loop through the sections in menu order
    for (const section of MENU_SECTIONS) {
        const sectionName = section[currentMeal];

        // Skip sections that don't appear at this meal
        if (!sectionName) {
            continue;
        }

        // Get the items in this section that are served at this meal.
        // With "Only show items that fit" checked, hide items that are
        // unavailable or over the budget.
        const sectionItems = MENU_ITEMS.filter(item =>
            item.section === section.id && isServedAt(item, currentMeal) &&
            (!showOnlyAffordable || budget === null ||
             (!getUnavailableReason(item) && getAmountOverBudget(item, currentMeal) === 0))
        );

        if (sectionItems.length === 0) {
            continue;
        }

        // Shortcut button at the top of the page
        tabsHtml += `<button class="chip" data-jump-to="${section.id}">${escapeHtml(sectionName)}</button>`;

        // Section heading, optional note, and the item cards
        listHtml += `<h2 class="menu-section-title" id="section-${section.id}">${escapeHtml(sectionName)}</h2>`;
        if (section.note) {
            listHtml += `<p class="section-note">${escapeHtml(section.note)}</p>`;
        }
        listHtml += `<div class="item-grid">`;
        for (const item of sectionItems) {
            listHtml += buildItemCard(item);
        }
        listHtml += `</div>`;
    }

    if (listHtml === "") {
        listHtml = `<div class="panel empty-cart"><p>Nothing on the ${currentMeal} menu fits what's left of your budget.
                    Try raising your budget or removing something from your cart.</p></div>`;
    }
    document.getElementById("section-tabs").innerHTML = tabsHtml;
    document.getElementById("menu-list").innerHTML = listHtml;
}

// Scrolls down to a menu section when its shortcut button is clicked
function jumpToSection(sectionId) {
    const heading = document.getElementById("section-" + sectionId);
    if (heading) {
        heading.scrollIntoView({ behavior: "smooth" });
    }
}


/* ---------- 7. Item options window ---------- */

// Opens the options window for one menu item
function openItemDialog(itemId) {
    const item = findItemById(itemId);

    // An order is either lunch or dinner, because lunch and dinner
    // prices are different and the order has one pickup time
    if (cart.length > 0 && cart[0].meal !== currentMeal) {
        const cartMeal = cart[0].meal;
        showToast(`Your cart has ${cartMeal} items. An order can be ${cartMeal} or ${currentMeal}, not both. ` +
                  `Switch back to ${capitalize(cartMeal)} or empty your cart first.`, "error");
        return;
    }

    // Stop if the customer already has every one we have left
    const limit = getOrderLimit(item);
    if (limit.remaining <= 0) {
        showToast(limit.message, "error");
        return;
    }

    dialogItem = item;
    document.getElementById("dialog-body").innerHTML = buildDialogHtml(item);
    setError(document.getElementById("dialog-error"), null, "");
    updateDialogTotal();
    document.getElementById("item-dialog").showModal();
}

// Builds the inside of the options window
function buildDialogHtml(item) {
    const advisoryMark = item.advisory ? " *" : "";
    let html = `
        <h2 id="dialog-title">${escapeHtml(item.name)}${advisoryMark}</h2>
        <p class="dialog-price">${formatMoney(item.price[currentMeal])}</p>
        <p class="dialog-desc">${escapeHtml(item.description)}</p>`;

    // One group of round buttons for each choice (pick one)
    if (item.choices) {
        item.choices.forEach((group, groupIndex) => {
            const tag = group.required ? "required" : "optional";
            html += `<fieldset class="option-group">
                <legend>${escapeHtml(group.label)} <small>(${tag})</small></legend>`;

            // Optional choices get a "None" option that starts selected
            if (!group.required) {
                html += `<label class="option">
                    <input type="radio" name="choice-${groupIndex}" value="" checked> None
                </label>`;
            }

            group.options.forEach((option, optionIndex) => {
                const extra = option.extra > 0 ? `+${formatMoney(option.extra)}` : "";
                html += `<label class="option">
                    <input type="radio" name="choice-${groupIndex}" value="${optionIndex}">
                    ${escapeHtml(option.name)}
                    <span class="option-extra">${extra}</span>
                </label>`;
            });
            html += `</fieldset>`;
        });
    }

    // Check boxes for add-ons (pick any number)
    if (item.addOns) {
        html += `<fieldset class="option-group">
            <legend>Add-ons <small>(optional)</small></legend>`;
        item.addOns.forEach((addOn, addOnIndex) => {
            html += `<label class="option">
                <input type="checkbox" name="add-on" value="${addOnIndex}">
                ${escapeHtml(addOn.name)}
                <span class="option-extra">+${formatMoney(addOn.price)}</span>
            </label>`;
        });
        html += `</fieldset>`;
    }

    // Kids meals: the customer must confirm the age limit
    if (item.kidsOnly) {
        html += `<label class="option">
            <input type="checkbox" id="kids-confirm">
            This meal is for a child age ${KIDS_MAX_AGE} or under
        </label>`;
    }

    html += `
        <label class="field">
            <span>Quantity</span>
            <input type="text" class="dialog-qty" id="dialog-qty" value="1" inputmode="numeric">
        </label>`;

    return html;
}

// Reads what the customer picked in the options window
function readDialogSelections() {
    const chosen = [];        // names of the picked choices
    const missing = [];       // labels of required choices not picked yet
    let extraCost = 0;

    if (dialogItem.choices) {
        dialogItem.choices.forEach((group, groupIndex) => {
            const picked = document.querySelector(`input[name="choice-${groupIndex}"]:checked`);
            if (picked && picked.value !== "") {
                const option = group.options[Number(picked.value)];
                chosen.push(option.name);
                extraCost += option.extra;
            } else if (group.required) {
                missing.push(group.label.toLowerCase());
            }
        });
    }

    const addOns = [];
    document.querySelectorAll('input[name="add-on"]:checked').forEach(box => {
        const addOn = dialogItem.addOns[Number(box.value)];
        addOns.push(addOn.name);
        extraCost += addOn.price;
    });

    const unitPrice = roundMoney(dialogItem.price[currentMeal] + extraCost);
    return { choices: chosen, addOns: addOns, missing: missing, unitPrice: unitPrice };
}

// Updates the price at the bottom of the options window as options change
function updateDialogTotal() {
    const selections = readDialogSelections();
    const quantityText = document.getElementById("dialog-qty").value.trim();
    const quantity = /^\d+$/.test(quantityText) ? Number(quantityText) : 1;
    const lineTotal = roundMoney(selections.unitPrice * quantity);
    document.getElementById("dialog-total").textContent = formatMoney(lineTotal);

    // Budget note: does this choice (with tax) fit what's left?
    const note = document.getElementById("dialog-budget-note");
    const left = getBudgetLeft();
    note.classList.remove("over");
    if (left === null) {
        note.textContent = "";
    } else if (addTax(lineTotal) <= left) {
        note.textContent = `Fits your budget (${formatMoney(left)} left).`;
    } else {
        note.textContent = `This would put you ${formatMoney(roundMoney(addTax(lineTotal) - left))} over your budget.`;
        note.classList.add("over");
    }
}

// Runs when "Add to Cart" is pressed inside the options window
function confirmAddToCart() {
    if (!dialogItem) {
        return;   // the window isn't open
    }
    const errorElement = document.getElementById("dialog-error");
    const quantityInput = document.getElementById("dialog-qty");
    const selections = readDialogSelections();

    // Check 1: every required choice is picked
    if (selections.missing.length > 0) {
        setError(errorElement, null, "Please choose a " + selections.missing.join(" and a ") + ".");
        return;
    }

    // Check 2: kids meals are only for children 12 and under
    if (dialogItem.kidsOnly && !document.getElementById("kids-confirm").checked) {
        setError(errorElement, null, `Kids meals are for ages ${KIDS_MAX_AGE} and under. Please confirm to continue.`);
        return;
    }

    // Check 3: the quantity is a whole number and we have enough
    const limit = getOrderLimit(dialogItem);
    const quantityError = validateQuantity(quantityInput.value, limit.remaining, limit.message);
    if (quantityError) {
        setError(errorElement, quantityInput, quantityError);
        return;
    }

    // Save the item before closing, because closing clears dialogItem
    const item = dialogItem;
    const quantity = Number(quantityInput.value.trim());
    addToCart(item, selections, quantity);
    closeItemDialog();

    showToast(`Added ${quantity} × ${item.name} to your cart.`);
    warnIfOverBudget();
}

// Closes the options window
function closeItemDialog() {
    document.getElementById("item-dialog").close();
    dialogItem = null;
}


/* ---------- 8. Cart ---------- */

// Adds an item to the cart. If the same item with the same options is
// already there, its quantity goes up instead of adding a new line.
function addToCart(item, selections, quantity) {
    const matchingLine = cart.find(line =>
        line.itemId === item.id &&
        line.choices.join("|") === selections.choices.join("|") &&
        line.addOns.join("|") === selections.addOns.join("|")
    );

    if (matchingLine) {
        matchingLine.quantity += quantity;
    } else {
        cart.push({
            lineId: nextLineId,
            itemId: item.id,
            name: item.name,
            meal: currentMeal,
            unitPrice: selections.unitPrice,
            choices: selections.choices,
            addOns: selections.addOns,
            quantity: quantity
        });
        nextLineId++;
    }

    renderCart();
}

// Changes the quantity of one cart line, if the new amount is allowed
function changeQuantity(lineId, newQuantityText) {
    const line = findCartLine(lineId);
    const item = findItemById(line.itemId);
    const limit = getOrderLimit(item, lineId);
    const errorElement = document.getElementById("cart-error");

    let quantityError = validateQuantity(String(newQuantityText), limit.remaining, limit.message);
    if (String(newQuantityText).trim() === "0") {
        quantityError = "Quantity must be at least 1. To take an item out, press Remove.";
    }
    if (quantityError) {
        setError(errorElement, null, quantityError);
        renderCart(false);   // put the old number back, keep the message
        return;
    }

    line.quantity = Number(String(newQuantityText).trim());
    setError(errorElement, null, "");
    renderCart();
}

// Removes one line from the cart
function removeFromCart(lineId) {
    const line = findCartLine(lineId);
    cart = cart.filter(cartLine => cartLine.lineId !== lineId);
    showToast(`Removed ${line.name} from your cart.`);
    renderCart();
}

// Describes a line's options, e.g. "Irish Bangers · Add: Chicken"
function describeOptions(line) {
    const parts = [...line.choices];
    if (line.addOns.length > 0) {
        parts.push("Add: " + line.addOns.join(", "));
    }
    return parts.join(" · ");
}

// Draws the cart page and updates the cart count in the header.
// clearError = false keeps the current error message on screen.
function renderCart(clearError = true) {
    const itemsElement = document.getElementById("cart-items");
    const mealElement = document.getElementById("cart-meal");

    if (clearError) {
        setError(document.getElementById("cart-error"), null, "");
        setError(document.getElementById("checkout-error"), null, "");
    }

    if (cart.length === 0) {
        mealElement.textContent = "";
        itemsElement.innerHTML = `
            <div class="empty-cart">
                <p>Your cart is empty.</p>
                <button class="btn btn-primary" data-page="menu">Browse the Menu</button>
            </div>`;
    } else {
        mealElement.textContent = capitalize(cart[0].meal) + " order";

        let html = "";
        for (const line of cart) {
            const options = describeOptions(line);
            const lineTotal = roundMoney(line.unitPrice * line.quantity);
            html += `
                <div class="cart-row">
                    <div>
                        <h3 class="item-name">${escapeHtml(line.name)}</h3>
                        ${options ? `<p class="item-options">${escapeHtml(options)}</p>` : ""}
                        <p class="item-options">${formatMoney(line.unitPrice)} each</p>
                    </div>
                    <div class="qty">
                        <button class="qty-btn" data-qty-step="-1" data-line-id="${line.lineId}"
                                aria-label="Decrease quantity" ${line.quantity <= 1 ? "disabled" : ""}>−</button>
                        <input class="qty-input" type="text" inputmode="numeric" value="${line.quantity}"
                               data-line-id="${line.lineId}" aria-label="Quantity of ${escapeHtml(line.name)}">
                        <button class="qty-btn" data-qty-step="1" data-line-id="${line.lineId}"
                                aria-label="Increase quantity">+</button>
                    </div>
                    <span class="row-price">${formatMoney(lineTotal)}</span>
                    <button class="link-button danger" data-remove-line="${line.lineId}">Remove</button>
                </div>`;
        }
        itemsElement.innerHTML = html;
    }

    updateCartCount();
    updateTotals();
    updatePickupOptions();   // the Sunday Roast changes which pickup times are allowed
}

// Updates the number on the Cart button in the header
function updateCartCount() {
    let count = 0;
    for (const line of cart) {
        count += line.quantity;
    }
    const badge = document.getElementById("cart-count");
    const changed = badge.textContent !== String(count);
    badge.textContent = count;

    // Make the number "pop" when it changes. Removing the class and reading
    // offsetWidth makes the browser restart the animation each time.
    if (changed) {
        badge.classList.remove("pop");
        void badge.offsetWidth;
        badge.classList.add("pop");
    }
}


/* ---------- 9. Totals & budget ---------- */

// Money left in the budget after everything in the cart (with tax),
// or null if no budget is set. Can be negative if the cart is over budget.
function getBudgetLeft() {
    if (budget === null) {
        return null;
    }
    return roundMoney(budget - calculateTotals().total);
}

// Adds sales tax to an amount, e.g. 10 -> 10.70
function addTax(amount) {
    return roundMoney(amount + roundMoney(amount * TAX_RATE));
}

// How much one of this item (base price, with tax) would go over the budget.
// Returns 0 if it fits or if no budget is set.
function getAmountOverBudget(item, meal) {
    const left = getBudgetLeft();
    if (left === null) {
        return 0;
    }
    return Math.max(0, roundMoney(addTax(item.price[meal]) - left));
}

// Adds up the cart: subtotal, tax, and total
function calculateTotals() {
    let subtotal = 0;
    for (const line of cart) {
        subtotal += line.unitPrice * line.quantity;
    }
    subtotal = roundMoney(subtotal);
    const tax = roundMoney(subtotal * TAX_RATE);
    const total = roundMoney(subtotal + tax);
    return { subtotal: subtotal, tax: tax, total: total };
}

// Shows the totals and the budget bar on the cart page
function updateTotals() {
    // Every change to the cart, the budget, or the orders ends up here, so this
    // is where the program saves (see section 9b)
    saveState();

    const totals = calculateTotals();
    document.getElementById("subtotal").textContent = formatMoney(totals.subtotal);
    document.getElementById("tax").textContent = formatMoney(totals.tax);
    document.getElementById("total").textContent = formatMoney(totals.total);

    const bar = document.getElementById("budget-bar");
    const fill = document.getElementById("budget-fill");
    const status = document.getElementById("budget-status");

    // The Menu page shows the budget too, and its "over budget" labels
    // depend on the cart, so they are redrawn whenever the totals change
    updateMenuBudgetStatus();
    renderMenu();

    if (budget === null) {
        bar.hidden = true;
        status.textContent = "Set a budget to keep track of your spending.";
        return;
    }

    const percentUsed = Math.min(totals.total / budget, 1) * 100;
    bar.hidden = false;
    fill.style.width = percentUsed + "%";

    if (totals.total > budget) {
        const over = roundMoney(totals.total - budget);
        fill.classList.add("over");
        status.textContent = `You are ${formatMoney(over)} over your ${formatMoney(budget)} budget. ` +
                             `Remove items or raise your budget.`;
    } else {
        const left = roundMoney(budget - totals.total);
        fill.classList.remove("over");
        status.textContent = `${formatMoney(totals.total)} of ${formatMoney(budget)} used · ${formatMoney(left)} left`;
    }
}

// Runs every time the customer types in a budget box. There are two boxes
// (Cart page and Menu page) that always show the same budget.
function updateBudget(input) {
    const boxes = [
        { input: document.getElementById("budget-input"), error: document.getElementById("budget-error") },
        { input: document.getElementById("menu-budget-input"), error: document.getElementById("menu-budget-error") }
    ];
    const current = boxes.find(box => box.input === input);
    const other = boxes.find(box => box.input !== input);

    const error = validateBudget(input.value);
    setError(current.error, input, error);
    if (error) {
        return;   // keep the last good budget until the input is fixed
    }

    // Copy the value to the other box so both match
    other.input.value = input.value;
    setError(other.error, other.input, "");

    const cleaned = cleanMoneyText(input.value);
    budget = cleaned === "" ? null : Number(cleaned);
    updateTotals();
}

// Shows how much budget is left in the strip at the top of the Menu page
function updateMenuBudgetStatus() {
    const status = document.getElementById("menu-budget-status");
    const fitsOnly = document.getElementById("fits-only-label");
    const left = getBudgetLeft();

    fitsOnly.hidden = left === null;
    if (left === null) {
        status.textContent = "Set a budget to see which items fit.";
    } else if (left >= 0) {
        status.textContent = `${formatMoney(left)} left (after tax and your cart)`;
    } else {
        status.textContent = `Your cart is ${formatMoney(-left)} over budget`;
    }
}

// Shows a warning pop-up if the cart total is now over the budget
function warnIfOverBudget() {
    const totals = calculateTotals();
    if (budget !== null && totals.total > budget) {
        const over = roundMoney(totals.total - budget);
        showToast(`Heads up: your order is now ${formatMoney(over)} over your ${formatMoney(budget)} budget.`, "error");
    }
}


/* ---------- 9b. Saving & loading ----------
   The browser's localStorage keeps data on this computer, even after the
   page is refreshed or closed. It works offline and needs no libraries.
   Everything is saved as one JSON text under one key. Saved data is only
   for today: on a new day the site starts fresh, like a restaurant's stock. */

const STORAGE_KEY = "delanys-ordering-v1";

// The starting stock for every item, copied before any saved data is loaded,
// so "Reset Demo Data" can put it back
const STARTING_STOCK = {};
for (const item of MENU_ITEMS) {
    STARTING_STOCK[item.id] = item.stock;
}

// Today's date as text, e.g. "2026-11-28" (local time)
function getTodayText() {
    return formatDateText(new Date());
}

// Saves everything that should survive a page refresh
function saveState() {
    const stock = {};
    for (const item of MENU_ITEMS) {
        stock[item.id] = item.stock;
    }
    const state = {
        date: getTodayText(),
        currentMeal: currentMeal,
        cart: cart,
        nextLineId: nextLineId,
        budget: budget,
        orders: orders,          // dates become text when saved; loadState turns them back
        nextOrderNumber: nextOrderNumber,
        stock: stock
    };
    // Some browsers block storage (for example private windows). The site
    // still works there; it just won't remember anything after a refresh.
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
        // Saving isn't possible here, so keep going without it
    }
}

// Reservations are saved separately, because they are for future days
// and shouldn't be cleared when a new day starts
const RESERVATIONS_KEY = "delanys-reservations-v1";

// Saves every reservation and the next reservation number
function saveReservations() {
    try {
        localStorage.setItem(RESERVATIONS_KEY, JSON.stringify({
            reservations: reservations,
            nextReservationNumber: nextReservationNumber
        }));
    } catch (error) {
        // Saving isn't possible here, so keep going without it
    }
}

// Loads saved reservations, leaving out any for days that have passed
function loadReservations() {
    let saved;
    try {
        saved = JSON.parse(localStorage.getItem(RESERVATIONS_KEY));
    } catch (error) {
        return;
    }
    if (!saved || !Array.isArray(saved.reservations)) {
        return;
    }
    const today = formatDateText(new Date());
    reservations = saved.reservations.filter(r =>
        r && typeof r.date === "string" && r.date >= today &&
        Number.isInteger(r.minutes) && TABLES.some(table => table.id === r.tableId)
    );
    nextReservationNumber = Number(saved.nextReservationNumber) || FIRST_RESERVATION_NUMBER;
}

// Loads saved data, if there is any from today.
// Returns true if something was loaded.
function loadState() {
    let state;
    try {
        state = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch (error) {
        return false;   // storage blocked, or the saved text was damaged
    }

    // Nothing saved, saved data from another day, or data that doesn't look right
    const looksRight = state && Array.isArray(state.cart) && Array.isArray(state.orders) &&
        typeof state.stock === "object" && state.stock !== null;
    if (!looksRight || state.date !== getTodayText()) {
        return false;
    }

    // Only keep cart lines and order lines for items that are still on the menu
    const onMenu = line => findItemById(line.itemId) !== undefined;

    currentMeal = state.currentMeal === "dinner" ? "dinner" : "lunch";
    cart = state.cart.filter(onMenu);
    nextLineId = Number(state.nextLineId) || 1;
    budget = typeof state.budget === "number" ? state.budget : null;
    orders = state.orders.map(order => ({
        ...order,
        placedAt: new Date(order.placedAt),     // text back into a Date
        lines: order.lines.filter(onMenu)
    }));
    nextOrderNumber = Number(state.nextOrderNumber) || FIRST_ORDER_NUMBER;
    for (const item of MENU_ITEMS) {
        if (Number.isInteger(state.stock[item.id]) && state.stock[item.id] >= 0) {
            item.stock = state.stock[item.id];
        }
    }

    // Show the saved budget in both budget boxes
    if (budget !== null) {
        document.getElementById("budget-input").value = budget;
        document.getElementById("menu-budget-input").value = budget;
    }
    return true;
}

// "Reset Demo Data": clears the cart, all orders, and the budget,
// and puts every item back to its starting stock
function resetDemo() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(RESERVATIONS_KEY);
    } catch (error) {
        // Nothing saved to remove
    }
    reservations = [];
    nextReservationNumber = FIRST_RESERVATION_NUMBER;
    selectedSlot = null;
    cancelConfirmReservation = null;
    justMadeReservation = null;

    for (const item of MENU_ITEMS) {
        item.stock = STARTING_STOCK[item.id];
    }
    cart = [];
    nextLineId = 1;
    orders = [];
    nextOrderNumber = FIRST_ORDER_NUMBER;
    budget = null;
    justPlacedOrderNumber = null;
    cancelConfirmOrder = null;
    lastHelpItems = [];
    showOnlyAffordable = false;

    // Clear the boxes, checkboxes, and messages on every page
    for (const id of ["budget-input", "menu-budget-input", "customer-name", "pickup-time", "help-question",
                      "reserve-party", "reserve-date", "reserve-name", "reserve-phone", "reserve-notes"]) {
        document.getElementById(id).value = "";
    }
    document.getElementById("fits-only").checked = false;
    document.getElementById("help-answer").innerHTML = "";
    for (const id of ["budget-error", "menu-budget-error", "name-error", "pickup-error", "checkout-error", "cart-error",
                      "reserve-party-error", "reserve-date-error", "reserve-time-error", "reserve-name-error",
                      "reserve-phone-error", "reserve-notes-error"]) {
        setError(document.getElementById(id), null, "");
    }
    document.getElementById("reset-confirm").hidden = true;

    switchMeal("lunch");
    renderCart();
    populateReportControls();
    renderReport();
    renderReservePage();
    showToast("Demo data reset: empty cart, no orders or reservations, and all stock restored.");
}


/* ---------- 10. Checkout ---------- */

// Shows the kitchen hours under the pickup list, and refreshes the list
function updatePickupHint() {
    const closes = KITCHEN_CLOSE_HOUR * 60;
    const hours = `Kitchen hours: ${formatClock(KITCHEN_OPEN_HOUR * 60)} – ${formatClock(closes)}`;
    document.getElementById("pickup-hint").textContent =
        `${hours} · Food takes about ${PREP_MINUTES} minutes to prepare.`;
    updatePickupOptions();
}

// Fills the pickup drop-down with only the times that are allowed right now:
// "As soon as possible" first, then every 15 minutes until the kitchen closes.
// Keeps the customer's choice if it's still allowed; otherwise goes back to "As soon as possible".
function updatePickupOptions() {
    const select = document.getElementById("pickup-time");
    const previous = select.value;
    const earliest = getEarliestAllowedPickup();
    const closes = KITCHEN_CLOSE_HOUR * 60;

    if (earliest > closes) {
        select.innerHTML = `<option value="">Closed for online orders today</option>`;
        return;
    }

    let html = `<option value="asap">ASAP, ready about ${formatClock(earliest)}</option>`;
    const firstStep = Math.ceil(earliest / PICKUP_STEP_MINUTES) * PICKUP_STEP_MINUTES;
    for (let minutes = firstStep; minutes <= closes; minutes += PICKUP_STEP_MINUTES) {
        const value = String(Math.floor(minutes / 60)).padStart(2, "0") + ":" + String(minutes % 60).padStart(2, "0");
        html += `<option value="${value}">${formatClock(minutes)}</option>`;
    }
    select.innerHTML = html;

    const stillAllowed = [...select.options].some(option => option.value === previous);
    select.value = stillAllowed ? previous : "asap";
}

// Checks the cart one last time before the order is placed.
// Returns an error message, or "" if everything is OK.
function checkCartBeforeOrder() {
    if (cart.length === 0) {
        return "Your cart is empty. Add something from the menu first.";
    }

    // Items can sell out or stop being served while the customer shops
    for (const line of cart) {
        const item = findItemById(line.itemId);
        const reason = getUnavailableReason(item);
        if (reason) {
            return `${item.name} is no longer available (${reason}). Please remove it from your cart.`;
        }
        if (getQuantityInCart(item.id) > item.stock) {
            return `Only ${item.stock} ${item.name} left. Please lower the quantity.`;
        }
    }

    // The budget box must be valid, and the order must fit the budget
    if (validateBudget(document.getElementById("budget-input").value)) {
        return "Please fix or clear your budget before placing the order.";
    }
    const totals = calculateTotals();
    if (budget !== null && totals.total > budget) {
        const over = roundMoney(totals.total - budget);
        return `Your total is ${formatMoney(over)} over your ${formatMoney(budget)} budget. ` +
               `Remove items or raise your budget to place the order.`;
    }
    return "";
}

// Runs when "Place Order" is pressed
function placeOrder() {
    const nameInput = document.getElementById("customer-name");
    const pickupInput = document.getElementById("pickup-time");

    // Check every field, so the customer sees all problems at once
    const nameError = validateName(nameInput.value);
    const pickupError = validatePickupTime(pickupInput.value);
    const cartError = checkCartBeforeOrder();

    setError(document.getElementById("name-error"), nameInput, nameError);
    setError(document.getElementById("pickup-error"), pickupInput, pickupError);
    setError(document.getElementById("checkout-error"), null, cartError);

    if (nameError || pickupError || cartError) {
        return;
    }

    // Everything is OK: save the order
    const order = {
        number: nextOrderNumber,
        name: nameInput.value.trim(),
        meal: cart[0].meal,
        pickupMinutes: getPickupMinutes(pickupInput.value),
        placedAt: new Date(),
        lines: cart.map(line => ({ ...line })),   // copy each line
        totals: calculateTotals(),
        budget: budget,
        status: "placed"     // becomes "cancelled" if the customer cancels
    };
    orders.push(order);
    nextOrderNumber++;

    // Take the ordered items out of stock
    for (const line of order.lines) {
        findItemById(line.itemId).stock -= line.quantity;
    }

    // Empty the cart and the checkout boxes for the next order
    cart = [];
    nameInput.value = "";
    pickupInput.value = "asap";
    renderMenu();
    renderCart();

    // Show the new order's report
    justPlacedOrderNumber = order.number;
    populateReportControls(String(order.number));
    renderReport();
    showPage("summary");
}


/* ---------- 11. Order summary report ---------- */

// Fills the "Report for" and "Show" drop-down lists.
// selectedOrder picks which report to show ("1001", "all", ...)
function populateReportControls(selectedOrder) {
    const orderSelect = document.getElementById("report-order");
    const previous = selectedOrder || orderSelect.value;

    // Newest order first, then the staff view of all orders
    let html = "";
    for (let i = orders.length - 1; i >= 0; i--) {
        const order = orders[i];
        const cancelledNote = order.status === "cancelled" ? " (cancelled)" : "";
        html += `<option value="${order.number}">Order #${order.number} – ${escapeHtml(order.name)}${cancelledNote}</option>`;
    }
    if (orders.length > 1) {
        html += `<option value="all">All orders today (staff view)</option>`;
    }
    orderSelect.innerHTML = html;
    if ([...orderSelect.options].some(option => option.value === previous)) {
        orderSelect.value = previous;
    }

    populateFilterOptions();
}

// Fills the "Show" list with only the sections in the chosen report
function populateFilterOptions() {
    const filterSelect = document.getElementById("report-filter");
    const previous = filterSelect.value;
    const lines = getReportLines(document.getElementById("report-order").value);

    let html = `<option value="all">All sections</option>`;
    for (const section of MENU_SECTIONS) {
        if (lines.some(line => findItemById(line.itemId).section === section.id)) {
            html += `<option value="${section.id}">${escapeHtml(getSectionLabel(section))}</option>`;
        }
    }
    filterSelect.innerHTML = html;
    if ([...filterSelect.options].some(option => option.value === previous)) {
        filterSelect.value = previous;
    }
}

// A section's name for the report. Shows both names if they differ,
// e.g. "LWR Classics / Main Street Classics"
function getSectionLabel(section) {
    const names = [section.lunch, section.dinner].filter(Boolean);
    return [...new Set(names)].join(" / ");
}

// The orders included in a report: one order, or all of them.
// Cancelled orders are left out of the staff view's sales numbers.
function getReportOrders(selection) {
    if (selection === "all") {
        return orders.filter(order => order.status !== "cancelled");
    }
    return orders.filter(order => String(order.number) === selection);
}

// The lines in a report. For "all orders", the same item with the
// same options is combined into one line, so it's easy to see what sold.
function getReportLines(selection) {
    const combined = [];
    for (const order of getReportOrders(selection)) {
        for (const line of order.lines) {
            const match = combined.find(existing =>
                existing.itemId === line.itemId &&
                existing.unitPrice === line.unitPrice &&
                describeOptions(existing) === describeOptions(line)
            );
            if (match) {
                match.quantity += line.quantity;
            } else {
                combined.push({ ...line });
            }
        }
    }
    return combined;
}

// Sorts report lines the way the customer picked
function sortReportLines(lines, sortBy) {
    const menuPosition = line => MENU_ITEMS.findIndex(item => item.id === line.itemId);
    const lineTotal = line => line.unitPrice * line.quantity;

    const sorted = [...lines];
    if (sortBy === "price-high") {
        sorted.sort((a, b) => lineTotal(b) - lineTotal(a));
    } else if (sortBy === "price-low") {
        sorted.sort((a, b) => lineTotal(a) - lineTotal(b));
    } else if (sortBy === "quantity") {
        sorted.sort((a, b) => b.quantity - a.quantity);
    } else if (sortBy === "name") {
        sorted.sort((a, b) => a.name.replace(/"/g, "").localeCompare(b.name.replace(/"/g, "")));
    } else {
        sorted.sort((a, b) => menuPosition(a) - menuPosition(b));
    }
    return sorted;
}

// Adds up money spent in each menu section, for the breakdown chart
function getSectionBreakdown(lines) {
    const breakdown = [];
    for (const section of MENU_SECTIONS) {
        let amount = 0;
        for (const line of lines) {
            if (findItemById(line.itemId).section === section.id) {
                amount += line.unitPrice * line.quantity;
            }
        }
        if (amount > 0) {
            breakdown.push({ name: getSectionLabel(section), amount: roundMoney(amount) });
        }
    }
    return breakdown;
}

// Builds one small "stat" box for the top of the report
function buildStat(label, value) {
    return `<div class="stat"><span class="stat-label">${label}</span>
            <span class="stat-value">${value}</span></div>`;
}

// Draws the whole Order Summary page
function renderReport() {
    const reportElement = document.getElementById("report");
    const controls = document.getElementById("report-controls");

    if (orders.length === 0) {
        controls.hidden = true;
        reportElement.innerHTML = `
            <div class="panel empty-cart">
                <p>No orders yet. Your order summary will appear here after you place an order.</p>
                <button class="btn btn-primary" data-page="menu">Start an Order</button>
            </div>`;
        return;
    }
    controls.hidden = false;

    // Read the customer's report settings
    const selection = document.getElementById("report-order").value;
    const filter = document.getElementById("report-filter").value;
    const sortBy = document.getElementById("report-sort").value;
    const isAllOrders = selection === "all";
    const reportOrders = getReportOrders(selection);

    if (reportOrders.length === 0) {
        reportElement.innerHTML = `<div class="panel empty-cart"><p>Every order today has been cancelled, so there are no sales to show.</p></div>`;
        return;
    }

    // Every line in the report, then only the ones that match the filter
    const allLines = getReportLines(selection);
    const shownLines = sortReportLines(
        allLines.filter(line => filter === "all" || findItemById(line.itemId).section === filter),
        sortBy
    );

    // Totals for the whole report (all orders added together if "all")
    const totals = { subtotal: 0, tax: 0, total: 0 };
    for (const order of reportOrders) {
        totals.subtotal += order.totals.subtotal;
        totals.tax += order.totals.tax;
        totals.total += order.totals.total;
    }
    totals.subtotal = roundMoney(totals.subtotal);
    totals.tax = roundMoney(totals.tax);
    totals.total = roundMoney(totals.total);

    let html = "";

    // Thank-you message right after an order is placed
    const order = reportOrders[0];
    const isCancelled = !isAllOrders && order.status === "cancelled";
    if (!isAllOrders && !isCancelled && order.number === justPlacedOrderNumber) {
        html += `
            <div class="confirmation">
                <h2>Thank you, ${escapeHtml(order.name)}!</h2>
                <p>Order #${order.number} is confirmed. Pick it up today at ${formatClock(order.pickupMinutes)}
                   at Delany's, 8110 Lakewood Main St.</p>
            </div>`;
    }

    // Report heading
    html += `<div class="panel receipt"><div class="receipt-head"><span class="brand-name small">Delany's</span>`;
    if (isAllOrders) {
        const cancelledCount = orders.length - reportOrders.length;
        const cancelledText = cancelledCount > 0 ? ` · ${cancelledCount} cancelled (not counted)` : "";
        const orderWord = reportOrders.length === 1 ? "order" : "orders";
        html += `<h2>All Orders Today</h2><p>${reportOrders.length} ${orderWord} · Staff view${cancelledText}</p>`;
    } else {
        const statusBadge = isCancelled ? ` <span class="badge badge-out">Cancelled</span>` : "";
        html += `<h2>Order #${order.number}${statusBadge}</h2>
                 <p>Name: ${escapeHtml(order.name)} · ${capitalize(order.meal)} ·
                    Pickup ${formatClock(order.pickupMinutes)} · Placed ${formatClock(minutesOfDay(order.placedAt))}</p>`;
    }
    html += `</div>`;

    // Quick numbers
    let itemCount = 0;
    for (const line of allLines) {
        itemCount += line.quantity;
    }
    const topLine = sortReportLines(allLines, "quantity")[0];

    html += `<div class="report-stats">`;
    html += buildStat("Items", itemCount);
    html += buildStat("Total", formatMoney(totals.total));
    if (isAllOrders) {
        html += buildStat("Average order", formatMoney(roundMoney(totals.total / reportOrders.length)));
        html += buildStat("Top seller", `${escapeHtml(topLine.name)} (${topLine.quantity})`);
    } else if (order.budget !== null) {
        html += buildStat("Budget left", formatMoney(roundMoney(order.budget - order.totals.total)));
    }
    html += `</div>`;

    // Item table
    html += `
        <table class="receipt-table">
            <thead>
                <tr><th>Item</th><th>Section</th><th class="num">Qty</th><th class="num">Each</th><th class="num">Price</th></tr>
            </thead>
            <tbody>`;
    let shownSubtotal = 0;
    for (const line of shownLines) {
        const lineTotal = roundMoney(line.unitPrice * line.quantity);
        const options = describeOptions(line);
        const section = MENU_SECTIONS.find(s => s.id === findItemById(line.itemId).section);
        shownSubtotal += lineTotal;
        html += `
                <tr>
                    <td>${escapeHtml(line.name)}${options ? ` <small>(${escapeHtml(options)})</small>` : ""}</td>
                    <td><small>${escapeHtml(section[line.meal])}</small></td>
                    <td class="num">${line.quantity}</td>
                    <td class="num">${formatMoney(line.unitPrice)}</td>
                    <td class="num">${formatMoney(lineTotal)}</td>
                </tr>`;
    }
    html += `</tbody><tfoot>`;
    if (filter !== "all") {
        html += `<tr><td colspan="4">Shown items</td><td class="num">${formatMoney(roundMoney(shownSubtotal))}</td></tr>`;
    }
    html += `
                <tr><td colspan="4">Subtotal</td><td class="num">${formatMoney(totals.subtotal)}</td></tr>
                <tr><td colspan="4">Sales tax (7%)</td><td class="num">${formatMoney(totals.tax)}</td></tr>
                <tr class="grand-total"><td colspan="4">Total</td><td class="num">${formatMoney(totals.total)}</td></tr>
            </tfoot>
        </table>`;

    // Note explaining the filter
    if (filter !== "all") {
        const percent = Math.round((shownSubtotal / totals.subtotal) * 100);
        html += `<p class="filter-note">Showing ${shownLines.length} of ${allLines.length} lines ·
                 ${formatMoney(roundMoney(shownSubtotal))} is ${percent}% of the subtotal.</p>`;
    }

    // Spending by section
    html += `<h2>Spending by Section</h2>`;
    for (const part of getSectionBreakdown(allLines)) {
        const percent = (part.amount / totals.subtotal) * 100;
        html += `
            <div class="breakdown-row">
                <span>${escapeHtml(part.name)}</span>
                <div class="breakdown-bar"><div class="breakdown-fill" style="width: ${percent}%"></div></div>
                <span class="breakdown-amount">${formatMoney(part.amount)}</span>
            </div>`;
    }

    // Raw/undercooked advisory if any ordered item needs it
    if (allLines.some(line => findItemById(line.itemId).advisory)) {
        html += `<p class="advisory">* Consuming raw or undercooked meats, poultry, seafood, shellfish, or eggs may increase your risk of foodborne illness.</p>`;
    }
    html += `</div>`;

    // Buttons under a single order: start a new one, or cancel this one
    if (!isAllOrders) {
        html += `<div class="report-buttons">`;
        html += `<button class="btn btn-primary" data-page="menu">Start a New Order</button>`;
        if (!isCancelled && cancelConfirmOrder === order.number) {
            html += `<p class="cancel-question">Cancel order #${order.number}? This can't be undone.</p>
                     <button class="btn btn-danger" data-confirm-cancel="${order.number}">Yes, Cancel Order</button>
                     <button class="btn btn-secondary" data-keep-order>Keep Order</button>`;
        } else if (!isCancelled) {
            html += `<button class="btn btn-secondary" data-cancel-order="${order.number}">Cancel This Order</button>`;
        }
        html += `</div>`;
    }

    reportElement.innerHTML = html;
}

// Cancels a placed order and puts its items back in stock
function cancelOrder(orderNumber) {
    const order = orders.find(o => o.number === orderNumber);
    if (!order || order.status === "cancelled") {
        return;
    }
    order.status = "cancelled";
    for (const line of order.lines) {
        findItemById(line.itemId).stock += line.quantity;
    }

    cancelConfirmOrder = null;
    if (justPlacedOrderNumber === orderNumber) {
        justPlacedOrderNumber = null;
    }
    renderMenu();
    saveState();
    populateReportControls(String(orderNumber));
    renderReport();
    showToast(`Order #${orderNumber} was cancelled. Its items are back in stock.`);
}


/* ---------- 12. Help page ----------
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


/* ---------- 12b. Events & Music page ---------- */

// Turns "2026-12-20" into a Date at midnight, local time
function parseLocalDate(text) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
}

// Midnight today, so dates can be compared by day
function getToday(now = new Date()) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// Works out where an event stands compared to today.
// Returns { status, daysAway } where status is "today", "upcoming", "past", or "ongoing"
function getEventStatus(event, now = new Date()) {
    const today = getToday(now);
    const msPerDay = 24 * 60 * 60 * 1000;

    if (event.type === "special") {
        const daysAway = Math.round((parseLocalDate(event.date) - today) / msPerDay);
        if (daysAway < 0) {
            return { status: "past", daysAway: daysAway };
        }
        return { status: daysAway === 0 ? "today" : "upcoming", daysAway: daysAway };
    }

    if (event.type === "weekly") {
        // Days until the next time it's on (0 = today)
        const daysAway = (DAY_NAMES.indexOf(event.day) - today.getDay() + 7) % 7;
        return { status: daysAway === 0 ? "today" : "upcoming", daysAway: daysAway };
    }

    return { status: "ongoing", daysAway: Infinity };
}

// Describes when an event happens, e.g. "Sunday, December 20 · 12:00 PM – 2:00 PM"
function describeEventTime(event) {
    let when = "";
    if (event.type === "special") {
        when = parseLocalDate(event.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    } else if (event.type === "weekly") {
        when = "Every " + event.day;
    }
    if (event.time) {
        const end = event.endTime
            ? (event.endTime.startsWith("until") ? " " + event.endTime : " – " + event.endTime)
            : "";
        when += " · " + event.time + end;
    }
    return when;
}

// The label in the corner of an event card
function buildEventBadge(status) {
    if (status.status === "today") {
        return `<span class="badge badge-today">Today</span>`;
    }
    if (status.status === "upcoming") {
        const text = status.daysAway === 1 ? "Tomorrow" : `In ${status.daysAway} days`;
        return `<span class="badge">${text}</span>`;
    }
    return `<span class="badge">Ongoing</span>`;
}

// The events to show, in order: today's first, then by how soon they are,
// then ongoing ones. Past one-time events are left out.
function getUpcomingEvents(now = new Date()) {
    return EVENTS
        .map(event => ({ event: event, status: getEventStatus(event, now) }))
        .filter(entry => entry.status.status !== "past")
        .sort((a, b) => a.status.daysAway - b.status.daysAway);
}

// Draws the Events & Music page
function renderEvents() {
    let html = "";
    for (const entry of getUpcomingEvents()) {
        const event = entry.event;
        const when = describeEventTime(event);
        const price = event.price ? `<p class="event-price">${escapeHtml(event.price)}</p>` : "";

        // The Sunday Roast can be ordered here, so it gets a menu button
        const menuButton = event.menuSection
            ? `<button type="button" class="btn btn-primary btn-small" data-help-section="${event.menuSection}"
                       data-help-meal="dinner">See on menu</button>`
            : "";

        html += `
            <article class="event-card ${entry.status.status === "today" ? "is-today" : ""}">
                <div class="item-top">
                    <h2 class="event-name">${escapeHtml(event.name)}</h2>
                    ${buildEventBadge(entry.status)}
                </div>
                ${when ? `<p class="event-when">${escapeHtml(when)}</p>` : ""}
                ${price}
                <p class="item-desc">${escapeHtml(event.description)}</p>
                <div class="event-bottom">
                    <a class="event-link" href="${event.link}" target="_blank" rel="noopener">${escapeHtml(event.link.replace("https://", ""))}</a>
                    ${menuButton}
                </div>
            </article>`;
    }
    document.getElementById("events-list").innerHTML = html;
    renderMusicLineup();   // the lineup refreshes whenever the event cards do
}

// Draws the Live Music Lineup below the event cards: every show that hasn't
// happened yet, in date order, with who is playing and when
function renderMusicLineup() {
    const today = getToday();
    const shows = MUSIC_LINEUP
        .filter(show => parseLocalDate(show.date) >= today)
        .sort((a, b) => a.date.localeCompare(b.date));

    if (shows.length === 0) {
        document.getElementById("music-list").innerHTML =
            `<p class="hint">No shows are posted right now. Check delanyspublichouse.com/music for the latest lineup.</p>`;
        return;
    }

    let html = "";
    for (const show of shows) {
        const isToday = parseLocalDate(show.date).getTime() === today.getTime();
        const times = show.endTime ? `${show.time} – ${show.endTime}` : show.time;
        html += `
            <div class="music-row ${isToday ? "is-today" : ""}">
                <div class="music-date">
                    ${escapeHtml(formatLongDate(show.date))}
                    ${isToday ? `<span class="badge badge-today">Today</span>` : ""}
                </div>
                <div class="music-artist">${escapeHtml(show.artist)}</div>
                <div class="music-time">${escapeHtml(times)}</div>
            </div>`;
    }
    document.getElementById("music-list").innerHTML = html;
}


/* ---------- 12c. Reservations page ----------
   Customers choose a party size and date, then pick from the times when a
   table big enough is free. Each reservation holds the smallest table that
   fits the party for 90 minutes, so times fill up as people book. */

// Turns a Date into "YYYY-MM-DD" (local time)
function formatDateText(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
}

// A date some number of days after another date
function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

// "2026-12-20" -> "Sunday, December 20"
function formatLongDate(text) {
    return parseLocalDate(text).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

// Checks the party size. The value is "" (not chosen), "1" to "8", or "9+".
function validatePartySize(value) {
    if (value === "") {
        return "Please choose how many people are coming.";
    }
    if (value === "9+") {
        return `Online reservations are for up to ${MAX_ONLINE_PARTY} people. For bigger groups, please call (941) 222-1100 or ask about private events.`;
    }
    const size = Number(value);
    if (!Number.isInteger(size) || size < 1 || size > MAX_ONLINE_PARTY) {
        return `Please choose a party size from 1 to ${MAX_ONLINE_PARTY}.`;
    }
    return "";
}

// Checks the reservation date: not in the past, and not too far ahead
function validateReservationDate(text, now = new Date()) {
    if (text === "") {
        return "Please choose a date.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || isNaN(parseLocalDate(text))) {
        return "Please enter a valid date.";
    }
    const date = parseLocalDate(text);
    const today = getToday(now);
    if (date < today) {
        return "That date has already passed. Please choose today or a later date.";
    }
    if (date > addDays(today, RESERVE_DAYS_AHEAD)) {
        return `Reservations can be made up to ${RESERVE_DAYS_AHEAD} days ahead.`;
    }
    return "";
}

// Checks the optional phone number. Allows formats like (941) 555-0123,
// 941-555-0123, or 9415550123, as long as it has 10 digits (11 with a leading 1).
function validatePhone(text) {
    const trimmed = text.trim();
    if (trimmed === "") {
        return "";
    }
    if (!/^[\d\s().+-]+$/.test(trimmed)) {
        return "Phone numbers can only use digits, spaces, dashes, and parentheses.";
    }
    const digits = trimmed.replace(/\D/g, "");
    const isValid = digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
    return isValid ? "" : "Please enter a 10-digit phone number, like (941) 555-0123.";
}

// Every reservation time, in minutes after midnight (11:00 AM, 11:30 AM, ... 10:00 PM)
function getAllSlots() {
    const slots = [];
    for (let minutes = RESERVE_FIRST_SLOT; minutes <= RESERVE_LAST_SLOT; minutes += SLOT_MINUTES) {
        slots.push(minutes);
    }
    return slots;
}

// True if a same-day time is too soon to book
function isSlotTooSoon(dateText, minutes, now = new Date()) {
    return dateText === formatDateText(now) && minutes < minutesOfDay(now) + RESERVE_LEAD_MINUTES;
}

// Finds the smallest free table that fits the party at this date and time,
// or null if every table that fits is taken. A table is taken if another
// reservation on it starts less than 90 minutes before or after this time.
function findFreeTable(dateText, minutes, partySize) {
    const fittingTables = TABLES
        .filter(table => table.seats >= partySize)
        .sort((a, b) => a.seats - b.seats);

    for (const table of fittingTables) {
        const isTaken = reservations.some(reservation =>
            reservation.status === "booked" &&
            reservation.date === dateText &&
            reservation.tableId === table.id &&
            Math.abs(reservation.minutes - minutes) < TABLE_HOLD_MINUTES
        );
        if (!isTaken) {
            return table;
        }
    }
    return null;
}

// Sets the earliest and latest dates the date box allows
function updateReserveDateLimits() {
    const today = getToday();
    const dateInput = document.getElementById("reserve-date");
    dateInput.min = formatDateText(today);
    dateInput.max = formatDateText(addDays(today, RESERVE_DAYS_AHEAD));
}

// Fills the party size list: "Choose...", 1 guest ... 8 guests, "9 or more"
function buildPartySizeOptions() {
    let html = `<option value="">Choose...</option>`;
    for (let size = 1; size <= MAX_ONLINE_PARTY; size++) {
        html += `<option value="${size}">${size} ${size === 1 ? "guest" : "guests"}</option>`;
    }
    html += `<option value="9+">9 or more</option>`;
    document.getElementById("reserve-party").innerHTML = html;
}

// Draws the time buttons for the chosen party size and date.
// Times that are too soon or have no free table are disabled.
function renderReserveTimes() {
    const timesElement = document.getElementById("reserve-times");
    const partyValue = document.getElementById("reserve-party").value;
    const dateText = document.getElementById("reserve-date").value;

    if (validatePartySize(partyValue) || validateReservationDate(dateText)) {
        selectedSlot = null;
        timesElement.innerHTML = `<p class="hint">Choose a party size and date to see open times.</p>`;
        return;
    }

    const partySize = Number(partyValue);
    let html = "";
    let openCount = 0;
    for (const minutes of getAllSlots()) {
        const isOpen = !isSlotTooSoon(dateText, minutes) && findFreeTable(dateText, minutes, partySize) !== null;
        if (isOpen) {
            openCount++;
        }
        const selected = isOpen && minutes === selectedSlot ? "selected" : "";
        html += `<button type="button" class="time-slot ${selected}" data-slot="${minutes}" ${isOpen ? "" : "disabled"}
                         aria-pressed="${selected ? "true" : "false"}">${formatClock(minutes)}</button>`;
    }

    // If the picked time is no longer open (e.g. the date changed), forget it
    if (selectedSlot !== null && (isSlotTooSoon(dateText, selectedSlot) || !findFreeTable(dateText, selectedSlot, partySize))) {
        selectedSlot = null;
    }

    if (openCount === 0) {
        html = `<p class="hint">No tables for ${partySize} are open on ${formatLongDate(dateText)}. Please try another day or call (941) 222-1100.</p>`;
    }
    timesElement.innerHTML = html;
}

// Runs when a time button is clicked
function selectSlot(minutes) {
    selectedSlot = minutes;
    setError(document.getElementById("reserve-time-error"), null, "");
    renderReserveTimes();
}

// Runs when "Reserve Table" is pressed
function makeReservation() {
    const partyInput = document.getElementById("reserve-party");
    const dateInput = document.getElementById("reserve-date");
    const nameInput = document.getElementById("reserve-name");
    const phoneInput = document.getElementById("reserve-phone");
    const notesInput = document.getElementById("reserve-notes");

    // Check every field, so the customer sees all problems at once
    const partyError = validatePartySize(partyInput.value);
    const dateError = validateReservationDate(dateInput.value);
    const nameError = validateName(nameInput.value, "reservation");
    const phoneError = validatePhone(phoneInput.value);
    const notesError = notesInput.value.length > 200 ? "Please keep special requests to 200 characters or fewer." : "";
    let timeError = "";
    if (!partyError && !dateError) {
        if (selectedSlot === null) {
            timeError = "Please choose a time.";
        } else if (isSlotTooSoon(dateInput.value, selectedSlot) ||
                   !findFreeTable(dateInput.value, selectedSlot, Number(partyInput.value))) {
            timeError = "Sorry, that time was just taken. Please choose another time.";
            selectedSlot = null;
            renderReserveTimes();
        }
    }

    setError(document.getElementById("reserve-party-error"), partyInput, partyError);
    setError(document.getElementById("reserve-date-error"), dateInput, dateError);
    setError(document.getElementById("reserve-time-error"), null, timeError);
    setError(document.getElementById("reserve-name-error"), nameInput, nameError);
    setError(document.getElementById("reserve-phone-error"), phoneInput, phoneError);
    setError(document.getElementById("reserve-notes-error"), notesInput, notesError);

    if (partyError || dateError || timeError || nameError || phoneError || notesError) {
        return;
    }

    // Everything is OK: hold the table
    const partySize = Number(partyInput.value);
    const table = findFreeTable(dateInput.value, selectedSlot, partySize);
    const reservation = {
        number: nextReservationNumber,
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        partySize: partySize,
        date: dateInput.value,
        minutes: selectedSlot,
        tableId: table.id,
        notes: notesInput.value.trim(),
        status: "booked"
    };
    reservations.push(reservation);
    nextReservationNumber++;
    justMadeReservation = reservation.number;
    saveReservations();

    // Clear the personal details, but keep the date and party size
    nameInput.value = "";
    phoneInput.value = "";
    notesInput.value = "";
    selectedSlot = null;
    renderReservePage();
    showToast(`Table reserved for ${reservation.name}, party of ${partySize}.`);
}

// Cancels a reservation, which frees its table
function cancelReservation(number) {
    const reservation = reservations.find(r => r.number === number);
    if (!reservation || reservation.status !== "booked") {
        return;
    }
    reservation.status = "cancelled";
    cancelConfirmReservation = null;
    if (justMadeReservation === number) {
        justMadeReservation = null;
    }
    saveReservations();
    renderReservePage();
    showToast(`Reservation #${number} was cancelled.`);
}

// Describes a reservation, e.g. "Party of 4 · Sunday, December 20 at 6:30 PM · Table T5"
function describeReservation(reservation) {
    return `Party of ${reservation.partySize} · ${formatLongDate(reservation.date)} at ${formatClock(reservation.minutes)} · Table ${reservation.tableId}`;
}

// Draws the confirmation message and the list of upcoming reservations
function renderReservations() {
    // Confirmation for the reservation that was just made
    const confirmation = document.getElementById("reserve-confirmation");
    const justMade = reservations.find(r => r.number === justMadeReservation && r.status === "booked");
    confirmation.innerHTML = justMade
        ? `<div class="confirmation">
               <h2>You're booked, ${escapeHtml(justMade.name)}!</h2>
               <p>Reservation #${justMade.number}: ${escapeHtml(describeReservation(justMade))}.</p>
           </div>`
        : "";

    // Upcoming booked reservations, soonest first
    const upcoming = reservations
        .filter(r => r.status === "booked")
        .sort((a, b) => a.date.localeCompare(b.date) || a.minutes - b.minutes);

    if (upcoming.length === 0) {
        document.getElementById("reserve-list").innerHTML = `<p class="hint">No reservations yet.</p>`;
        return;
    }

    let html = "";
    for (const reservation of upcoming) {
        const extras = [reservation.phone, reservation.notes].filter(Boolean).map(escapeHtml).join(" · ");
        let buttons;
        if (cancelConfirmReservation === reservation.number) {
            buttons = `<p class="cancel-question">Cancel this reservation?</p>
                       <button type="button" class="btn btn-danger btn-small" data-confirm-reservation-cancel="${reservation.number}">Yes, Cancel</button>
                       <button type="button" class="btn btn-secondary btn-small" data-keep-reservation>Keep It</button>`;
        } else {
            buttons = `<button type="button" class="link-button danger" data-cancel-reservation="${reservation.number}">Cancel</button>`;
        }
        html += `
            <div class="reservation-row">
                <div>
                    <h3 class="item-name">#${reservation.number} · ${escapeHtml(reservation.name)}</h3>
                    <p class="item-options">${escapeHtml(describeReservation(reservation))}</p>
                    ${extras ? `<p class="item-options">${extras}</p>` : ""}
                </div>
                <div class="reservation-buttons">${buttons}</div>
            </div>`;
    }
    document.getElementById("reserve-list").innerHTML = html;
}

// Redraws everything on the Reservations page
function renderReservePage() {
    updateReserveDateLimits();
    renderReserveTimes();
    renderReservations();
}


/* ---------- 13. Pop-up messages ---------- */

// Shows a short message at the bottom of the screen for a few seconds
function showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), type === "error" ? 6000 : 3000);
}


/* ---------- 14. Event listeners ---------- */

// One click listener for the whole page. It checks what was clicked
// and calls the matching function.
document.addEventListener("click", event => {
    // Any button with data-page="..." opens that page
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) {
        showPage(pageButton.dataset.page);
        return;
    }

    // Lunch / Dinner switch
    const mealButton = event.target.closest("[data-meal]");
    if (mealButton) {
        switchMeal(mealButton.dataset.meal);
        return;
    }

    // Section shortcut buttons on the Menu page
    const jumpButton = event.target.closest("[data-jump-to]");
    if (jumpButton) {
        jumpToSection(jumpButton.dataset.jumpTo);
        return;
    }

    // "Add to Cart" on a menu item opens the options window
    const addButton = event.target.closest("[data-add-item]");
    if (addButton) {
        openItemDialog(addButton.dataset.addItem);
        return;
    }

    // − and + buttons in the cart
    const stepButton = event.target.closest("[data-qty-step]");
    if (stepButton) {
        const line = findCartLine(Number(stepButton.dataset.lineId));
        changeQuantity(line.lineId, line.quantity + Number(stepButton.dataset.qtyStep));
        return;
    }

    // "Remove" in the cart
    const removeButton = event.target.closest("[data-remove-line]");
    if (removeButton) {
        removeFromCart(Number(removeButton.dataset.removeLine));
        return;
    }
});

// Reservations page
document.getElementById("reserve-party").addEventListener("change", event => {
    setError(document.getElementById("reserve-party-error"), event.target, validatePartySize(event.target.value));
    renderReserveTimes();
});
document.getElementById("reserve-date").addEventListener("change", event => {
    setError(document.getElementById("reserve-date-error"), event.target, validateReservationDate(event.target.value));
    renderReserveTimes();
});
for (const id of ["reserve-name", "reserve-phone", "reserve-notes"]) {
    document.getElementById(id).addEventListener("input", event => {
        setError(document.getElementById(id + "-error"), event.target, "");
    });
}
document.getElementById("reserve-form").addEventListener("submit", event => {
    event.preventDefault();   // stop the page from reloading
    makeReservation();
});
document.getElementById("page-reserve").addEventListener("click", event => {
    const slotButton = event.target.closest("[data-slot]");
    if (slotButton) {
        selectSlot(Number(slotButton.dataset.slot));
        return;
    }
    const cancelButton = event.target.closest("[data-cancel-reservation]");
    if (cancelButton) {
        cancelConfirmReservation = Number(cancelButton.dataset.cancelReservation);   // ask first
        renderReservations();
        return;
    }
    const confirmButton = event.target.closest("[data-confirm-reservation-cancel]");
    if (confirmButton) {
        cancelReservation(Number(confirmButton.dataset.confirmReservationCancel));
        return;
    }
    if (event.target.closest("[data-keep-reservation]")) {
        cancelConfirmReservation = null;
        renderReservations();
    }
});

// "Reset Demo Data" asks first, then resets
document.getElementById("reset-demo").addEventListener("click", () => {
    document.getElementById("reset-confirm").hidden = false;
});
document.getElementById("reset-yes").addEventListener("click", resetDemo);
document.getElementById("reset-no").addEventListener("click", () => {
    document.getElementById("reset-confirm").hidden = true;
});

// Cancel-order buttons on the Order Summary page
document.getElementById("report").addEventListener("click", event => {
    const cancelButton = event.target.closest("[data-cancel-order]");
    if (cancelButton) {
        cancelConfirmOrder = Number(cancelButton.dataset.cancelOrder);   // ask "Are you sure?" first
        renderReport();
        return;
    }
    const confirmButton = event.target.closest("[data-confirm-cancel]");
    if (confirmButton) {
        cancelOrder(Number(confirmButton.dataset.confirmCancel));
        return;
    }
    if (event.target.closest("[data-keep-order]")) {
        cancelConfirmOrder = null;
        renderReport();
    }
});

// Buttons inside the options window
document.getElementById("dialog-add").addEventListener("click", confirmAddToCart);
document.getElementById("dialog-cancel").addEventListener("click", closeItemDialog);

// The window can also be closed with the Escape key
document.getElementById("item-dialog").addEventListener("close", () => {
    dialogItem = null;
});

// Whenever an option or quantity changes: update the price and clear old errors
document.getElementById("item-dialog").addEventListener("input", () => {
    setError(document.getElementById("dialog-error"), document.getElementById("dialog-qty"), "");
    updateDialogTotal();
});

// Pressing Enter in the quantity box adds to cart
document.getElementById("item-dialog").addEventListener("keydown", event => {
    if (event.key === "Enter" && event.target.id === "dialog-qty") {
        event.preventDefault();
        confirmAddToCart();
    }
});

// Typing a new quantity in the cart (checked when the box loses focus or Enter is pressed)
document.addEventListener("change", event => {
    if (event.target.matches(".qty-input")) {
        changeQuantity(Number(event.target.dataset.lineId), event.target.value);
    }
});

// Budget boxes (Cart page and Menu page)
document.getElementById("budget-input").addEventListener("input", event => updateBudget(event.target));
document.getElementById("menu-budget-input").addEventListener("input", event => updateBudget(event.target));

// "Only show items that fit my budget"
document.getElementById("fits-only").addEventListener("change", event => {
    showOnlyAffordable = event.target.checked;
    renderMenu();
});


// Checkout
document.getElementById("place-order").addEventListener("click", placeOrder);

// Clear a checkout error as soon as the customer starts fixing it
document.getElementById("customer-name").addEventListener("input", event => {
    setError(document.getElementById("name-error"), event.target, "");
});
document.getElementById("pickup-time").addEventListener("change", event => {
    setError(document.getElementById("pickup-error"), event.target, "");
});

// Report controls
document.getElementById("report-order").addEventListener("change", () => {
    cancelConfirmOrder = null;
    populateFilterOptions();
    renderReport();
});
document.getElementById("report-filter").addEventListener("change", renderReport);
document.getElementById("report-sort").addEventListener("change", renderReport);
document.getElementById("print-report").addEventListener("click", () => window.print());


// Help page: Ask button (or Enter) and example question buttons
document.getElementById("help-form").addEventListener("submit", event => {
    event.preventDefault();   // stop the page from reloading
    askQuestion(document.getElementById("help-question").value);
});
document.addEventListener("click", event => {
    const example = event.target.closest("[data-example-question]");
    if (example) {
        document.getElementById("help-question").value = example.dataset.exampleQuestion;
        askQuestion(example.dataset.exampleQuestion);
        return;
    }

    // Buttons inside help answers
    const addButton = event.target.closest("[data-help-add]");
    if (addButton) {
        addItemFromHelp(addButton.dataset.helpAdd);
        return;
    }
    if (event.target.closest("[data-help-fits-only]")) {
        showOnlyAffordable = true;
        document.getElementById("fits-only").checked = true;
        showSectionFromHelp(null, currentMeal);
        return;
    }
    const sectionButton = event.target.closest("[data-help-section]");
    if (sectionButton) {
        showSectionFromHelp(sectionButton.dataset.helpSection, sectionButton.dataset.helpMeal);
    }
});


/* ---------- 15. Start the program ---------- */

// Load anything saved earlier today BEFORE drawing, so the first save
// doesn't overwrite it with an empty cart
const restored = loadState();
loadReservations();
buildPartySizeOptions();

switchMeal(currentMeal);
renderCart();
populateReportControls();
renderReport();
renderFaq();
renderEvents();
renderReservePage();
document.getElementById("help-examples").innerHTML = buildExampleChips();
updatePickupHint();

// Every minute: update the pickup times, and redraw the menu, because some
// items depend on the time (the Sunday Roast unlocks at 4:00 PM on Sundays)
setInterval(() => {
    updatePickupHint();
    renderMenu();
}, 60 * 1000);

// Let the customer know their cart came back after a refresh
if (restored && cart.length > 0) {
    showToast("Welcome back! Your cart was saved.");
}
