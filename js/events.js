/* ==========================================================================
   js/events.js – Events & Music page
   --------------------------------------------------------------------------
   Draws Delany's events and the live music lineup, marking what's on today.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Events & Music page ---------- */

// Turns "2026-12-20" into a Date at midnight, local time
function parseLocalDate(text) {
    const [year, month, day] = text.split("-").map(Number);
    return new Date(year, month - 1, day);
}

// Midnight today, so dates can be compared by day
function getToday(now = new Date()) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

// Works out where an event stands compared to today.
// Returns { status, daysAway } where status is "today", "upcoming", "past", or "ongoing"
function getEventStatus(event, now = new Date()) {
    const today = getToday(now);
    const msPerDay = 24 * 60 * 60 * 1000;

    if (event.type === "special") {
        const daysAway = Math.round((parseLocalDate(event.date) - today) / msPerDay);
        if (daysAway < 0) {
            return { status: "past", daysAway: daysAway };
        }
        return { status: daysAway === 0 ? "today" : "upcoming", daysAway: daysAway };
    }

    if (event.type === "weekly") {
        // Days until the next time it's on (0 = today)
        const daysAway = (DAY_NAMES.indexOf(event.day) - today.getDay() + 7) % 7;
        return { status: daysAway === 0 ? "today" : "upcoming", daysAway: daysAway };
    }

    return { status: "ongoing", daysAway: Infinity };
}

// Describes when an event happens, e.g. "Sunday, December 20 · 12:00 PM – 2:00 PM"
function describeEventTime(event) {
    let when = "";
    if (event.type === "special") {
        when = parseLocalDate(event.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    } else if (event.type === "weekly") {
        when = "Every " + event.day;
    }
    if (event.time) {
        const end = event.endTime
            ? (event.endTime.startsWith("until") ? " " + event.endTime : " – " + event.endTime)
            : "";
        when += " · " + event.time + end;
    }
    return when;
}

// The label in the corner of an event card
function buildEventBadge(status) {
    if (status.status === "today") {
        return `<span class="badge badge-today">Today</span>`;
    }
    if (status.status === "upcoming") {
        const text = status.daysAway === 1 ? "Tomorrow" : `In ${status.daysAway} days`;
        return `<span class="badge">${text}</span>`;
    }
    return `<span class="badge">Ongoing</span>`;
}

// The events to show, in order: today's first, then by how soon they are,
// then ongoing ones. Past one-time events are left out.
function getUpcomingEvents(now = new Date()) {
    return EVENTS
        .map(event => ({ event: event, status: getEventStatus(event, now) }))
        .filter(entry => entry.status.status !== "past")
        .sort((a, b) => a.status.daysAway - b.status.daysAway);
}

// Draws the Events & Music page
function renderEvents() {
    let html = "";
    for (const entry of getUpcomingEvents()) {
        const event = entry.event;
        const when = describeEventTime(event);
        const price = event.price ? `<p class="event-price">${escapeHtml(event.price)}</p>` : "";

        // The Sunday Roast can be ordered here, so it gets a menu button
        const menuButton = event.menuSection
            ? `<button type="button" class="btn btn-primary btn-small" data-help-section="${event.menuSection}"
                       data-help-meal="dinner">See on menu</button>`
            : "";

        html += `
            <article class="event-card ${entry.status.status === "today" ? "is-today" : ""}">
                <div class="item-top">
                    <h2 class="event-name">${escapeHtml(event.name)}</h2>
                    ${buildEventBadge(entry.status)}
                </div>
                ${when ? `<p class="event-when">${escapeHtml(when)}</p>` : ""}
                ${price}
                <p class="item-desc">${escapeHtml(event.description)}</p>
                <div class="event-bottom">
                    <a class="event-link" href="${event.link}" target="_blank" rel="noopener">${escapeHtml(event.link.replace("https://", ""))}</a>
                    ${menuButton}
                </div>
            </article>`;
    }
    document.getElementById("events-list").innerHTML = html;
    renderMusicLineup();   // the lineup refreshes whenever the event cards do
}

// Draws the Live Music Lineup below the event cards: every show that hasn't
// happened yet, in date order, with who is playing and when
function renderMusicLineup() {
    const today = getToday();
    const shows = MUSIC_LINEUP
        .filter(show => parseLocalDate(show.date) >= today)
        .sort((a, b) => a.date.localeCompare(b.date));

    if (shows.length === 0) {
        document.getElementById("music-list").innerHTML =
            `<p class="hint">No shows are posted right now. Check delanyspublichouse.com/music for the latest lineup.</p>`;
        return;
    }

    let html = "";
    for (const show of shows) {
        const isToday = parseLocalDate(show.date).getTime() === today.getTime();
        const times = show.endTime ? `${show.time} – ${show.endTime}` : show.time;
        html += `
            <div class="music-row ${isToday ? "is-today" : ""}">
                <div class="music-date">
                    ${escapeHtml(formatLongDate(show.date))}
                    ${isToday ? `<span class="badge badge-today">Today</span>` : ""}
                </div>
                <div class="music-artist">${escapeHtml(show.artist)}</div>
                <div class="music-time">${escapeHtml(times)}</div>
            </div>`;
    }
    document.getElementById("music-list").innerHTML = html;
}
