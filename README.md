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
5. **Input validation & edge cases**
6. **Testing** – try every invalid input and sold-out case
7. **Final documentation & credits**
8. **Presentation prep** – script, practice runs, offline backup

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
