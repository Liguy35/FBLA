/* ==========================================================================
   js/report.js – Order summary report
   --------------------------------------------------------------------------
   The Order Summary page: the receipt, filters, sorting, spending chart, staff
   view of all orders, printing, and cancelling an order.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Order summary report ---------- */

// Fills the "Report for" and "Show" drop-down lists.
// selectedOrder picks which report to show ("1001", "all", ...)
function populateReportControls(selectedOrder) {
    const orderSelect = document.getElementById("report-order");
    const previous = selectedOrder || orderSelect.value;

    // Newest order first, then the staff view of all orders
    let html = "";
    for (let i = orders.length - 1; i >= 0; i--) {
        const order = orders[i];
        const cancelledNote = order.status === "cancelled" ? " (cancelled)" : "";
        html += `<option value="${order.number}">Order #${order.number} – ${escapeHtml(order.name)}${cancelledNote}</option>`;
    }
    if (orders.length > 1) {
        html += `<option value="all">All orders today (staff view)</option>`;
    }
    orderSelect.innerHTML = html;
    if ([...orderSelect.options].some(option => option.value === previous)) {
        orderSelect.value = previous;
    }

    populateFilterOptions();
}

// Fills the "Show" list with only the sections in the chosen report
function populateFilterOptions() {
    const filterSelect = document.getElementById("report-filter");
    const previous = filterSelect.value;
    const lines = getReportLines(document.getElementById("report-order").value);

    let html = `<option value="all">All sections</option>`;
    for (const section of MENU_SECTIONS) {
        if (lines.some(line => findItemById(line.itemId).section === section.id)) {
            html += `<option value="${section.id}">${escapeHtml(getSectionLabel(section))}</option>`;
        }
    }
    filterSelect.innerHTML = html;
    if ([...filterSelect.options].some(option => option.value === previous)) {
        filterSelect.value = previous;
    }
}

// A section's name for the report. Shows both names if they differ,
// e.g. "LWR Classics / Main Street Classics"
function getSectionLabel(section) {
    const names = [section.lunch, section.dinner].filter(Boolean);
    return [...new Set(names)].join(" / ");
}

// The orders included in a report: one order, or all of them.
// Cancelled orders are left out of the staff view's sales numbers.
function getReportOrders(selection) {
    if (selection === "all") {
        return orders.filter(order => order.status !== "cancelled");
    }
    return orders.filter(order => String(order.number) === selection);
}

// The lines in a report. For "all orders", the same item with the
// same options is combined into one line, so it's easy to see what sold.
function getReportLines(selection) {
    const combined = [];
    for (const order of getReportOrders(selection)) {
        for (const line of order.lines) {
            const match = combined.find(existing =>
                existing.itemId === line.itemId &&
                existing.unitPrice === line.unitPrice &&
                describeOptions(existing) === describeOptions(line)
            );
            if (match) {
                match.quantity += line.quantity;
            } else {
                combined.push({ ...line });
            }
        }
    }
    return combined;
}

// Sorts report lines the way the customer picked
function sortReportLines(lines, sortBy) {
    const menuPosition = line => MENU_ITEMS.findIndex(item => item.id === line.itemId);
    const lineTotal = line => line.unitPrice * line.quantity;

    const sorted = [...lines];
    if (sortBy === "price-high") {
        sorted.sort((a, b) => lineTotal(b) - lineTotal(a));
    } else if (sortBy === "price-low") {
        sorted.sort((a, b) => lineTotal(a) - lineTotal(b));
    } else if (sortBy === "quantity") {
        sorted.sort((a, b) => b.quantity - a.quantity);
    } else if (sortBy === "name") {
        sorted.sort((a, b) => a.name.replace(/"/g, "").localeCompare(b.name.replace(/"/g, "")));
    } else {
        sorted.sort((a, b) => menuPosition(a) - menuPosition(b));
    }
    return sorted;
}

// Adds up money spent in each menu section, for the breakdown chart
function getSectionBreakdown(lines) {
    const breakdown = [];
    for (const section of MENU_SECTIONS) {
        let amount = 0;
        for (const line of lines) {
            if (findItemById(line.itemId).section === section.id) {
                amount += line.unitPrice * line.quantity;
            }
        }
        if (amount > 0) {
            breakdown.push({ name: getSectionLabel(section), amount: roundMoney(amount) });
        }
    }
    return breakdown;
}

