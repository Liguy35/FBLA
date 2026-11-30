/* ==========================================================================
   js/helpers.js – Helper functions
   --------------------------------------------------------------------------
   Small tools used everywhere: formatting money and times, making text safe
   for HTML, finding items, showing error messages, and pop-up messages.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Helper functions ---------- */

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


/* ---------- Pop-up messages ---------- */

// Shows a short message at the bottom of the screen for a few seconds
function showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), type === "error" ? 6000 : 3000);
}
