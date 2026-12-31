/* SCOPE HOUND PRICE SETTINGS
   This is the only file to open when you want to change a price or a question.

   start      what a one trade review costs before any answer adds to it
   add        dollars this answer adds. Use steps of 5.
   percent    percent this answer adds on top of everything else (used for rush)
   byHand     true means: show "From $X" and price it after seeing the files */
const SETTINGS = {
  "start": 195,
  "email": "luke@scope-hound.com",
  "maxFileMB": 50,
  "fileTypes": [".pdf", ".xlsx", ".xls", ".csv", ".docx", ".doc", ".jpg", ".jpeg", ".png", ".zip"],
  "deleteAfterDays": 30,
  "questions": [
    {
      "id": "trade", "ask": "Which trade do you want checked?", "short": "Trade", "columns": 2,
      "options": [
        { "id": "demo", "label": "Demolition", "add": 35 },
        { "id": "sitework", "label": "Sitework", "add": 35 },
        { "id": "concrete", "label": "Concrete", "add": 35 },
        { "id": "masonry", "label": "Masonry", "add": 35 },
        { "id": "steel", "label": "Steel", "add": 35 },
        { "id": "carpentry", "label": "Carpentry", "add": 35 },
        { "id": "roofing", "label": "Roofing", "add": 35 },
        { "id": "openings", "label": "Doors and glass", "add": 35 },
        { "id": "drywall", "label": "Drywall", "add": 35 },
        { "id": "flooring", "label": "Flooring", "add": 0 },
        { "id": "painting", "label": "Painting", "add": 0 },
        { "id": "plumbing", "label": "Plumbing", "add": 75 },
        { "id": "hvac", "label": "HVAC", "add": 75 },
        { "id": "electrical", "label": "Electrical", "add": 75 },
        { "id": "fire", "label": "Fire protection", "add": 75 },
        { "id": "other", "label": "Something else", "add": 35 }
      ]
    },
    {
      "id": "bids", "ask": "How many bids do you have for it?", "short": "Bids",
      "options": [
        { "id": "1", "label": "Just one", "add": 0 },
        { "id": "2-3", "label": "2 or 3", "add": 30 },
        { "id": "4-5", "label": "4 or 5", "add": 90 },
        { "id": "6-8", "label": "6 to 8", "add": 150 },
        { "id": "9+", "label": "9 or more", "add": 210, "byHand": true }
      ]
    },
    {
      "id": "space", "ask": "What kind of space is it?", "short": "Space", "columns": 2,
      "options": [
        { "id": "house", "label": "House or addition", "add": 0 },
        { "id": "apartments", "label": "Apartments or condos", "add": 15 },
        { "id": "office", "label": "Office", "add": 0 },
        { "id": "retail", "label": "Store or restaurant", "add": 15 },
        { "id": "school", "label": "School or public building", "add": 35 },
        { "id": "medical", "label": "Clinic, hospital or lab", "add": 75 },
        { "id": "industrial", "label": "Warehouse or industrial", "add": 15 },
        { "id": "other", "label": "Something else", "add": 15 }
      ]
    },
    {
      "id": "region", "ask": "Where is the job?", "short": "Region",
      "options": [
        { "id": "ct", "label": "Connecticut", "add": 0 },
        { "id": "ma-ri", "label": "Massachusetts or Rhode Island", "add": 0 },
        { "id": "north", "label": "Vermont, New Hampshire or Maine", "add": 0 },
        { "id": "nyc", "label": "New York City", "add": 30 },
        { "id": "ny", "label": "Rest of New York", "add": 0 },
        { "id": "us", "label": "Somewhere else in the US", "add": 30 }
      ]
    },
    {
      "id": "area", "ask": "About how big is it?", "short": "Size", "hint": "Square feet being built or renovated.",
      "options": [
        { "id": "s", "label": "Under 5,000 SF", "add": 0 },
        { "id": "m", "label": "5,000 to 25,000 SF", "add": 20 },
        { "id": "l", "label": "25,000 to 100,000 SF", "add": 50 },
        { "id": "xl", "label": "Over 100,000 SF", "add": 110 },
        { "id": "unsure", "label": "Not sure", "add": 20 }
      ]
    },
    {
      "id": "value", "ask": "What’s the whole project worth?", "short": "Project value", "hint": "All trades together, not just this one.",
      "options": [
        { "id": "s", "label": "Under $250,000", "add": 0 },
        { "id": "m", "label": "$250,000 to $1 million", "add": 20 },
        { "id": "l", "label": "$1 to $5 million", "add": 45 },
        { "id": "xl", "label": "$5 to $25 million", "add": 90 },
        { "id": "xxl", "label": "Over $25 million", "add": 150, "byHand": true },
        { "id": "unsure", "label": "Not sure", "add": 20 }
      ]
    },
    {
      "id": "when", "ask": "When do you need it back?", "short": "Needed", "hint": "Counted from when I have all your files.",
      "options": [
        { "id": "std", "label": "3 business days is fine", "percent": 0, "back": "3 business days" },
        { "id": "two", "label": "2 business days", "percent": 15, "back": "2 business days" },
        { "id": "next", "label": "Next business day", "percent": 30, "back": "1 business day" }
      ]
    }
  ]
};
if (typeof module !== "undefined") module.exports = { SETTINGS };
