/* ==========================================================
   SITE CONFIG — the only file the owner needs to touch.
   ----------------------------------------------------------
   OPTION A (recommended, no code edits ever):
     1. Make a Google Sheet with columns:
        section | category | url | title | caption
        - section : hero | story | gallery | film
        - category: Weddings / Pre-wedding / Portraits ... (gallery filter)
        - url     : Google Drive share link, Google Photos image
                    address, YouTube link (for films) or any image URL
     2. File → Share → Publish to web → choose the sheet → CSV → Publish
     3. Paste that CSV link into SHEET_CSV_URL below.
     Now the owner just edits the sheet; the site updates itself.

   OPTION B: leave SHEET_CSV_URL empty and edit FALLBACK below.
   ========================================================== */
window.SITE_CONFIG = {
  SHEET_CSV_URL: "",              // e.g. "https://docs.google.com/spreadsheets/d/e/XXXX/pub?output=csv"
  FORM_ENDPOINT: "",              // Google Apps Script web-app URL (see apps-script/Code.gs)
  WHATSAPP_NUMBER: "910000000000",// country code + number, no "+" or spaces
  WHATSAPP_TEXT: "Hi! I'd love to check availability for my wedding.",

  FALLBACK: {
    hero: [
      { url: "https://picsum.photos/seed/lux-hero-1/2400/1500", title: "Udaipur" },
      { url: "https://picsum.photos/seed/lux-hero-2/2400/1500", title: "Goa" },
      { url: "https://picsum.photos/seed/lux-hero-3/2400/1500", title: "Lake Como" },
      { url: "https://picsum.photos/seed/lux-hero-4/2400/1500", title: "Jaipur" },
      { url: "https://picsum.photos/seed/lux-hero-5/2400/1500", title: "Bali" }
    ],
    story: [
      { url: "https://picsum.photos/seed/story-a/900/1125", title: "Ananya & Kabir", caption: "Udaipur · Mar 2026" },
      { url: "https://picsum.photos/seed/story-b/900/1125", title: "Meher & Arjun",  caption: "Goa · Dec 2025" },
      { url: "https://picsum.photos/seed/story-c/900/1125", title: "Riya & Daniel",  caption: "Lake Como · Sep 2025" },
      { url: "https://picsum.photos/seed/story-d/900/1125", title: "Sana & Vikram",  caption: "Jaipur · Feb 2025" },
      { url: "https://picsum.photos/seed/story-e/900/1125", title: "Isha & Rohan",   caption: "Mussoorie · Nov 2024" }
    ],
    film: [
      { url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", title: "Ananya & Kabir", caption: "The Lake Palace Film · 6 min" },
      { url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ", title: "Meher & Arjun",  caption: "Monsoon in Goa · 4 min" }
    ],
    gallery: [
      ["Weddings", 900, 1200, "The first look"], ["Pre-wedding", 1200, 800, "Desert light"],
      ["Portraits", 900, 1100, "Quiet"], ["Weddings", 1200, 900, "Pheras"],
      ["Weddings", 900, 1300, "Haldi laughter"], ["Pre-wedding", 900, 1200, "Old city lanes"],
      ["Portraits", 1200, 850, "Grandmother"], ["Weddings", 900, 1150, "Vidaai"],
      ["Pre-wedding", 1200, 900, "Golden hour"], ["Weddings", 900, 1250, "Sangeet"],
      ["Portraits", 900, 1200, "Bride, unposed"], ["Weddings", 1200, 800, "Baraat"]
    ].map(([category, w, h, title], i) => ({
      category, title, url: `https://picsum.photos/seed/lux-g${i}/${w}/${h}`
    }))
  }
};
