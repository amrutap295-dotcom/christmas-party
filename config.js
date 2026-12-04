/* =====================================================================
   🎄 PARTY SETTINGS — edit this file, everything on the site updates.
   ===================================================================== */
window.PARTY = {
  title: "Christmas Party 2026",
  shortTitle: "Christmas Party",
  hosts: "You're invited to Amruta's Place",
  tagline: "An evening of good food, good company, and one very secret Santa.",

  // Date only ("2026-12-12") shows "Time to be announced".
  // Add a time like "2026-12-12T19:00" (and an end like "2026-12-12T23:00") once it's decided.
  start: "2026-12-12T19:00",
  end: "",

  dressCode: "Wear whatever you like — as long as it's festive!",
  bring: "Your wrapped Secret Santa gift and a big appetite.",

  // Optional, e.g. { time: "7:00 PM", what: "Welcome drinks" }. Leave empty to hide.
  schedule: [],

  venue: {
    name: "Amruta's Place",
    address: "102, 1st Floor, Sri Sai Nilaya, Near Game Theory, Whitefield, Bengaluru",
    // What to search on Google Maps (the building isn't always found by its full address)
    mapQuery: "Game Theory, Whitefield, Bengaluru",
    notes: [
      "We're near Game Theory, Whitefield. Look for Sri Sai Nilaya, flat 102 on the 1st floor.",
      "Parking is very limited and hard to find nearby. Carpooling or a cab is a good idea!"
    ]
  },

  rsvp: {
    deadline: "2026-12-05",
    // Pick ONE (or more) way to receive RSVPs. See README.md.
    formspreeId: "",   // e.g. "xyzabcd"  → responses arrive in your email
    whatsapp: "918104676899", // e.g. "919876543210" (country code + number, digits only)
    email: ""          // e.g. "host@example.com"
  },

  secretSanta: {
    budget: "Flexible — whatever feels right",
    exchange: "Bring your wrapped gift (with the name tag on!) to the party. We'll open them together.",

    // Fix a name after links were sent: old name → new name.
    // Links already sent keep their match; pages just show the new name.
    renames: { "Jaideep": "Jaydeep" },

    // Leave empty: names and rules are typed on the draw page and stay private in your browser.
    participants: [],

    // Pairs who must NOT draw each other (works both ways), e.g. ["Name 1", "Name 2", "Couple"]
    exclusions: []
  }
};