// Builds one small "stat" box for the top of the report
function buildStat(label, value) {
    return `<div class="stat"><span class="stat-label">${label}</span>
            <span class="stat-value">${value}</span></div>`;
}

// Draws the whole Order Summary page
function renderReport() {
    const reportElement = document.getElementById("report");
    const controls = document.getElementById("report-controls");

    if (orders.length === 0) {
        controls.hidden = true;
        reportElement.innerHTML = `
            <div class="panel empty-cart">
                <p>No orders yet. Your order summary will appear here after you place an order.</p>
                <button class="btn btn-primary" data-page="menu">Start an Order</button>
            </div>`;
        return;
    }
    controls.hidden = false;

    // Read the customer's report settings
    const selection = document.getElementById("report-order").value;
    const filter = document.getElementById("report-filter").value;
    const sortBy = document.getElementById("report-sort").value;
    const isAllOrders = selection === "all";
    const reportOrders = getReportOrders(selection);

    if (reportOrders.length === 0) {
        reportElement.innerHTML = `<div class="panel empty-cart"><p>Every order today has been cancelled, so there are no sales to show.</p></div>`;
        return;
    }

    // Every line in the report, then only the ones that match the filter
    const allLines = getReportLines(selection);
    const shownLines = sortReportLines(
        allLines.filter(line => filter === "all" || findItemById(line.itemId).section === filter),
        sortBy
    );

    // Totals for the whole report (all orders added together if "all")
    const totals = { subtotal: 0, tax: 0, total: 0 };
    for (const order of reportOrders) {
        totals.subtotal += order.totals.subtotal;
        totals.tax += order.totals.tax;
        totals.total += order.totals.total;
    }
    totals.subtotal = roundMoney(totals.subtotal);
    totals.tax = roundMoney(totals.tax);
    totals.total = roundMoney(totals.total);

    let html = "";

    // Thank-you message right after an order is placed
    const order = reportOrders[0];
    const isCancelled = !isAllOrders && order.status === "cancelled";
    if (!isAllOrders && !isCancelled && order.number === justPlacedOrderNumber) {
        html += `
            <div class="confirmation">
                <h2>Thank you, ${escapeHtml(order.name)}!</h2>
                <p>Order #${order.number} is confirmed. Pick it up today at ${formatClock(order.pickupMinutes)}
                   at Delany's, 8110 Lakewood Main St.</p>
            </div>`;
    }

    // Report heading
    html += `<div class="panel receipt"><div class="receipt-head"><span class="brand-name small">Delany's</span>`;
    if (isAllOrders) {
        const cancelledCount = orders.length - reportOrders.length;
        const cancelledText = cancelledCount > 0 ? ` · ${cancelledCount} cancelled (not counted)` : "";
        const orderWord = reportOrders.length === 1 ? "order" : "orders";
        html += `<h2>All Orders Today</h2><p>${reportOrders.length} ${orderWord} · Staff view${cancelledText}</p>`;
    } else {
        const statusBadge = isCancelled ? ` <span class="badge badge-out">Cancelled</span>` : "";
        html += `<h2>Order #${order.number}${statusBadge}</h2>
                 <p>Name: ${escapeHtml(order.name)} · ${capitalize(order.meal)} ·
                    Pickup ${formatClock(order.pickupMinutes)} · Placed ${formatClock(minutesOfDay(order.placedAt))}</p>`;
    }
    html += `</div>`;

    // Quick numbers
    let itemCount = 0;
    for (const line of allLines) {
        itemCount += line.quantity;
    }
    const topLine = sortReportLines(allLines, "quantity")[0];

    html += `<div class="report-stats">`;
    html += buildStat("Items", itemCount);
    html += buildStat("Total", formatMoney(totals.total));
    if (isAllOrders) {
        html += buildStat("Average order", formatMoney(roundMoney(totals.total / reportOrders.length)));
        html += buildStat("Top seller", `${escapeHtml(topLine.name)} (${topLine.quantity})`);
    } else if (order.budget !== null) {
        html += buildStat("Budget left", formatMoney(roundMoney(order.budget - order.totals.total)));
    }
    html += `</div>`;

    // Item table
    html += `
        <table class="receipt-table">
            <thead>
                <tr><th>Item</th><th>Section</th><th class="num">Qty</th><th class="num">Each</th><th class="num">Price</th></tr>
            </thead>
            <tbody>`;
    let shownSubtotal = 0;
    for (const line of shownLines) {
        const lineTotal = roundMoney(line.unitPrice * line.quantity);
        const options = describeOptions(line);
        const section = MENU_SECTIONS.find(s => s.id === findItemById(line.itemId).section);
        shownSubtotal += lineTotal;
        html += `
                <tr>
                    <td>${escapeHtml(line.name)}${options ? ` <small>(${escapeHtml(options)})</small>` : ""}</td>
                    <td><small>${escapeHtml(section[line.meal])}</small></td>
                    <td class="num">${line.quantity}</td>
                    <td class="num">${formatMoney(line.unitPrice)}</td>
                    <td class="num">${formatMoney(lineTotal)}</td>
                </tr>`;
    }
    html += `</tbody><tfoot>`;
    if (filter !== "all") {
        html += `<tr><td colspan="4">Shown items</td><td class="num">${formatMoney(roundMoney(shownSubtotal))}</td></tr>`;
    }
    html += `
                <tr><td colspan="4">Subtotal</td><td class="num">${formatMoney(totals.subtotal)}</td></tr>
                <tr><td colspan="4">Sales tax (7%)</td><td class="num">${formatMoney(totals.tax)}</td></tr>
                <tr class="grand-total"><td colspan="4">Total</td><td class="num">${formatMoney(totals.total)}</td></tr>
            </tfoot>
        </table>`;

    // Note explaining the filter
    if (filter !== "all") {
        const percent = Math.round((shownSubtotal / totals.subtotal) * 100);
        html += `<p class="filter-note">Showing ${shownLines.length} of ${allLines.length} lines ·
                 ${formatMoney(roundMoney(shownSubtotal))} is ${percent}% of the subtotal.</p>`;
    }

    // Spending by section
    html += `<h2>Spending by Section</h2>`;
    for (const part of getSectionBreakdown(allLines)) {
        const percent = (part.amount / totals.subtotal) * 100;
        html += `
            <div class="breakdown-row">
                <span>${escapeHtml(part.name)}</span>
                <div class="breakdown-bar"><div class="breakdown-fill" style="width: ${percent}%"></div></div>
                <span class="breakdown-amount">${formatMoney(part.amount)}</span>
            </div>`;
    }

    // Raw/undercooked advisory if any ordered item needs it
    if (allLines.some(line => findItemById(line.itemId).advisory)) {
        html += `<p class="advisory">* Consuming raw or undercooked meats, poultry, seafood, shellfish, or eggs may increase your risk of foodborne illness.</p>`;
    }
    html += `</div>`;

    // Buttons under a single order: start a new one, or cancel this one
    if (!isAllOrders) {
        html += `<div class="report-buttons">`;
        html += `<button class="btn btn-primary" data-page="menu">Start a New Order</button>`;
        if (!isCancelled && cancelConfirmOrder === order.number) {
            html += `<p class="cancel-question">Cancel order #${order.number}? This can't be undone.</p>
                     <button class="btn btn-danger" data-confirm-cancel="${order.number}">Yes, Cancel Order</button>
                     <button class="btn btn-secondary" data-keep-order>Keep Order</button>`;
        } else if (!isCancelled) {
            html += `<button class="btn btn-secondary" data-cancel-order="${order.number}">Cancel This Order</button>`;
        }
        html += `</div>`;
    }

    reportElement.innerHTML = html;
}

// Cancels a placed order and puts its items back in stock
function cancelOrder(orderNumber) {
    const order = orders.find(o => o.number === orderNumber);
    if (!order || order.status === "cancelled") {
        return;
    }
    order.status = "cancelled";
    for (const line of order.lines) {
        findItemById(line.itemId).stock += line.quantity;
    }

    cancelConfirmOrder = null;
    if (justPlacedOrderNumber === orderNumber) {
        justPlacedOrderNumber = null;
    }
    renderMenu();
    saveState();
    populateReportControls(String(orderNumber));
    renderReport();
    showToast(`Order #${orderNumber} was cancelled. Its items are back in stock.`);
}
