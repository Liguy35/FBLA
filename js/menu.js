/* ==========================================================================
   js/menu.js – Menu page and item availability
   --------------------------------------------------------------------------
   Decides whether an item can be ordered right now (sold out, Sunday Roast
   hours, stock left) and draws the Menu page: Lunch/Dinner, sections, item cards.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Item availability ---------- */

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


/* ---------- Menu page ---------- */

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
