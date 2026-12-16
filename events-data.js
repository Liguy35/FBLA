/* ==========================================================================
   events-data.js – Delany's Public House events and music
   --------------------------------------------------------------------------
   Source: Delany's Public House website, https://delanyspublichouse.com/
   (checked November 30, 2026; re-checked December 16, 2026). Descriptions are in our own words.

   This file only STORES data. js/events.js draws the Events & Music page.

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

   Live music shows are stored separately, in MUSIC_LINEUP at the bottom of this file:
     date    – the show's date as "YYYY-MM-DD"
     artist  – who is playing
     time    – start time as text, e.g. "8:00 PM"
     endTime – end time as text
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
        price: "$38",
        description: "Top sirloin with sides and Yorkshire pudding. You can order it here on Sundays after 4:00 PM.",
        link: "https://delanyspublichouse.com/sunday-roast/",
        menuSection: "sunday-roast"
    },
    {
        id: "live-music",
        name: "Live Music",
        type: "ongoing",
        description: "Delany's hosts live music several nights a week. See the Live Music Lineup below for who is playing and when.",
        link: "https://delanyspublichouse.com/music/",
        keywords: ["music", "band", "musician", "concert", "lineup", "singer", "playing", "play", "performer", "performing", "gig"]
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


/* ==========================================================================
   Live music lineup – who is playing at Delany's and when
   --------------------------------------------------------------------------
   Source: https://delanyspublichouse.com/music/ (checked November 30, 2026, re-checked December 16, 2026;
   the page's lineup covers November 2026 through January 2027).
   Shows are listed in date order. js/events.js leaves out shows whose date has
   passed, so old entries can stay here until you want to clean them up.
   ========================================================================== */

const MUSIC_LINEUP = [
    { date: "2026-11-25", artist: "ShannonSide",       time: "7:00 PM", endTime: "10:00 PM" },
    { date: "2026-11-27", artist: "Fresh Air Brakes",  time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-11-28", artist: "One Night Band",    time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-11-29", artist: "ShannonSide",       time: "5:00 PM", endTime: "8:00 PM" },
    { date: "2026-12-03", artist: "Zack Pomerleau",    time: "7:00 PM", endTime: "10:00 PM" },
    { date: "2026-12-04", artist: "Paddy'O Furniture", time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-12-06", artist: "ShannonSide",       time: "4:00 PM", endTime: "7:00 PM" },
    { date: "2026-12-10", artist: "Damon Earlewine",   time: "7:00 PM", endTime: "10:00 PM" },
    { date: "2026-12-11", artist: "Paul Duffy",        time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-12-12", artist: "Clovers Revenge",   time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-12-16", artist: "Paul Duffy",        time: "7:00 PM", endTime: "10:00 PM" },
    { date: "2026-12-18", artist: "Jessie Daniels",    time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-12-19", artist: "John Amo Doyle",    time: "8:00 PM", endTime: "11:00 PM" },
    { date: "2026-12-24", artist: "Zack Pomerleau",    time: "7:00 PM", endTime: "10:00 PM" },
    { date: "2026-12-31", artist: "Fresh Air Brakes",  time: "7:00 PM", endTime: "10:00 PM" },
    { date: "2027-01-09", artist: "Clovers Revenge",   time: "8:00 PM", endTime: "11:00 PM" }
];

