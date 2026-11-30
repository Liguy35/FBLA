/* ==========================================================================
   js/validation.js – Input validation
   --------------------------------------------------------------------------
   Checks for everything a customer types: quantities, budgets, names, and
   pickup times. Each function returns an error message, or "" if the input is OK.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Input validation ----------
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
