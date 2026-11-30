/* Shared helpers: Google link conversion + CSV parsing (used by index.html and admin.html) */
window.SheetHelpers = (() => {
  // Turn Google Drive / Google Photos links into directly embeddable image URLs.
  function toDirectUrl(url, width = 2000) {
    if (!url) return "";
    url = url.trim();
    // Drive: /file/d/ID/view · open?id=ID · uc?id=ID · thumbnail?id=ID
    const drive = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?id=)([\w-]{20,})/);
    if (drive) return `https://lh3.googleusercontent.com/d/${drive[1]}=w${width}`;
    // Google Photos direct image ("Copy image address" inside a shared album)
    if (/googleusercontent\.com/.test(url)) return url.replace(/=[^/=]*$/, "") + `=w${width}`;
    return url;
  }

  function youtubeId(url) {
    const m = (url || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  // What kind of link is this? Used by the checker to give friendly advice.
  function classify(url) {
    url = (url || "").trim();
    if (!url) return { kind: "empty", ok: false, tip: "No link in this row." };
    if (/photos\.app\.goo\.gl|photos\.google\.com\/(share|album)/.test(url))
      return { kind: "Google Photos album link", ok: false, tip: "This is the album page, not a photo. Open the photo, right-click it → “Copy image address”, and paste that." };
    if (/drive\.google\.com\/drive\/folders/.test(url))
      return { kind: "Drive folder link", ok: false, tip: "This is a folder. Open one photo → Share → “Anyone with the link” → Copy link." };
    if (youtubeId(url)) return { kind: "YouTube video", ok: true };
    if (/vimeo\.com/.test(url)) return { kind: "Vimeo", ok: false, tip: "Only YouTube is supported for films right now." };
    if (/drive\.google\.com/.test(url)) return { kind: "Google Drive photo", ok: true, tip: "File must be shared as “Anyone with the link”." };
    if (/googleusercontent\.com/.test(url)) return { kind: "Google Photos image", ok: true };
    if (/^https?:\/\//.test(url)) return { kind: "Image link", ok: true };
    return { kind: "Unknown", ok: false, tip: "Links must start with https://" };
  }

  function parseCSV(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return [];
    const [head, ...body] = rows;
    const keys = head.map(h => h.trim().toLowerCase());
    return body.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] || "").trim()])));
  }

  // Accepts the normal sheet URL too, and rewrites it to the CSV export.
  function normaliseSheetUrl(url) {
    url = (url || "").trim();
    if (/output=csv|format=csv|\.csv(\?|$)/.test(url)) return url;
    const pub = url.match(/docs\.google\.com\/spreadsheets\/d\/e\/([\w-]+)/);
    if (pub) return `https://docs.google.com/spreadsheets/d/e/${pub[1]}/pub?output=csv`;
    const id = url.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/);
    if (id) {
      const gid = (url.match(/[#&?]gid=(\d+)/) || [])[1] || "0";
      return `https://docs.google.com/spreadsheets/d/${id[1]}/export?format=csv&gid=${gid}`;
    }
    return url;
  }

  async function fetchRows(sheetUrl) {
    const res = await fetch(normaliseSheetUrl(sheetUrl), { cache: "no-store" });
    if (!res.ok) throw new Error(`Sheet returned ${res.status}. Is it published / shared as “Anyone with the link”?`);
    const text = await res.text();
    if (/^\s*<!DOCTYPE html|<html/i.test(text)) throw new Error("Got a web page instead of CSV — the sheet isn't public yet.");
    return parseCSV(text);
  }

  return { toDirectUrl, youtubeId, classify, parseCSV, normaliseSheetUrl, fetchRows };
})();
