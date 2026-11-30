# Owner setup: photos and enquiries

Everything runs on free Google tools. Expect about 15 minutes. You only do this once.

---

## A. Photos: a Google Sheet you control

1. Go to sheets.google.com and create a new sheet called **Website Photos**.
2. **File → Import → Upload** `setup/content-template.csv` → choose **Replace current sheet**.
   This gives you the right columns and some demo rows.
3. Replace the demo rows with your own photos:

   | column | what to put |
   |---|---|
   | `section` | `hero` (big slideshow, 3–6 photos), `story` (couple cards), `film` (YouTube), `gallery` (portfolio) |
   | `category` | gallery only. Each name becomes a filter button: `Weddings`, `Pre-wedding`, `Portraits`… |
   | `url` | the photo link (see below) |
   | `title` | e.g. `Ananya & Kabir` or `The first look` |
   | `caption` | e.g. `Udaipur · Mar 2026` |

   **Getting photo links**
   - **Google Drive (recommended):** upload → right-click the photo → **Share** → General access **"Anyone with the link"** → **Copy link**.
     Tip: share the whole folder as "Anyone with the link" once, and every photo inside it is covered.
   - **Google Photos:** open the shared album → click the photo → right-click it → **Copy image address**.
     Don't paste the album link (`photos.app.goo.gl/...`). That points to the album page, not to a photo.
   - **Films:** paste a normal YouTube link. Unlisted videos are fine.

4. **File → Share → Publish to web** → pick this sheet → **Comma-separated values (.csv)** → **Publish** → copy the link.
5. Open `admin.html` on the site and paste the link into **Check sheet**. Every row should show ✓.
6. Send that link to your developer. It goes into `SHEET_CSV_URL` in `js/config.js`.

**From then on:** edit the Sheet, and the website updates within about 5 minutes (Google refreshes published sheets on its own schedule).
The row order in the Sheet is the order on the site. Rows with broken links are skipped automatically.

---

## B. Enquiries: saved to a Sheet, with an email alert

1. Create another sheet called **Enquiries** (leave it empty).
2. **Extensions → Apps Script** → delete the sample code → paste everything from `apps-script/Code.gs`.
3. On the `NOTIFY_EMAIL` line, put the email address that should get alerts. Save (💾).
4. **Deploy → New deployment** → gear icon → **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   → **Deploy** → allow the permissions Google asks for (it's your own script) → copy the **Web app URL** (ends in `/exec`).
5. Paste that URL into **Test the enquiry form** on `admin.html` → you should get a TEST row and an email.
6. Send the URL to your developer. It goes into `FORM_ENDPOINT` in `js/config.js`.

Each enquiry gets a `status` column set to **New**. Change it to *Replied*, *Booked*, *Lost* and so on, and you have a free CRM.

> If you edit `Code.gs` later, use **Deploy → Manage deployments → Edit → New version**. That keeps the same URL.

---

## C. WhatsApp
In `js/config.js`, set `WHATSAPP_NUMBER` to your number with the country code and no `+` or spaces, e.g. `919876543210`.
