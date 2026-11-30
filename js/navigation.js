/* ==========================================================================
   js/navigation.js – Page navigation
   --------------------------------------------------------------------------
   Shows one page at a time and highlights the matching button in the top bar.

   Part of Delany's Digital Ordering System. index.html loads the files in
   the js/ folder in order, and they all share the same variables and
   functions. The menu and events data load first (menu-data.js, events-data.js).
   ========================================================================== */


/* ---------- Page navigation ---------- */

// Shows one page and hides all the others
function showPage(pageName) {
    const pages = document.querySelectorAll(".page");
    pages.forEach(page => {
        page.classList.toggle("active", page.id === "page-" + pageName);
    });

    // Highlight the matching button in the top navigation bar.
    // Order Summary is part of ordering, so it highlights Cart.
    const navPage = pageName === "summary" ? "cart" : pageName;
    const navLinks = document.querySelectorAll(".nav-link");
    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === navPage);
    });

    currentPage = pageName;
    if (pageName === "cart") {
        updatePickupHint();
    }
    if (pageName === "help") {
        renderFaq();   // refresh live answers
    }
    if (pageName === "events") {
        renderEvents();   // "Today" depends on the date
    }
    if (pageName === "reserve") {
        renderReservePage();   // open times depend on the clock
    }
    window.scrollTo({ top: 0, behavior: "instant" });   // new pages start at the top right away
}
