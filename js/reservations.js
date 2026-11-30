/* ==========================================================================
   js/reservations.js – Reservations page
   --------------------------------------------------------------------------
   Booking a table: party size, date, open times, table assignment, and cancelling.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Reservations page ----------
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
