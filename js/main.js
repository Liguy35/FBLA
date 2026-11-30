/* ==========================================================================
   js/main.js – Event listeners and startup
   --------------------------------------------------------------------------
   Connects every button and box to its function, then starts the program.
   This file loads LAST, because it uses functions from all the other files.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Event listeners ---------- */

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


/* ---------- Start the program ---------- */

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
