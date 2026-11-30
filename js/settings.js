/* ==========================================================================
   js/settings.js – Settings & program state
   --------------------------------------------------------------------------
   All the rules in one place (tax rate, stock limits, kitchen hours, reservation
   rules) and the variables that hold what the program knows right now (the cart,
   the budget, orders, reservations). Change a rule here and the whole site follows.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Settings & program state ---------- */

// Sales tax: 6% Florida state tax + 1% Manatee County surtax
// (Source: Florida Department of Revenue, Form DR-15DSS, 2026)
const TAX_RATE = 0.07;

// An item with this many or fewer left shows an "Only X left" label
const LOW_STOCK_LIMIT = 5;

// Most of any one item a customer can order online
const MAX_PER_ITEM = 20;

// Highest budget a customer can enter
const MAX_BUDGET = 10000;

// Longest name allowed on an order
const NAME_MAX_LENGTH = 40;

// Kitchen hours, from delanyspublichouse.com: open 11 AM, kitchen serves until 11 PM
const KITCHEN_OPEN_HOUR = 11;
const KITCHEN_CLOSE_HOUR = 23;

// Minutes the kitchen needs to prepare an order (our estimate)
const PREP_MINUTES = 20;

// Pickup times are offered every 15 minutes
const PICKUP_STEP_MINUTES = 15;

// Order numbers start here and count up
const FIRST_ORDER_NUMBER = 1001;

// ----- Reservation settings (our own rules; Delany's real bookings go through Resy) -----

// Tables in the dining room. SAMPLE layout for the demo, not Delany's real floor plan.
const TABLES = [
    { id: "T1", seats: 2 }, { id: "T2", seats: 2 }, { id: "T3", seats: 2 }, { id: "T4", seats: 2 },
    { id: "T5", seats: 4 }, { id: "T6", seats: 4 }, { id: "T7", seats: 4 },
    { id: "T8", seats: 4 }, { id: "T9", seats: 4 }, { id: "T10", seats: 4 },
    { id: "T11", seats: 6 }, { id: "T12", seats: 6 },
    { id: "T13", seats: 8 }
];
const RESERVE_FIRST_SLOT = 11 * 60;     // 11:00 AM, when Delany's opens
const RESERVE_LAST_SLOT = 22 * 60;      // 10:00 PM, an hour before the kitchen closes
const SLOT_MINUTES = 30;                // times are offered every 30 minutes
const TABLE_HOLD_MINUTES = 90;          // each reservation holds its table this long
const MAX_ONLINE_PARTY = 8;             // the biggest table seats 8
const RESERVE_DAYS_AHEAD = 30;          // how far ahead people can book
const RESERVE_LEAD_MINUTES = 30;        // same-day bookings must be at least this far away
const FIRST_RESERVATION_NUMBER = 101;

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

// True when "Only show items that fit my budget" is checked on the Menu page
let showOnlyAffordable = false;

// Every order placed today. Each order is an object like:
//   { number: 1001, name: "Ozan", meal: "lunch", pickupMinutes: 750, status: "placed",
//     placedAt: (date and time), lines: [...cart lines], totals: {...}, budget: 75 }
let orders = [];
let nextOrderNumber = FIRST_ORDER_NUMBER;

// Number of the order that was just placed (shows the thank-you message)
let justPlacedOrderNumber = null;

// Number of the order waiting for "Are you sure?" before it is cancelled
let cancelConfirmOrder = null;

// Every reservation. Each one is an object like:
//   { number: 101, name: "Ozan", phone: "", partySize: 4, date: "2026-12-20",
//     minutes: 1110, tableId: "T5", notes: "", status: "booked" }
let reservations = [];
let nextReservationNumber = FIRST_RESERVATION_NUMBER;

// The time the customer picked on the Reservations page (minutes after midnight)
let selectedSlot = null;

// Reservation waiting for "Are you sure?" before it is cancelled
let cancelConfirmReservation = null;

// The reservation that was just made (shows the confirmation message)
let justMadeReservation = null;

// The menu item currently open in the options window
let dialogItem = null;

// Timer used to hide pop-up messages
let toastTimer = null;
