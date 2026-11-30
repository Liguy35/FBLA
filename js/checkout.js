/* ==========================================================================
   js/checkout.js – Checkout
   --------------------------------------------------------------------------
   The pickup time list and placing an order: final checks, saving the order,
   and taking the items out of stock.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Checkout ---------- */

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
