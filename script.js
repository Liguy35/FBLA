/* ==========================================================================
   script.js – Delany's Digital Ordering System
   --------------------------------------------------------------------------
   All of the program's logic lives here. The menu itself is stored in
   menu-data.js, which loads first.

   Sections of this file:
     1. Settings & program state
     2. Helper functions (small reusable tools)
     3. Item availability (sold out, schedule rules)
     4. Page navigation
     5. Menu page (Lunch / Dinner, sections, item cards)
     6. Event listeners (connect buttons to functions)
     7. Start the program
   ========================================================================== */


/* ---------- 1. Settings & program state ---------- */

// An item with this many or fewer left shows an "Only X left" label
const LOW_STOCK_LIMIT = 5;

// Day names, in the same order JavaScript numbers them (Sunday = 0)
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Which page and which menu (lunch or dinner) the customer is looking at
let currentPage = "home";
let currentMeal = "lunch";


/* ---------- 2. Helper functions ---------- */

// Turns a number into a price, e.g. 3.5 -> "$3.50"
function formatMoney(amount) {
    return "$" + amount.toFixed(2);
}

// Turns a 24-hour number into a clock time, e.g. 16 -> "4:00 PM"
function formatHour(hour) {
    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 === 0 ? 12 : hour % 12;
    return hour12 + ":00 " + period;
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

// True if the item is served at this meal (lunch or dinner)
function isServedAt(item, meal) {
    return item.price[meal] !== undefined;
}

// True if the item has any choices or add-ons for the customer to pick
function hasOptions(item) {
    return Boolean(item.choices || item.addOns);
}


/* ---------- 3. Item availability ---------- */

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


/* ---------- 4. Page navigation ---------- */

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


/* ---------- 5. Menu page ---------- */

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


/* ---------- 6. Event listeners ---------- */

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
});


/* ---------- 7. Start the program ---------- */
switchMeal(currentMeal);
