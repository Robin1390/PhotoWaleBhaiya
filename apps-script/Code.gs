/**
 * FREE enquiry storage: Google Sheet + Apps Script (+ email alert)
 * ----------------------------------------------------------------
 * 1. Create a Google Sheet named "Enquiries".
 * 2. Extensions → Apps Script → paste this file → Save.
 * 3. Set NOTIFY_EMAIL below.
 * 4. Deploy → New deployment → type "Web app"
 *      Execute as: Me   ·   Who has access: Anyone
 * 5. Copy the Web-app URL into FORM_ENDPOINT in js/config.js.
 * Every enquiry becomes a new row, and you get an email.
 */
const NOTIFY_EMAIL = "photowale.bhaiyaaaaa@gmail.com";
const FIELDS = ["submittedAt", "name", "email", "phone", "eventType", "date", "venue",
                "days", "guests", "services", "budget", "message", "page"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(FIELDS.concat(["status"]));
    const p = e.parameter || {};
    // prefix "'" so values like "+91..." or "=..." are stored as plain text
    const row = FIELDS.map(f => (p[f] ? "'" + String(p[f]).slice(0, 2000) : ""));
    sheet.appendRow(row.concat(["New"]));

    if (NOTIFY_EMAIL && NOTIFY_EMAIL.indexOf("@") > 0) {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        replyTo: p.email || NOTIFY_EMAIL,
        subject: "New enquiry: " + (p.name || "Unknown") + " · " + (p.date || "") + " · " + (p.venue || ""),
        body: FIELDS.map(f => f + ": " + (p[f] || "")).join("\n")
      });
    }
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
