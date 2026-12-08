// Fancy House Party Invite → your Google Sheet.
// Every RSVP becomes a row in the "RSVPs" tab, the "Shopping list" tab adds up what to buy,
// and you get an email when someone answers or changes their answer.
//
// Setup (once): in your Google Sheet open Extensions → Apps Script, replace everything with this file,
// then Deploy → New deployment → type "Web app" → Execute as: Me, Who has access: Anyone → Deploy.
// Allow the permissions it asks for, copy the Web app URL, and paste it into PARTY.sheetUrl in index.html.

const EMAIL_ME = true;                      // false = no emails, just the sheet
const DRINKS_EACH = 4, SHOT_ML = 40, MIXER_ML = 150;

const SPIRITS = ["whiskey", "rum", "gin", "vodka", "none"];
const MIXERS = ["cola", "lime", "orange", "mango", "grape", "tonic", "soda", "ginger"];
const SERVES = MIXERS.concat(["neat", "rocks"]);
const HEADERS = ["Updated", "Guest", "Coming", "Drink", "Spirit", "Serve", "Song", "Texted you", "Guest ID"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);                     // two guests answering at once must not overwrite each other
  try {
    const a = parse(e && e.postData && e.postData.contents);
    if (!a) return reply({ error: "Bad answer" });
    const sheet = ensureSheets();
    const rows = sheet.getDataRange().getValues();
    const i = rows.findIndex((r, n) => n > 0 && r[8] === a.id);
    const row = [new Date(), a.guest, a.attending, a.drink, a.spirit, a.serve, a.song, a.sentOnWhatsapp ? "yes" : "no", a.id];
    if (i < 0) sheet.appendRow(row);
    else sheet.getRange(i + 1, 1, 1, row.length).setValues([row]);
    // email only for news: a new guest, or a changed answer or drink (not every song tweak)
    const news = i < 0 || rows[i][2] !== a.attending || rows[i][3] !== a.drink;
    if (EMAIL_ME && news) notify(a, i < 0);
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function parse(body) {
  let b;
  try { b = JSON.parse(body); } catch (err) { return null; }
  const clip = (v, n) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, n);
  const id = typeof b.id === "string" && /^[a-z0-9-]{8,40}$/i.test(b.id) ? b.id.toLowerCase() : null;
  const guest = clip(b.guest, 40);
  const spirit = SPIRITS.indexOf(b.spirit) >= 0 ? b.spirit : null;
  const serve = SERVES.indexOf(b.serve) >= 0 ? b.serve : null;
  const attending = b.attending === "yes" || b.attending === "no" ? b.attending : null;
  if (!id || !guest || !spirit || !serve || !attending) return null;
  if (spirit === "none" && MIXERS.indexOf(serve) < 0) return null;
  // a leading = + - @ would make the cell a formula
  const safe = (s) => /^[=+\-@]/.test(s) ? "'" + s : s;
  return { id, guest: safe(guest), attending, spirit, serve, drink: safe(clip(b.drink, 60)), song: safe(clip(b.song, 80)), sentOnWhatsapp: !!b.sentOnWhatsapp };
}

function notify(a, isNew) {
  const what = a.attending === "yes" ? "is coming" : "can't make it";
  const subject = (a.attending === "yes" ? "🍸 " : "😢 ") + a.guest + " " + what + (isNew ? "" : " (changed their answer)");
  const body = a.guest + " " + what + ".\nDrink: " + a.drink + (a.song ? "\nSong request: " + a.song : "") +
    "\n\nEveryone's answers and the shopping list: " + SpreadsheetApp.getActive().getUrl();
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), subject, body);
}

// Creates the two tabs the first time an answer arrives.
function ensureSheets() {
  const book = SpreadsheetApp.getActive();
  let sheet = book.getSheetByName("RSVPs");
  if (!sheet) {
    sheet = book.insertSheet("RSVPs");
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  if (!book.getSheetByName("Shopping list")) {
    const shop = book.insertSheet("Shopping list");
    const yes = (col, value) => 'COUNTIFS(RSVPs!C:C,"yes",RSVPs!' + col + ':' + col + ',"' + value + '")';
    const rows = [["Item", "People", "Buy"]];
    ["whiskey", "rum", "gin", "vodka"].forEach((s) => {
      const r = rows.length + 1;
      rows.push([cap(s), "=" + yes("E", s), '=IF(B' + r + '=0,"",MAX(1,ROUNDUP(B' + r + '*' + DRINKS_EACH * SHOT_ML + '/700))&" × 70 cl")']);
    });
    MIXERS.forEach((m) => {
      const r = rows.length + 1;
      rows.push([cap(m === "lime" ? "lemon-lime" : m === "soda" ? "sparkling water" : m === "ginger" ? "ginger ale" : m), "=" + yes("F", m),
        '=IF(B' + r + '=0,"",MAX(1,ROUNDUP(B' + r + '*' + DRINKS_EACH * MIXER_ML + '/1500))&" × 1.5 l")']);
    });
    const r = rows.length + 1, cold = MIXERS.concat(["rocks"]).map((v) => '"' + v + '"').join(",");
    rows.push(["Ice", '=SUM(COUNTIFS(RSVPs!C:C,"yes",RSVPs!F:F,{' + cold + '}))', '=IF(B' + r + '=0,"",ROUNDUP(B' + r + '/4)&" × 2 kg bag")']);
    rows.push(["Coming", '=COUNTIF(RSVPs!C:C,"yes")', "Assumes about " + DRINKS_EACH + " drinks each. Round up if your friends are who I think they are."]);
    shop.getRange(1, 1, rows.length, 3).setValues(rows);
    shop.setFrozenRows(1);
  }
  return sheet;
}

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
