/* ==========================================================================
   events-data.js – Delany's Public House events and music
   --------------------------------------------------------------------------
   Source: Delany's Public House website, https://delanyspublichouse.com/
   (checked November 30, 2026). Descriptions are in our own words.

   This file only STORES data. script.js draws the Events & Music page.

   How each event is stored:
     id          – unique text id
     name        – event name shown to the customer
     type        – "special" (one date) or "weekly" (repeats every week)
     date        – for specials: the date as "YYYY-MM-DD"
     day         – for weekly events: the day of the week, e.g. "Monday"
     time        – start time as text, e.g. "6:30 PM"
     endTime     – (optional) end time as text
     price       – (optional) price as text, if Delany's lists one
     description – a short description
     link        – the event's page on Delany's website
     menuSection – (optional) menu section to open with "See on menu"
     keywords    – words the Help page's Q&A uses to recognize questions about this event
   ========================================================================== */

const EVENTS = [
    {
        id: "lunch-with-santa",
        name: "Lunch with Santa",
        type: "special",
        date: "2026-12-20",
        time: "12:00 PM",
        endTime: "2:00 PM",
        description: "A holiday lunch with Santa at Delany's. See the event page for prices and booking.",
        link: "https://delanyspublichouse.com/lunch-with-santa/",
        keywords: ["santa", "christmas", "holiday"]
    },
    {
        id: "survey-says",
        name: "Survey Says Mondays",
        type: "weekly",
        day: "Monday",
        time: "6:30 PM",
        description: "A weekly game night with social hour entertainment and weekly specials.",
        link: "https://delanyspublichouse.com/survey-says/",
        keywords: ["survey", "trivia", "monday", "quiz"]
    },
    {
        id: "sunday-roast",
        name: "The Sunday Roast",
        type: "weekly",
        day: "Sunday",
        time: "4:00 PM",
        endTime: "until sold out",
        price: "$35",
        description: "Top sirloin with sides and Yorkshire pudding. You can order it here on Sundays after 4:00 PM.",
        link: "https://delanyspublichouse.com/sunday-roast/",
        menuSection: "sunday-roast"
    },
    {
        id: "live-music",
        name: "Live Music",
        type: "ongoing",
        description: "Delany's hosts live music and posts a new lineup each month. See the music page for this month's performers and dates.",
        link: "https://delanyspublichouse.com/music/",
        keywords: ["music", "band", "musician", "concert", "lineup", "singer"]
    },
    {
        id: "football",
        name: "Football & Live Sports",
        type: "ongoing",
        description: "Games on the screens, including NFL, college football, and soccer like the Premier League and Champions League.",
        link: "https://delanyspublichouse.com/football/",
        keywords: ["football", "sport", "soccer", "nfl", "watch", "match", "premier"]
    },
    {
        id: "murder-mystery",
        name: "Murder Mystery Dinner",
        type: "ongoing",
        description: "A murder mystery dinner night. See the event page for dates and tickets.",
        link: "https://delanyspublichouse.com/murder-mystery/",
        keywords: ["murder", "mystery"]
    },
    {
        id: "private-events",
        name: "Private Events",
        type: "ongoing",
        description: "Delany's can host parties and group events. See the private events page to plan one.",
        link: "https://delanyspublichouse.com/private-events/",
        keywords: ["private", "party", "birthday", "host", "rent"]
    }
];
