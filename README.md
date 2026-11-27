# FBLA – Delany's Digital Ordering System

**Event:** FBLA Introduction to Programming (2026–2027)
**Topic:** Local Business Digital Ordering System
**Business:** Delany's Public House – Irish pub & restaurant, 8110 Lakewood Main St, Lakewood Ranch, FL 34202
**Built with:** HTML, CSS, and JavaScript only (no external libraries, so it runs offline)

> This is a student project for FBLA. It is not affiliated with or endorsed by Delany's Public House.

---

## Project Goal

Build a digital ordering system for Delany's that lets customers:

- Browse the menu (Lunch, Dinner, Drinks, Bar, Kids)
- Place and manage orders (add, change quantity, remove)
- Calculate purchase totals (subtotal, tax, total)
- Review order information (order summary / receipt)

It must also handle real-world situations:

- Unavailable / sold-out items
- Inventory limits (can't order more than is in stock)
- Invalid entries (blank, negative, non-numeric, or unreasonable quantities)
- Customer budget constraints (warn when the order goes over the customer's budget)

**Judges' question to answer:** How does the system improve the customer experience while helping Delany's operate more efficiently?

---

## Rubric Checklist (130 points total)

### Code Quality (20)
- [ ] Comments throughout the code that help judges follow along (10)
- [ ] Modular code: small functions with clear names, e.g. `addToCart()`, `calculateTotal()` (10)

### User Experience (25)
- [ ] Clear on-screen instructions for how to order (10)
- [ ] Easy navigation between pages + interactive help menu, no spelling errors (10)
  - [ ] Stretch goal: "intelligent" feature such as an interactive Q&A helper
- [ ] Input validation: correct format AND makes sense (5)

### Functionality (25)
- [ ] Program addresses every part of the topic, explained in the instructions (10)
- [ ] Presentable report: order summary/receipt the user can customize or analyze (10)
- [ ] Data storage: menu and cart stored in arrays/objects, sensible variable scope (5)

### Documentation (20)
- [ ] This README explains how to use the program
- [ ] Source code included and organized
- [ ] List of templates/libraries used
- [ ] Credit for all outside resources (images, logos, menu info)

### Presentation (40)
- [ ] 7-minute presentation flows logically; every team member speaks (10)
- [ ] Confidence, body language, eye contact, voice projection (10)
- [ ] Prepared answers for 3-minute Q&A (10)
- [ ] Follow event guidelines: max 3 devices, no projector in prelims, no external speakers, no food for judges, links/QR codes shown but not clicked (10)

---

## Build Plan

1. **Project plan** – this README, name fixed to "Delany's" ✅
2. **Menu data** – items, prices, sections, options, and stock counts in `menu-data.js` ✅
   - Lunch, Dinner, Sweet Shop, and Kids menus (46 items)
   - Drinks menu left out on purpose: it is all alcohol, which a student ordering system should not sell
   - Stock counts are sample numbers for the demo (one item sold out, a few low) – not real inventory
   - Real-world rules stored in the data: Sunday Roast only Sundays from 4:00 PM, kids meals for ages 12 & under, raw/undercooked advisory items
3. **Design outline** – color palette and page layout ✅
   - Palette sampled from Delany's printed menus and website (all text passes WCAG AA contrast):

     | Color | Hex | Used for |
     |---|---|---|
     | Pub Green | `#1e4424` | Logo green – headings, main buttons |
     | Deep Teal | `#12403a` | Dinner menu headings – item names |
     | Brass Gold | `#7a5c28` | Lunch menu headings – section titles |
     | Light Gold | `#c9a961` | Gold on dark backgrounds – accents |
     | Timber | `#171511` | Website theme color – header, footer |
     | Cream | `#f5f1e8` | Menu paper – page background |
     | Error Red | `#a3302a` | Validation errors, sold-out labels |

   - Fonts built into every computer (Georgia headings, system sans-serif body), so nothing needs the internet
   - Five pages in one HTML file: Home (instructions), Menu, Cart, Order Summary (report), Help
   - Sample content in the HTML (marked `SAMPLE`) shows the layout; step 4 replaces it with real data
4. **Pages & functions** (built in four parts)
   - 4a. Page navigation + menu loaded from `menu-data.js` (Lunch/Dinner switch, section shortcuts, sold-out / low-stock / schedule labels) ✅
   - 4b. Item options, Add to Cart, and Cart page (quantities, remove, budget, totals) ✅
     - Sales tax 7%: 6% Florida + 1% Manatee County surtax (Florida Dept. of Revenue, Form DR-15DSS, 2026)
     - Input checks: required choices, whole-number quantities, stock limits, 20-per-item limit,
       kids meals ages 12 & under, budget format, one meal (lunch or dinner) per order, over-budget warning
   - 4c. Place order + Order Summary report (filter and sort) ✅
     - Checkout checks: name (letters only, 2+ characters), pickup time during kitchen hours
       (11:00 AM – 11:00 PM, from Delany's website), at least 20 minutes from now, under budget,
       items still in stock
     - Placing an order lowers stock, so items can sell out during the day
     - Report: filter by section, sort 5 ways, spending-by-section chart, print button,
       and an "All orders today" staff view (total sales, average order, top seller)
   - 4d. Help page Q&A helper ✅
     - Common Questions: 14 questions, some with live answers (what's sold out, budget left, latest order)
     - "Ask a question" box answers questions typed in your own words:
       cleans the text, swaps synonyms ("cost" → "price"), finds menu items (allows small typos,
       e.g. "shepards pie"), scores help topics by keywords, and answers with live data
       (prices, stock, Sunday Roast hours, cart total). If it isn't sure, it says so and suggests questions.
   - Storefront photo added to the Home page
5. **Input validation & edge cases** ✅
6. **Testing** – try every invalid input and sold-out case ✅ (see Testing below)
7. **Final documentation & credits**
8. **Presentation prep** – script, practice runs, offline backup

---

## Testing

Every feature was tested in Google Chrome at laptop size (1200 px) and phone size (390 px).
All tests passed with no errors in the browser console.

### Input validation tests

| Where | Input | Expected result | Pass |
|---|---|---|---|
| Item quantity | *(blank)* | "Please enter a quantity." | ✅ |
| Item quantity | `abc`, `1.5`, `-2`, `2e1`, `+2` | "Quantity must be a whole number, like 1, 2, or 3." | ✅ |
| Item quantity | `0` | "Quantity must be at least 1." | ✅ |
| Item quantity | `99` | "Online orders are limited to 20 of one item." | ✅ |
| Item quantity | `5` Lahinch Platters (4 in stock) | "Sorry, only 4 Lahinch Links Platter left today." | ✅ |
| Item quantity | ` 2 ` (spaces) | Accepted as 2 | ✅ |
| Required choice | Spice Bag with no protein picked | "Please choose a protein." | ✅ |
| Kids meal | Age box not checked | "Kids meals are for ages 12 and under. Please confirm to continue." | ✅ |
| Cart quantity | `0` | "Quantity must be at least 1. To take an item out, press Remove." | ✅ |
| Cart quantity | `abc` | Error shown, old number put back | ✅ |
| Lunch + dinner | Add a dinner item to a lunch cart | "An order can be lunch or dinner, not both." | ✅ |
| Budget | `abc`, `12.345`, `5e2` | "Enter the budget as a dollar amount, like 50 or 50.00." | ✅ |
| Budget | `0` | "Your budget must be more than $0." | ✅ |
| Budget | `10000.01` | "Please enter a budget under $10,000.00." | ✅ |
| Budget | `$100`, `$ 50`, `1,000.50`, `.50` | Accepted | ✅ |
| Budget | Total over budget | Red bar, warning, and Place Order blocked | ✅ |
| Budget | Total exactly equal to budget | Allowed ("$0.00 left") | ✅ |
| Name | *(blank)* or spaces only | "Please enter a name for the order." | ✅ |
| Name | `A` | "Please enter at least 2 letters." | ✅ |
| Name | `Ozan123`, `<script>`, `--` | "Names can only use letters, spaces, apostrophes ('), periods, and hyphens (-)." | ✅ |
| Name | `José`, `O'Brien`, `Mary-Jane`, `Dr. Smith` | Accepted | ✅ |
| Name | 41+ characters | "Please keep the name to 40 characters or fewer." | ✅ |
| Pickup time | *(blank)* | "Please choose a pickup time." | ✅ |
| Pickup time | 9:30 AM or 11:30 PM | "Pickup must be during kitchen hours, 11:00 AM – 11:00 PM." | ✅ |
| Pickup time | 12:10 PM when it's 12:00 PM | "Please allow 20 minutes… The earliest pickup is 12:20 PM." | ✅ |
| Pickup time | Ordering at 10:45 PM | "The kitchen is closed for online orders for the rest of today." | ✅ |
| Place order | Empty cart | "Your cart is empty. Add something from the menu first." | ✅ |
| Help question | *(blank)* / `???` | "Type a question first." / "Please use words in your question." | ✅ |
| Help question | Text with HTML tags | Shown as plain text, never run as code | ✅ |

### Feature tests

| Test | Expected result | Pass |
|---|---|---|
| Sunday Roast on Saturday / Sunday 3 PM / Sunday 5 PM | Unavailable / Unavailable / Can be ordered | ✅ |
| Order 3 of 4 Lahinch Platters, then 1 more | Label changes to "Only 1 left", then "Sold out" | ✅ |
| Totals: Spice Bag (Bangers) ×3, Caesar + Chicken, Lahinch ×4, kids meal | $206.00 + $14.42 tax = $220.42 | ✅ |
| Totals: 3 soft serves at $3.50 | $10.50 + $0.74 tax = $11.24 | ✅ |
| Report filter / 5 sort options / print | Rows and notes update correctly | ✅ |
| "All orders today" staff view, 2 orders | 10 items, $246.10 total, $123.05 average, top seller shown | ✅ |
| Q&A: "fish and chips cost?", "$ for fish & chips" | "Fish & Chips is $22.00." | ✅ |
| Q&A: "shepards pie price" (typo) | "Shepherd's Pie is $24.00." | ✅ |
| Q&A: "price of chicken" (unclear) | Asks which of 4 chicken dishes | ✅ |
| Q&A: "do you sell pizza" | Says it isn't sure and suggests questions | ✅ |
| Keyboard: Enter adds to cart, Escape closes the options window | Works | ✅ |
| Phone size (390 px) | Every page fits with no sideways scrolling | ✅ |

### Bugs found by testing (and fixed)

- "Added to cart" message crashed because the item was cleared when the window closed
- Q&A matched "fish and **chips**" to "Pork **Chop**" and "budget **work**" to "**Pork**" (typo matching was too loose)
- Q&A couldn't decide between Shepherd's Pie and the kids Mini Shepherd's Pie
- A name longer than 40 characters could be pasted in and the order went through
- Common ways of typing money (`1,000`, `$ 50`, `.50`) were rejected as budgets
- A hidden pop-up message peeked out at the bottom of the page

### Known limitations

- Orders and stock are kept only while the page is open; refreshing the page starts over
- Stock numbers are sample data for the demo, not Delany's real inventory
- Lunch and dinner hours are not posted by Delany's, so the customer picks the menu
- Pickup is same-day only

---

## Pictures to Get from the Business

- Food
- Staff
- Inside the restaurant

Get permission first and credit every photo in the Credits section below.

---

## How to Use the Program

*(To be written once the program is built.)*

1. Open `index.html` in any web browser (no internet needed).

---

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Colors, layout, and design |
| `menu-data.js` | Menu items, prices, options, and stock (data only) |
| `script.js` | All ordering logic |
| `images/` | Photos used on the site |
| `README.md` | Project plan and documentation |

---

## Templates & Libraries Used

- None. All code is written from scratch in HTML, CSS, and JavaScript.

---

## Credits

- Business information: Delany's Public House official website – https://delanyspublichouse.com/
- Sales tax rates: Florida Department of Revenue, Form DR-15DSS, Discretionary Sales Surtax Information for Calendar Year 2026 – https://floridarevenue.com/Forms_library/current/dr15dss_26.pdf
- Menu items, descriptions, and prices: Delany's Public House printed Lunch, Dinner, and Kids menus (Executive Chef Nils Tarantik)
  - Spelling corrected from the printed menu: "Rueben" → "Reuben", "onionraita" → "onion, raita"
- Storefront photo (`images/delanys-storefront.jpg`): uploaded to Google by Delany's Public House (Google Business Profile photos), used with credit for this student project
- *(Add other photo and logo sources here as they are used.)*
