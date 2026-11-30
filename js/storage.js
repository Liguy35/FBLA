/* ==========================================================================
   js/storage.js – Saving & loading
   --------------------------------------------------------------------------
   Saves the cart, orders, stock, and reservations in the browser's localStorage
   so a page refresh doesn't lose anything, and the Reset Demo Data tool.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Saving & loading ----------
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
