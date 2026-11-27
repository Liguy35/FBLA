/* ==========================================================================
   script.js – Delany's Digital Ordering System
   --------------------------------------------------------------------------
   All of the program's logic lives here. The menu itself is stored in
   menu-data.js, which loads first.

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
     10. Pop-up messages
     11. Event listeners (connect buttons to functions)
     12. Start the program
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

// Checks the budget typed by the customer. A blank budget is allowed.
function validateBudget(text) {
    const trimmed = text.trim().replace(/^\$/, "");   // allow "$50" as well as "50"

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

    // Highlight the matching button in the top navigation bar
    const navLinks = document.querySelectorAll(".nav-link");
    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageName);
    });

    currentPage = pageName;
    window.scrollTo(0, 0);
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
}

// Builds the HTML for one item card
function buildItemCard(item) {
    const price = item.price[currentMeal];
    const unavailableReason = getUnavailableReason(item);

    // Pick the label shown in the bottom-left corner of the card
    let badge = "<span></span>";
    if (unavailableReason) {
        badge = `<span class="badge badge-out">${escapeHtml(unavailableReason)}</span>`;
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
        <article class="item-card ${unavailableReason ? "sold-out" : ""}">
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

        // Get the items in this section that are served at this meal
        const sectionItems = MENU_ITEMS.filter(item =>
            item.section === section.id && isServedAt(item, currentMeal)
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
}

// Runs when "Add to Cart" is pressed inside the options window
function confirmAddToCart() {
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

    const quantityError = validateQuantity(String(newQuantityText), limit.remaining, limit.message);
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
}

// Updates the number on the Cart button in the header
function updateCartCount() {
    let count = 0;
    for (const line of cart) {
        count += line.quantity;
    }
    document.getElementById("cart-count").textContent = count;
}


/* ---------- 9. Totals & budget ---------- */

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
    const totals = calculateTotals();
    document.getElementById("subtotal").textContent = formatMoney(totals.subtotal);
    document.getElementById("tax").textContent = formatMoney(totals.tax);
    document.getElementById("total").textContent = formatMoney(totals.total);

    const bar = document.getElementById("budget-bar");
    const fill = document.getElementById("budget-fill");
    const status = document.getElementById("budget-status");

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

// Runs every time the customer types in the budget box
function updateBudget() {
    const input = document.getElementById("budget-input");
    const errorElement = document.getElementById("budget-error");
    const error = validateBudget(input.value);

    setError(errorElement, input, error);
    if (error) {
        return;   // keep the last good budget until the input is fixed
    }

    const cleaned = input.value.trim().replace(/^\$/, "");
    budget = cleaned === "" ? null : Number(cleaned);
    updateTotals();
}

// Shows a warning pop-up if the cart total is now over the budget
function warnIfOverBudget() {
    const totals = calculateTotals();
    if (budget !== null && totals.total > budget) {
        const over = roundMoney(totals.total - budget);
        showToast(`Heads up: your order is now ${formatMoney(over)} over your ${formatMoney(budget)} budget.`, "error");
    }
}


/* ---------- 10. Pop-up messages ---------- */

// Shows a short message at the bottom of the screen for a few seconds
function showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), type === "error" ? 6000 : 3000);
}


/* ---------- 11. Event listeners ---------- */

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

// Budget box
document.getElementById("budget-input").addEventListener("input", updateBudget);


/* ---------- 12. Start the program ---------- */
switchMeal(currentMeal);
renderCart();
