/* ==========================================================================
   js/cart.js – Options window, cart, totals, and budget
   --------------------------------------------------------------------------
   The window for choosing options and quantity, the cart (add, change, remove),
   and the totals, sales tax, and budget checks.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Item options window ---------- */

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


/* ---------- Cart ---------- */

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

    // Hover text on the cart icon, e.g. "Cart: 3 items"
    badge.closest(".cart-button").title = `Cart: ${count} item${count === 1 ? "" : "s"}`;

    // Make the number "pop" when it changes. Removing the class and reading
    // offsetWidth makes the browser restart the animation each time.
    if (changed) {
        badge.classList.remove("pop");
        void badge.offsetWidth;
        badge.classList.add("pop");
    }
}


/* ---------- Totals & budget ---------- */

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
    // is where the program saves (see js/storage.js)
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
