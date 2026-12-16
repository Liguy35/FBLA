# Delany's Online Ordering System

FBLA Introduction to Programming, 2026-2027
Topic: Local Business Digital Ordering System

This is an online ordering website for Delany's Public House, an Irish pub and restaurant at 8110 Lakewood Main St in Lakewood Ranch, Florida. Delany's website lets people book a table, but there is no way to order food online. We built a pickup ordering system that lets customers browse the real menu, build an order, stay within a budget, and get a receipt. Customers can also reserve a table and see Delany's events and live music, and staff get a simple sales report for the day.

The site is written in plain HTML, CSS, and JavaScript. It doesn't use any libraries or need an internet connection, so it works the same at a conference with bad Wi-Fi.

This is a student project. It is not connected to or endorsed by Delany's Public House.


## Contents

1. [Screenshots](#screenshots)
2. [How It Fits the Topic](#how-it-fits-the-topic)
3. [How to Use the Program](#how-to-use-the-program)
4. [Features](#features)
5. [How the Q&A Helper Works](#how-the-qa-helper-works)
6. [Files](#files)
7. [Testing](#testing): [input tests](#input-tests), [feature tests](#feature-tests), [bugs we found and fixed](#bugs-we-found-and-fixed), [known limitations](#known-limitations)
8. [Templates and Libraries](#templates-and-libraries)
9. [Credits and Sources](#credits-and-sources)


## Screenshots

| Home | Menu (with a $60 budget) |
|---|---|
| ![Home page with the storefront photo and How to Order steps](images/screenshots/home.jpg) | ![Menu page with the budget strip, section buttons, and item cards](images/screenshots/menu.jpg) |
| **Cart** | **Order Summary** |
| ![Cart with two items, the budget bar, totals with tax, and the pickup time list](images/screenshots/cart.jpg) | ![Order Summary with the thank-you message, stats, and receipt](images/screenshots/order-summary.jpg) |
| **Help (Q&A helper)** | **Reservations** |
| ![Help page answering "How much for 3 fish and chips?" with price, tax, and budget](images/screenshots/help.jpg) | ![Reservations page with party size, date, and time buttons](images/screenshots/reservations.jpg) |


## How It Fits the Topic

The topic asks for a digital ordering system for a local business that lets customers browse, place and manage orders, calculate totals, and review their order, while handling unavailable items, inventory limits, invalid entries, and budgets.

| The topic asks for | Where it is in our program |
|---|---|
| Browse products | Menu page with Lunch and Dinner menus, section buttons, and the Help search |
| Place orders | Options window, Cart, and Place Order |
| Manage orders | Change quantities or remove items in the Cart, cancel a placed order on the Order Summary page, and book or cancel table reservations |
| Calculate totals | Subtotal, 7% sales tax, and total in the Cart and on the receipt |
| Review order information | Order Summary receipt with filters, sorting, a chart, and printing |
| Unavailable items | Sold-out labels, and the Sunday Roast is locked outside Sundays after 4 PM |
| Inventory limits | Stock counts that go down with each order and back up when an order is cancelled |
| Invalid entries | Checks on every input, listed in the Testing section |
| Budget constraints | "Over budget" labels on menu items, an "Only show items that fit" filter, a budget bar, warnings, and orders over budget are blocked |

**How it helps customers:** they can see the whole menu and prices any time, know what's sold out before ordering, stay within a budget, and pick a pickup time.

**How it helps Delany's run better:** orders come in complete, stock updates by itself so the kitchen doesn't sell what it doesn't have, pickup times stay inside kitchen hours, and the staff report shows the day's sales, average order, and top seller. The Home page explains this to customers too, under "Why Order Online?"


## How to Use the Program

1. Unzip the project folder (on Windows, right-click the ZIP and choose **Extract All**; on a Mac, double-click it), then double-click `index.html` to open it in a web browser (Chrome, Edge, Safari, or Firefox). Nothing needs to be installed, and no internet is needed. Keep the `js` and `images` folders next to `index.html`. `HOW-TO-OPEN.txt` has the same steps.
2. On the Home page, press **Start Your Order**.
3. On the Menu page, choose **Lunch** or **Dinner** at the top. Use the section buttons to jump to appetizers, desserts, the kids menu, and so on. If you type a budget, items you can't afford are labeled "Over budget," and you can check **Only show items that fit** to hide them.
4. Press **Add to Cart** on an item. A window opens where you pick any required options (like the protein for the Spice Bag), add-ons, and how many you want. The price updates as you choose.
5. Open the **Cart** to change quantities or remove items. You can type a budget, and a bar shows how much of it you've used.
6. Enter a name. The pickup time starts on **ASAP** (as soon as possible), or you can pick a later time today from the list. Then press **Place Order**.
7. After you place an order, the **Order Summary** page opens and shows your receipt. You can also reach it any time with **View Order Summary** on the Cart page. You can filter it by menu section, sort it, and print it. To cancel the order, press **Cancel This Order** and confirm. After two or more orders, pick "All orders today" to see the staff report.
8. Open **Events & Music** to see what's happening at Delany's, like Survey Says Mondays, the Sunday Roast, and Lunch with Santa. Events happening today are marked **Today**.
9. To book a table, open **Reservations** (or press **Reserve a Table** on the Home page). Choose a party size and date, pick an open time, and enter your name. Taken times are crossed out.
10. Everything is saved as you go, so refreshing the page doesn't lose your cart or orders. To start over (for example before a demo), press **Staff: Reset Demo Data** at the bottom of any page.
11. If you get stuck, open **Help**. You can read the common questions or type your own question, like "how much is the fish and chips?" or "is the Sunday Roast available?"


## Features

**Navigation**
- The top bar has Home, Menu, Events & Music, Help, and a gold Reservations button
- The cart is an icon in the top right corner with the number of items in a gold circle, like most store websites. The number "pops" when it changes, and on phones the icon stays next to the restaurant name.
- Order Summary opens by itself after an order is placed, and the Cart has a **View Order Summary** button; while it's open, the cart icon stays highlighted
- To keep the site simple for customers, we took Order Summary out of the top bar and moved the staff-only reset button to the footer. After our adviser pointed out that most sites put the cart in the top right corner, we changed Cart from a word in the bar to a cart icon there.

**Menu**
- All 46 items from Delany's Lunch, Dinner, dessert, and Kids menus, with real prices
- Some sections and prices change between lunch and dinner, just like the printed menus
- Items show "Only 4 left" when stock is low and "Sold out" when it runs out
- The Sunday Roast dinner can only be ordered on Sundays after 4:00 PM
- We left out the Drinks menu because it is all alcohol

**Ordering**
- Required choices, optional add-ons, and quantities for each item
- Kids meals ask you to confirm the child is 12 or under
- One order can be lunch or dinner, not both, since some prices are different
- Florida sales tax of 7% (6% state plus Manatee County's 1%)
- Optional budget, on the Menu or Cart page, that warns you when you go over and won't let you place an order that's over it
- With a budget set, each menu item shows if it's over budget (counting tax and what's already in the cart), and the menu can show only items that fit
- The options window says whether your choice fits the budget as you change options and quantity
- Pickup time is a list that only shows times you can actually pick: "ASAP" first, then every 15 minutes from about 20 minutes from now until the kitchen closes at 11:00 PM. It updates every minute and leaves out times before 4:00 PM when a Sunday Roast is in the cart. (We changed this from a typed-in time box after testers found it confusing.)
- Placing an order takes those items out of stock

**Order Summary report**
- Receipt with item count, total, and budget left
- Filter by section and sort by menu order, price, quantity, or name
- Chart of spending by menu section
- Staff view for all orders today: total sales, average order, and top seller
- Print button that prints only the receipt
- Cancel an order (with an "Are you sure?" step). Its items go back in stock, and it no longer counts in the staff report.

**Events & Music**
- Delany's events from its website: Lunch with Santa, Survey Says Mondays, the Sunday Roast, live music, football and live sports, the Murder Mystery Dinner, and private events
- Each event shows **Today**, **Tomorrow**, or how many days away it is, worked out from today's date
- One-time events disappear after their date passes
- A **Live Music Lineup** list below the event cards shows who is playing and when (date, artist, and times), in date order. Shows that have already happened disappear, and a show happening today is marked **Today**.
- The Sunday Roast card has a **See on menu** button that opens it on the dinner menu
- The Help box answers event questions like "When is Lunch with Santa?" and "Is there live music?"

**Reservations**
- A "Where You Could Sit" photo strip shows the dining room, booths, bar seating, and covered patio, so customers can see the spaces before booking (added after our adviser asked for more photos)
- Book a table for 1 to 8 people, up to 30 days ahead, at times every 30 minutes from 11:00 AM to 10:00 PM
- Each reservation holds the smallest free table that fits the party for 90 minutes, so times fill up as people book, and taken times are crossed out
- Checks: party size, date not in the past or more than 30 days ahead, same-day times at least 30 minutes away, a time picked, name, optional phone number (10 digits), and special requests up to 200 characters
- Groups of 9 or more are told to call or ask about private events
- Reservations can be cancelled (with an "Are you sure?" step), which frees the table
- The page says clearly that it's a demo and doesn't send bookings to Delany's, which takes real reservations through Resy

**Saving**
- The cart, budget, menu choice, orders, stock, and reservations are saved in the browser's `localStorage` after every change, so a page refresh doesn't lose anything
- Reservations are saved separately, because they're for future days; ones for days that have passed are dropped
- Saved data only lasts for the day it was made; on a new day the site starts fresh, the way a restaurant's daily stock would
- A **Staff: Reset Demo Data** link in the footer (with an "Are you sure?" step), kept off the customer pages, clears everything, including reservations, and puts stock back to the starting amounts
- If a browser blocks storage, the site still works; it just doesn't save

**Look and feel**
- Short animations (0.15 to 0.3 seconds): pages fade in, the options window grows in, buttons press in when clicked, cards lift on hover, the cart number pops, and bars slide to their new size
- All animations turn off for people who set "reduce motion" on their computer

**Help**
- 19 common questions. Some answers use live data, like which items are sold out right now.
- A question box that answers questions typed in your own words, with buttons to act on the answer (explained below)


## How the Q&A Helper Works

The helper doesn't use AI or the internet. It works in a few steps:

1. It cleans up the question by making it lowercase, removing punctuation, and dropping plural "s" endings.
2. It swaps in one main word for words that mean the same thing. For example, "cost," "how much," and "$" all become "price."
3. It looks for menu item names in the question. Small typos are allowed, so "shepards pie" still finds Shepherd's Pie.
4. It passes the question through a list of "answer finders," in order. Each one checks for one kind of question, and the first one that fits answers it:
   - Irish menu words: "What's a rasher?"
   - One event: "When is Lunch with Santa?", "Is there live music?"
   - Sold-out and low-stock lists: "What's running low?"
   - Budget questions: "What can I afford?", "What can I get for $20?"
   - Price searches: "What's under $15?", "cheapest dessert", "most expensive main"
   - Menu sections: "What desserts do you have?"
   - One menu item: price, stock, options, or "How much for 3 fish and chips?" (with tax, stock, and budget checks)
   - General help topics like the budget, tax, and pickup times, picked by keyword scores
5. If nothing fits, it says it isn't sure and suggests questions to try. If more than one item could match (like "chicken"), it asks which one you mean.

Answers use live data, like what's sold out right now, the cart total, and how much budget is left. Many answers have buttons like **Add to Cart** or **See on menu**, so you can act on the answer right away. The helper also remembers the last item you asked about, so you can follow up with "what options does it have?"


## Files

| File | What it does |
|---|---|
| `HOW-TO-OPEN.txt` | Short steps for opening the program, for anyone who downloads the ZIP |
| `index.html` | The structure of all seven pages: Home, Menu, Cart, Order Summary, Reservations, Events & Music, and Help |
| `styles.css` | Colors, fonts, and layout, including phone-sized screens and printing |
| `menu-data.js` | The menu: items, prices, sections, options, and stock counts. It only stores data. |
| `events-data.js` | Delany's events and the live music lineup: names, dates or weekly days, times, descriptions, links, and who is playing when. It only stores data. |
| `images/` | Photos of Delany's: the storefront and dining room (Home), a menu on a table (Menu page), and the dining room, booths, bar seating, and covered patio (Reservations page). `images/screenshots/` has the screenshots used in this README. |

The program logic is split into one file per feature in the `js/` folder. `index.html` loads them in this order, because each file can use what the files before it created:

| File | What it does |
|---|---|
| `js/settings.js` | Every rule in one place (tax rate, stock limits, kitchen hours, reservation rules) and the variables that hold the program's current state |
| `js/helpers.js` | Small tools used everywhere: formatting money and times, making text safe for HTML, error and pop-up messages |
| `js/validation.js` | Checks for everything a customer types: quantities, budgets, names, and pickup times |
| `js/navigation.js` | Shows one page at a time and highlights the top bar |
| `js/menu.js` | Whether each item can be ordered right now, and drawing the Menu page |
| `js/cart.js` | The options window, the cart, totals, sales tax, and the budget |
| `js/storage.js` | Saving to and loading from `localStorage`, and Reset Demo Data |
| `js/checkout.js` | The pickup time list and placing an order |
| `js/report.js` | The Order Summary report: filters, sorting, chart, staff view, printing, and cancelling |
| `js/help.js` | Common questions and the Q&A helper |
| `js/events.js` | The Events & Music page and the live music lineup |
| `js/reservations.js` | Booking and cancelling table reservations |
| `js/main.js` | Connects every button to its function and starts the program (loads last) |

The colors come from Delany's printed menus and website: pub green (`#1e4424`), deep teal (`#12403a`), brass gold (`#7a5c28`), dark timber (`#171511`), and cream (`#f5f1e8`). All text colors meet WCAG AA contrast guidelines.


## Testing

We tested every page in Google Chrome at laptop size and phone size, with no errors in the browser console.

### Input tests

| Where | What we typed | What happened | Passed |
|---|---|---|---|
| Item quantity | blank | "Please enter a quantity." | Yes |
| Item quantity | `abc`, `1.5`, `-2`, `2e1` | "Quantity must be a whole number, like 1, 2, or 3." | Yes |
| Item quantity | `0` | "Quantity must be at least 1." | Yes |
| Item quantity | `99` | "Online orders are limited to 20 of one item." | Yes |
| Item quantity | 5 Lahinch Platters with 4 in stock | "Sorry, only 4 Lahinch Links Platter left today." | Yes |
| Required choice | Spice Bag with no protein picked | "Please choose a protein." | Yes |
| Kids meal | Age box not checked | "Kids meals are for ages 12 and under. Please confirm to continue." | Yes |
| Cart quantity | `0` | "Quantity must be at least 1. To take an item out, press Remove." | Yes |
| Cart quantity | `abc` | Error shown and the old number put back | Yes |
| Lunch and dinner | Dinner item added to a lunch cart | "An order can be lunch or dinner, not both." | Yes |
| Budget | `abc`, `12.345`, `5e2` | "Enter the budget as a dollar amount, like 50 or 50.00." | Yes |
| Budget | `0` | "Your budget must be more than $0." | Yes |
| Budget | `10000.01` | "Please enter a budget under $10,000.00." | Yes |
| Budget | `$100`, `$ 50`, `1,000.50`, `.50` | Accepted | Yes |
| Budget | Order total over the budget | Red bar, warning, and the order is blocked | Yes |
| Budget | Order total exactly equal to the budget | Allowed, shows "$0.00 left" | Yes |
| Name | blank or only spaces | "Please enter a name for the order." | Yes |
| Name | `A` | "Please enter at least 2 letters." | Yes |
| Name | `Ozan123`, `<script>`, `--` | "Names can only use letters, spaces, apostrophes ('), periods, and hyphens (-)." | Yes |
| Name | `José`, `O'Brien`, `Mary-Jane`, `Dr. Smith` | Accepted | Yes |
| Name | More than 40 characters | "Please keep the name to 40 characters or fewer." | Yes |
| Pickup list | At 3:45 PM | "ASAP, ready about 4:05 PM", then 4:15 PM, 4:30 PM, ... 11:00 PM | Yes |
| Pickup list | At 8:30 AM (before opening) | Starts at 11:00 AM | Yes |
| Pickup list | At 10:45 PM | "Closed for online orders today," and Place Order says the kitchen is closed | Yes |
| Pickup list | Picked 4:15 PM, then waited 25 minutes | Went back to ASAP, because 4:15 PM was no longer possible | Yes |
| Pickup list | Sunday Roast in the cart | No times before 4:00 PM | Yes |
| Pickup time | Checked again when the order is placed | Times outside kitchen hours or less than 20 minutes away are still rejected | Yes |
| Place order | Empty cart | "Your cart is empty. Add something from the menu first." | Yes |
| Help question | blank, or only `???` | "Type a question first." or "Please use words in your question." | Yes |
| Help question | Text with HTML tags | Shown as plain text, never run as code | Yes |

### Feature tests

| Test | Result | Passed |
|---|---|---|
| Sunday Roast on Saturday, Sunday at 3 PM, and Sunday at 5 PM | Unavailable, unavailable, then available | Yes |
| Sunday Roast price after Delany's website changed it to $38 | $38.00 on the menu, $38 on the Events card, and $38.00 in the Help answer | Yes |
| Ordering Lahinch Platters until they run out | Label went from "Only 4 left" to "Only 1 left" to "Sold out" | Yes |
| Spice Bag with Bangers x3, Caesar with chicken, Lahinch x4, kids meal | $206.00 + $14.42 tax = $220.42 | Yes |
| Three soft serves at $3.50 | $10.50 + $0.74 tax = $11.24 | Yes |
| Report filter, all 5 sort options, and printing | Rows and totals updated correctly | Yes |
| Staff view after 2 orders | 10 items, $246.10 total, $123.05 average, top seller shown | Yes |
| Q&A: "fish and chips cost?" and "$ for fish & chips" | "Fish & Chips is $22.00." | Yes |
| Q&A: "shepards pie price" (misspelled) | "Shepherd's Pie is $24.00." | Yes |
| Q&A: "price of chicken" | Asked which of the 4 chicken dishes | Yes |
| Q&A: "do you sell pizza" | Said it wasn't sure and suggested questions | Yes |
| Q&A: "What's under $15?" and "cheapest appetizer" | Listed items by price from the current menu | Yes |
| Q&A: "How much for 3 fish and chips?" with a $60 budget | $66.00, or $70.62 with tax, $10.62 over budget | Yes |
| Q&A: "price of 6 lahinch platters" | Gave the price and warned only 4 are left | Yes |
| Q&A: "how much is the spice bag", then "what options does it have?" | Remembered the Spice Bag and listed its proteins | Yes |
| Q&A: "What's a rasher?" and "what is fish and chips" | Defined the word, but described the dish for the second one | Yes |
| Q&A: Add to Cart button on a dinner item while viewing lunch | Switched to dinner and opened the item | Yes |
| Enter key adds to cart, Escape closes the options window | Worked | Yes |
| Phone-sized screen | Every page fit without scrolling sideways | Yes |
| Cancel an order, press Keep Order, then cancel and confirm | Asked first, then marked the order Cancelled | Yes |
| Order all 4 Lahinch Platters, then cancel that order | Went from "Sold out" back to "Only 4 left" | Yes |
| Staff view with one cancelled order | Left the cancelled order out of sales and said "1 cancelled (not counted)" | Yes |
| Spelling check of every word on the site | No spelling errors | Yes |
| Animations with normal settings, then with "reduce motion" turned on | Animations play, then all of them are off | Yes |
| After splitting the code into 13 files in `js/` | Every function accounted for, and every test above passed again | Yes |
| Reservations photo strip at laptop and phone widths | All 4 photos load; 4 in a row on a laptop, 2 per row on a phone | Yes |
| Cart icon at laptop, tablet, and phone widths | Stays in the top right corner, shows the item count, and opens the Cart | Yes |
| Refresh with 2 orders (1 cancelled), a dinner cart, an $80 budget, and lowered stock | Everything came back exactly the same, with a "Welcome back" message | Yes |
| Reset Demo Data, press Keep My Data, then reset for real and refresh | Asked first, then cleared everything, and stayed cleared | Yes |
| Open the site the next day | Started fresh with full stock | Yes |
| Damaged saved data, or saved data with an item that isn't on the menu | Ignored safely and started fresh | Yes |
| Browser that blocks storage | Site still works, just without saving | Yes |
| Events page on Monday, November 30 | Survey Says marked Today, Sunday Roast "In 6 days," Lunch with Santa "In 20 days" | Yes |
| Events page on Sunday, December 20 | Lunch with Santa and the Sunday Roast both marked Today, Survey Says "Tomorrow" | Yes |
| Events page on December 21 | Lunch with Santa no longer shown | Yes |
| Q&A: "when is lunch with santa," "is there live music," "can I host a birthday party" | Answered with that event's details | Yes |
| Reservation with nothing filled in | Asked for party size, date, and name | Yes |
| Party size "9 or more" | "Online reservations are for up to 8 people. For bigger groups, please call..." | Yes |
| Date yesterday, or 31 days ahead | "That date has already passed..." / "Reservations can be made up to 30 days ahead." | Yes |
| Booking today at 3:40 PM | First open time is 4:30 PM (at least 30 minutes away) | Yes |
| Phone `555-01` or `abc-def-ghij` | "Please enter a 10-digit phone number..." / "Phone numbers can only use digits..." | Yes |
| Phone `(941) 555-0123` | Accepted, booked at Table T5 for a party of 4 | Yes |
| Party of 8 at 6:00 PM | The only 8-seat table is taken from 5:00 to 7:00 PM for parties of 7 or 8 | Yes |
| 12 parties of 2 at 7:00 PM | Got tables T1 to T12 (smallest first), then 7:00 PM showed as taken | Yes |
| Cancel one of those reservations | Asked first, then 7:00 PM opened up again | Yes |
| Refresh, then open the site on a later day | Reservations came back; ones for past days were dropped | Yes |
| $20 budget: Shrimp Cocktail ($19, $20.33 with tax) | Labeled "Over budget by $0.33" | Yes |
| $20 budget, add Jambon ($12.84 with tax) | Menu shows $7.16 left, and Fries change to "Over budget by $3.54" | Yes |
| "Only show items that fit" with a $20 budget | Shows 27 of 36 lunch items, hiding sold-out and over-budget ones | Yes |
| Budget typed on the Menu page | Same budget shows on the Cart page, and the other way around | Yes |
| Options window: 2 Spring Rolls with $20 left | "This would put you $5.68 over your budget." | Yes |
| Q&A: "what can I get for $15?" | Lists items that cost $15 or less after tax | Yes |

### Bugs we found and fixed

- The "Added to cart" message crashed because the item was cleared before the message used it.
- The Q&A helper matched "fish and chips" to the Pork Chop and "budget work" to the Pork Chop, because typo matching was too loose. Now a word that is already on the menu has to match exactly.
- The Q&A helper couldn't decide between Shepherd's Pie and the kids Mini Shepherd's Pie.
- "What does butty mean" was answered with a price, because the helper turned "does" into "doe" and stopped ignoring it.
- A name longer than 40 characters could be pasted in, and the order still went through.
- Normal ways of typing money, like `1,000` and `$ 50`, were rejected as budgets.
- A hidden pop-up message was peeking out at the bottom of the page.
- On the Reservations page, a selected time turned invisible while the mouse was over it, because the hover color matched the text color. Selected times now stay green.
- The menu didn't notice when 4:00 PM arrived on Sunday, so the Sunday Roast stayed "Unavailable" until something else redrew the page. Now the menu refreshes every minute.
- After the kitchen closed, Place Order said "Please choose a pickup time" even though there were no times to choose. Now it says the kitchen is closed.
- The "Only show items that fit" checkbox showed even with no budget set, because a layout style overrode "hidden." Now hidden items always stay hidden.

### Known limitations

- Reservations are a demo: they're saved only in this browser and aren't sent to Delany's. The table layout (13 tables) and booking rules (90-minute tables, 11:00 AM to 10:00 PM, up to 8 people, 30 days ahead) are our own sample settings, since Delany's doesn't publish them.
- Event details were copied from Delany's home page on November 30, 2026, and re-checked on December 16, 2026. They don't update on their own, so new events have to be added to `events-data.js` by hand. The Murder Mystery dates aren't listed on the home page, so that card points to Delany's website.
- The Live Music Lineup was copied from Delany's music page on November 30, 2026 (re-checked December 16, 2026) and covers shows through January 9, 2027. After that date, the lineup shows a message pointing to Delany's website. Delany's says its lineup can change, so new or changed shows have to be updated in `MUSIC_LINEUP` in `events-data.js` by hand.
- Saved data stays on the one computer and browser where it was made. It isn't shared between devices, since there's no server.
- Stock numbers are made up for the demo. They aren't Delany's real inventory.
- Delany's doesn't post when lunch ends and dinner starts, so the customer picks the menu.
- Pickup is for today only.


## Templates and Libraries

None. Everything is written in plain HTML, CSS, and JavaScript without templates, frameworks, or libraries.


## Credits and Sources

- Menu items, descriptions, and prices: Delany's Public House printed Lunch, Dinner, and Kids menus. The Sunday Roast is $38, the price on Delany's website as of December 16, 2026 (the printed menu showed $35). We fixed two spelling errors from the printed menu ("Rueben" to "Reuben" and "onionraita" to "onion, raita").
- Events and music (`events-data.js`): Delany's Public House website, https://delanyspublichouse.com/, checked November 30, 2026 and re-checked December 16, 2026, with descriptions in our own words
- Live music lineup (`MUSIC_LINEUP` in `events-data.js`): Delany's Public House music page, https://delanyspublichouse.com/music/, checked November 30, 2026 and re-checked December 16, 2026
- Irish word explanations in the Q&A helper: rewritten in our own words from "The Craictionary" glossary on Delany's printed menu
- Address, phone number, kitchen hours, and website colors: Delany's Public House website, https://delanyspublichouse.com/
- Screenshots (`images/screenshots/`): taken by us of our own program
- Storefront photo (`images/delanys-storefront.jpg`): uploaded to Google by Delany's Public House on its Google Business Profile
- Dining room and menu table photos (`images/delanys-dining-room.jpg`, `images/delanys-menu-table.jpg`): Delany's Public House
- Seating photos on the Reservations page (`images/delanys-dining-room-2.jpg`, `images/delanys-booths.jpg`, `images/delanys-bar-seating.jpg`, `images/delanys-patio.jpg`): Delany's Public House
- Sales tax rates: Florida Department of Revenue, Form DR-15DSS, Discretionary Sales Surtax Information for Calendar Year 2026, https://floridarevenue.com/Forms_library/current/dr15dss_26.pdf
- Development help: Claude, an AI assistant made by Anthropic, helped write and test parts of the code and this README. We reviewed, tested, and can explain all of it.
